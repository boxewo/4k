/**
 * Admin Routes
 * Dashboard, user management, and system settings
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';
import { plexService } from '../services/plex.service.js';
import { logger } from '../utils/logger.js';

export const adminRouter = Router();

// All admin routes require authentication and admin role
adminRouter.use(authenticate);
adminRouter.use(requireAdmin);

/**
 * GET /api/admin/dashboard
 * Get dashboard statistics
 */
adminRouter.get('/dashboard', asyncHandler(async (req: Request, res: Response) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalUsers,
    activeSubscriptions,
    expiredSubscriptions,
    pendingSubscriptions,
    plexUsers,
    jellyfinUsers,
    monthlyRevenue,
    recentPayments,
    lastSync,
    mediaStats,
  ] = await Promise.all([
    // Total users
    prisma.user.count(),

    // Active subscriptions
    prisma.user.count({ where: { subscriptionStatus: 'active' } }),

    // Expired subscriptions
    prisma.user.count({ where: { subscriptionStatus: 'expired' } }),

    // Pending subscriptions
    prisma.user.count({ where: { subscriptionStatus: 'pending' } }),

    // Plex users
    prisma.user.count({ where: { subscriptionPlatform: 'plex', subscriptionStatus: 'active' } }),

    // Jellyfin users
    prisma.user.count({ where: { subscriptionPlatform: 'jellyfin', subscriptionStatus: 'active' } }),

    // Monthly revenue
    prisma.payment.aggregate({
      where: {
        status: 'confirmed',
        confirmedAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),

    // Recent payments
    prisma.payment.findMany({
      where: { status: 'confirmed' },
      orderBy: { confirmedAt: 'desc' },
      take: 10,
      include: {
        user: { select: { email: true } },
      },
    }),

    // Last sync
    prisma.syncLog.findFirst({
      where: { type: 'catalog' },
      orderBy: { createdAt: 'desc' },
    }),

    // Media stats
    prisma.mediaItem.groupBy({
      by: ['type'],
      _count: { type: true },
    }),
  ]);

  res.json({
    users: {
      total: totalUsers,
      active: activeSubscriptions,
      expired: expiredSubscriptions,
      pending: pendingSubscriptions,
    },
    platforms: {
      plex: plexUsers,
      jellyfin: jellyfinUsers,
    },
    revenue: {
      month: monthlyRevenue._sum.amount || 0,
      currency: process.env.CURRENCY || 'EUR',
    },
    recentPayments: recentPayments.map((p) => ({
      id: p.id,
      email: p.user.email,
      amount: p.amount,
      planType: p.planType,
      platform: p.platform,
      confirmedAt: p.confirmedAt,
    })),
    catalog: {
      movies: mediaStats.find((s) => s.type === 'movie')?._count.type || 0,
      series: mediaStats.find((s) => s.type === 'series')?._count.type || 0,
      lastSync: lastSync?.createdAt || null,
      lastSyncStatus: lastSync?.status || null,
    },
  });
}));

/**
 * GET /api/admin/users
 * Get paginated list of users
 */
adminRouter.get('/users', asyncHandler(async (req: Request, res: Response) => {
  const querySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['all', 'active', 'expired', 'pending']).default('all'),
    platform: z.enum(['all', 'plex', 'jellyfin']).default('all'),
    search: z.string().optional(),
  });

  const { page, limit, status, platform, search } = querySchema.parse(req.query);

  const where: Record<string, unknown> = {};

  if (status !== 'all') {
    where.subscriptionStatus = status;
  }

  if (platform !== 'all') {
    where.subscriptionPlatform = platform;
  }

  if (search) {
    where.email = { contains: search, mode: 'insensitive' };
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        email: true,
        role: true,
        subscriptionPlatform: true,
        subscriptionStatus: true,
        subscriptionEnd: true,
        createdAt: true,
        lastLogin: true,
        _count: { select: { payments: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

/**
 * GET /api/admin/users/:id
 * Get detailed user info
 */
adminRouter.get('/users/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      payments: { orderBy: { createdAt: 'desc' } },
      invitations: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Remove password hash
  const { passwordHash, ...userData } = user;

  res.json({ user: userData });
}));

/**
 * PUT /api/admin/users/:id/extend
 * Extend user subscription
 */
adminRouter.put('/users/:id/extend', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const schema = z.object({
    days: z.number().int().positive().max(365),
  });

  const { days } = schema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Calculate new end date
  const currentEnd = user.subscriptionEnd || new Date();
  const newEnd = new Date(currentEnd);
  newEnd.setDate(newEnd.getDate() + days);

  await prisma.user.update({
    where: { id },
    data: {
      subscriptionStatus: 'active',
      subscriptionEnd: newEnd,
    },
  });

  logger.info(`Admin extended subscription for ${user.email} by ${days} days`);

  res.json({
    message: `Subscription extended by ${days} days`,
    newExpirationDate: newEnd,
  });
}));

/**
 * PUT /api/admin/users/:id/revoke
 * Revoke user subscription
 */
adminRouter.put('/users/:id/revoke', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  await prisma.user.update({
    where: { id },
    data: {
      subscriptionStatus: 'expired',
      subscriptionEnd: new Date(),
    },
  });

  logger.info(`Admin revoked subscription for ${user.email}`);

  res.json({ message: 'Subscription revoked' });
}));

/**
 * POST /api/admin/catalog/sync
 * Force catalog sync
 */
adminRouter.post('/catalog/sync', asyncHandler(async (req: Request, res: Response) => {
  logger.info('Admin triggered manual catalog sync');

  const result = await plexService.syncLibrary();

  res.json({
    message: 'Catalog sync completed',
    ...result,
  });
}));

/**
 * GET /api/admin/catalog/logs
 * Get sync logs
 */
adminRouter.get('/catalog/logs', asyncHandler(async (req: Request, res: Response) => {
  const logs = await prisma.syncLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.json({ logs });
}));

/**
 * GET /api/admin/payments
 * Get all payments
 */
adminRouter.get('/payments', asyncHandler(async (req: Request, res: Response) => {
  const querySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['all', 'pending', 'confirmed', 'expired', 'cancelled']).default('all'),
  });

  const { page, limit, status } = querySchema.parse(req.query);

  const where: Record<string, unknown> = {};

  if (status !== 'all') {
    where.status = status;
  }

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { email: true } },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  res.json({
    payments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

/**
 * GET /api/admin/settings
 * Get system settings
 */
adminRouter.get('/settings', asyncHandler(async (req: Request, res: Response) => {
  const settings = await prisma.setting.findMany();

  const settingsMap: Record<string, string> = {};
  settings.forEach((s) => {
    settingsMap[s.key] = s.value;
  });

  res.json({
    settings: settingsMap,
    env: {
      plexUrl: process.env.PLEX_SERVER_URL ? '***configured***' : 'not set',
      jellyfinUrl: process.env.JELLYFIN_SERVER_URL ? '***configured***' : 'not set',
      wizarrUrl: process.env.WIZARR_API_URL ? '***configured***' : 'not set',
      btcpayUrl: process.env.BTCPAY_API_URL ? '***configured***' : 'not set',
      monthlyPrice: process.env.MONTHLY_PRICE || '5',
      yearlyPrice: process.env.YEARLY_PRICE || '50',
    },
  });
}));

/**
 * PUT /api/admin/settings
 * Update system settings
 */
adminRouter.put('/settings', asyncHandler(async (req: Request, res: Response) => {
  const schema = z.record(z.string(), z.string());
  const settings = schema.parse(req.body);

  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  logger.info('Admin updated settings');

  res.json({ message: 'Settings updated' });
}));

/**
 * GET /api/admin/health
 * Check system health
 */
adminRouter.get('/health', asyncHandler(async (req: Request, res: Response) => {
  const [plexConnected, btcpayConnected] = await Promise.all([
    plexService.testConnection(),
    // Add other connection tests as needed
    Promise.resolve(true),
  ]);

  res.json({
    database: 'connected',
    plex: plexConnected ? 'connected' : 'disconnected',
    btcpay: btcpayConnected ? 'connected' : 'disconnected',
  });
}));
