/**
 * Payment Routes
 * Create invoices and check payment status
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';
import { btcpayService } from '../services/btcpay.service.js';
import * as authService from '../services/auth.service.js';

export const paymentRouter = Router();

// Validation schemas
const createInvoiceSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').optional(),
  planType: z.enum(['monthly', 'yearly']),
  platform: z.enum(['plex', 'jellyfin']),
});

/**
 * POST /api/payments/create
 * Create a new payment invoice
 */
paymentRouter.post('/create', optionalAuth, asyncHandler(async (req: Request, res: Response) => {
  const { email, password, planType, platform } = createInvoiceSchema.parse(req.body);

  let userId: string;
  let isNewUser = false;

  // Check if user exists
  let user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (user) {
    // Existing user
    userId = user.id;

    // Check if already has active subscription
    if (user.subscriptionStatus === 'active') {
      // Allow renewal
      if (user.subscriptionEnd && new Date(user.subscriptionEnd) > new Date()) {
        // Extend subscription
      }
    }
  } else {
    // New user - need password
    if (!password) {
      throw new ApiError(400, 'Password required for new accounts');
    }

    // Create new user
    const result = await authService.registerUser(email, password);
    userId = result.user.id;
    isNewUser = true;
  }

  // Create BTCPay invoice
  const { invoiceId, checkoutUrl } = await btcpayService.createInvoice(
    userId,
    email,
    planType,
    platform
  );

  res.status(201).json({
    invoiceId,
    checkoutUrl,
    isNewUser,
    message: 'Invoice created successfully',
  });
}));

/**
 * GET /api/payments/:invoiceId/status
 * Get payment status
 */
paymentRouter.get('/:invoiceId/status', asyncHandler(async (req: Request, res: Response) => {
  const { invoiceId } = req.params;

  // Get from database
  const payment = await prisma.payment.findUnique({
    where: { btcpayInvoiceId: invoiceId },
    select: {
      id: true,
      status: true,
      amount: true,
      currency: true,
      planType: true,
      platform: true,
      createdAt: true,
      confirmedAt: true,
    },
  });

  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }

  // Also check BTCPay for latest status
  const btcpayInvoice = await btcpayService.getInvoice(invoiceId);

  res.json({
    payment,
    btcpayStatus: btcpayInvoice?.status || null,
  });
}));

/**
 * GET /api/payments/plans
 * Get available subscription plans
 */
paymentRouter.get('/plans', asyncHandler(async (req: Request, res: Response) => {
  const plans = [
    {
      id: 'monthly',
      name: 'Mensuel',
      price: parseFloat(process.env.MONTHLY_PRICE || '5'),
      currency: process.env.CURRENCY || 'EUR',
      duration: parseInt(process.env.MONTHLY_DURATION_DAYS || '30'),
      durationUnit: 'days',
      features: [
        'Accès illimité au catalogue',
        'Qualité 4K disponible',
        'Support par email',
      ],
    },
    {
      id: 'yearly',
      name: 'Annuel',
      price: parseFloat(process.env.YEARLY_PRICE || '50'),
      currency: process.env.CURRENCY || 'EUR',
      duration: parseInt(process.env.YEARLY_DURATION_DAYS || '365'),
      durationUnit: 'days',
      features: [
        'Accès illimité au catalogue',
        'Qualité 4K disponible',
        'Support prioritaire',
        '2 mois offerts',
      ],
      savings: '17%',
    },
  ];

  res.json({ plans });
}));

/**
 * GET /api/payments/platforms
 * Get available platforms info
 */
paymentRouter.get('/platforms', asyncHandler(async (req: Request, res: Response) => {
  const platforms = [
    {
      id: 'plex',
      name: 'Plex',
      description: 'Interface élégante avec fonctionnalités avancées',
      features: [
        'Applications mobiles et TV',
        'Synchronisation hors-ligne',
        'Collections personnalisées',
        'Intégration smart home',
      ],
      color: '#e5a00d',
    },
    {
      id: 'jellyfin',
      name: 'Jellyfin',
      description: 'Solution open-source et légère',
      features: [
        'Aucun compte externe requis',
        'Interface personnalisable',
        'Léger et rapide',
        '100% gratuit et open-source',
      ],
      color: '#00a4dc',
    },
  ];

  res.json({ platforms });
}));
