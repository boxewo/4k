/**
 * Webhook Routes
 * Handle external webhooks from BTCPay and Wizarr
 */

import { Router, Request, Response } from 'express';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { btcpayService } from '../services/btcpay.service.js';
import { wizarrService } from '../services/wizarr.service.js';
import { emailService } from '../services/email.service.js';
import { prisma } from '../utils/prisma.js';
import { logger } from '../utils/logger.js';

export const webhookRouter = Router();

/**
 * POST /api/webhooks/btcpay
 * Handle BTCPay payment webhooks
 */
webhookRouter.post('/btcpay', asyncHandler(async (req: Request, res: Response) => {
  // Get raw body for signature verification
  const rawBody = req.body as Buffer;
  const signature = req.headers['btcpay-sig'] as string;

  if (!signature) {
    throw new ApiError(400, 'Missing signature header');
  }

  // Verify signature
  const isValid = btcpayService.verifyWebhookSignature(rawBody, signature);

  if (!isValid) {
    logger.warn('Invalid BTCPay webhook signature');
    throw new ApiError(401, 'Invalid signature');
  }

  // Parse payload
  const payload = JSON.parse(rawBody.toString());
  logger.info('BTCPay webhook received:', { type: payload.type, invoiceId: payload.invoiceId });

  // Process webhook
  await btcpayService.processWebhook(payload);

  // If payment confirmed, create Wizarr invitation
  if (payload.type === 'InvoiceSettled' || payload.type === 'InvoicePaymentSettled') {
    const payment = await prisma.payment.findUnique({
      where: { btcpayInvoiceId: payload.invoiceId },
      include: { user: true },
    });

    if (payment && payment.status === 'confirmed') {
      try {
        // Create Wizarr invitation
        await wizarrService.createInvitation(
          payment.userId,
          payment.user.email,
          payment.platform,
          payment.planType === 'yearly' ? 365 : 30
        );

        // Send payment confirmation email
        const user = await prisma.user.findUnique({
          where: { id: payment.userId },
        });

        if (user && user.subscriptionEnd) {
          await emailService.sendPaymentConfirmationEmail(
            user.email,
            Number(payment.amount),
            payment.currency,
            payment.planType,
            user.subscriptionEnd
          );
        }

        logger.info(`Payment processed and invitation created for ${payment.user.email}`);
      } catch (error) {
        logger.error('Failed to create invitation after payment:', error);
        // Don't throw - payment is still confirmed
      }
    }
  }

  res.json({ received: true });
}));

/**
 * POST /api/webhooks/wizarr
 * Handle Wizarr webhooks (invitation used, etc.)
 */
webhookRouter.post('/wizarr', asyncHandler(async (req: Request, res: Response) => {
  const { event, code, email } = req.body;

  logger.info('Wizarr webhook received:', { event, code });

  switch (event) {
    case 'invitation.used':
      // Mark invitation as used
      await wizarrService.markInvitationUsed(code);
      logger.info(`Invitation ${code} marked as used`);
      break;

    case 'user.created':
      // User created their account on Plex/Jellyfin
      logger.info(`User created account: ${email}`);
      break;

    default:
      logger.info(`Unhandled Wizarr event: ${event}`);
  }

  res.json({ received: true });
}));

/**
 * GET /api/webhooks/test
 * Test endpoint for webhook configuration
 */
webhookRouter.get('/test', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    message: 'Webhook endpoint is reachable',
    timestamp: new Date().toISOString(),
  });
});
