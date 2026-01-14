/**
 * User Routes
 * Account management and subscription info
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';
import { logger } from '../utils/logger.js';

export const userRouter = Router();

// All user routes require authentication
userRouter.use(authenticate);

/**
 * GET /api/users/profile
 * Get user profile and subscription info
 */
userRouter.get('/profile', asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      subscriptionPlatform: true,
      subscriptionStatus: true,
      subscriptionEnd: true,
      createdAt: true,
      lastLogin: true,
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.json({ user });
}));

/**
 * GET /api/users/payments
 * Get user payment history
 */
userRouter.get('/payments', asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  const payments = await prisma.payment.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      amount: true,
      currency: true,
      planType: true,
      platform: true,
      status: true,
      createdAt: true,
      confirmedAt: true,
    },
  });

  res.json({ payments });
}));

/**
 * PUT /api/users/platform
 * Change preferred platform (requires new invitation)
 */
userRouter.put('/platform', asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  const schema = z.object({
    platform: z.enum(['plex', 'jellyfin']),
  });

  const { platform } = schema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.subscriptionStatus !== 'active') {
    throw new ApiError(400, 'Active subscription required to change platform');
  }

  if (user.subscriptionPlatform === platform) {
    throw new ApiError(400, 'Already using this platform');
  }

  // Update user platform
  await prisma.user.update({
    where: { id: req.user.id },
    data: { subscriptionPlatform: platform },
  });

  logger.info(`User ${user.email} changed platform to ${platform}`);

  res.json({
    message: `Platform changed to ${platform}. A new invitation will be sent to your email.`,
    platform,
  });

  // Note: In production, you would also:
  // 1. Revoke old Wizarr invitation
  // 2. Create new Wizarr invitation for new platform
  // 3. Send email with new invitation
}));

/**
 * GET /api/users/subscription
 * Get detailed subscription info
 */
userRouter.get('/subscription', asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      subscriptionPlatform: true,
      subscriptionStatus: true,
      subscriptionEnd: true,
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Calculate days remaining
  let daysRemaining: number | null = null;
  if (user.subscriptionEnd && user.subscriptionStatus === 'active') {
    const now = new Date();
    const end = new Date(user.subscriptionEnd);
    daysRemaining = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  }

  res.json({
    platform: user.subscriptionPlatform,
    status: user.subscriptionStatus,
    expiresAt: user.subscriptionEnd,
    daysRemaining,
  });
}));

/**
 * GET /api/users/invitations
 * Get user's Wizarr invitations
 */
userRouter.get('/invitations', asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  const invitations = await prisma.wizarrInvitation.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      invitationCode: true,
      platform: true,
      used: true,
      createdAt: true,
      usedAt: true,
    },
  });

  res.json({ invitations });
}));

/**
 * DELETE /api/users/account
 * Delete user account (self-service)
 */
userRouter.delete('/account', asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  const schema = z.object({
    confirmEmail: z.string().email(),
  });

  const { confirmEmail } = schema.parse(req.body);

  if (confirmEmail !== req.user.email) {
    throw new ApiError(400, 'Email confirmation does not match');
  }

  // Delete user (cascades to payments, invitations, tokens)
  await prisma.user.delete({
    where: { id: req.user.id },
  });

  logger.info(`User deleted account: ${req.user.email}`);

  res.json({ message: 'Account deleted successfully' });
}));
