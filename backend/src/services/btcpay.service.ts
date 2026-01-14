/**
 * BTCPay Server Service
 * Handles payment invoice creation and management
 */

import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import { prisma } from '../utils/prisma.js';
import { logger } from '../utils/logger.js';
import { ApiError } from '../middleware/errorHandler.js';

interface InvoiceMetadata {
  userId: string;
  userEmail: string;
  planType: 'monthly' | 'yearly';
  platform: 'plex' | 'jellyfin';
}

interface CreateInvoiceRequest {
  amount: string;
  currency: string;
  metadata: InvoiceMetadata;
  checkout: {
    redirectURL: string;
    redirectAutomatically: boolean;
    expirationMinutes: number;
  };
}

interface BTCPayInvoice {
  id: string;
  checkoutLink: string;
  status: string;
  amount: string;
  currency: string;
  metadata: InvoiceMetadata;
  expirationTime: number;
  createdTime: number;
}

interface WebhookPayload {
  deliveryId: string;
  webhookId: string;
  originalDeliveryId: string;
  isRedelivery: boolean;
  type: string;
  timestamp: number;
  storeId: string;
  invoiceId: string;
  metadata?: InvoiceMetadata;
}

class BTCPayService {
  private client: AxiosInstance;
  private storeId: string;
  private webhookSecret: string;

  constructor() {
    const apiUrl = process.env.BTCPAY_API_URL || '';
    const apiKey = process.env.BTCPAY_API_KEY || '';
    this.storeId = process.env.BTCPAY_STORE_ID || '';
    this.webhookSecret = process.env.BTCPAY_WEBHOOK_SECRET || '';

    this.client = axios.create({
      baseURL: apiUrl,
      headers: {
        Authorization: `token ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Create a new payment invoice
   */
  async createInvoice(
    userId: string,
    userEmail: string,
    planType: 'monthly' | 'yearly',
    platform: 'plex' | 'jellyfin'
  ): Promise<{ invoiceId: string; checkoutUrl: string }> {
    const amount = planType === 'monthly'
      ? process.env.MONTHLY_PRICE || '5'
      : process.env.YEARLY_PRICE || '50';

    const currency = process.env.CURRENCY || 'EUR';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    const invoiceData: CreateInvoiceRequest = {
      amount,
      currency,
      metadata: {
        userId,
        userEmail,
        planType,
        platform,
      },
      checkout: {
        redirectURL: `${frontendUrl}/payment/success`,
        redirectAutomatically: true,
        expirationMinutes: 60,
      },
    };

    try {
      const response = await this.client.post<BTCPayInvoice>(
        `/api/v1/stores/${this.storeId}/invoices`,
        invoiceData
      );

      const invoice = response.data;

      // Store payment record
      await prisma.payment.create({
        data: {
          userId,
          amount: parseFloat(amount),
          currency,
          planType,
          platform,
          btcpayInvoiceId: invoice.id,
          status: 'pending',
        },
      });

      logger.info(`Invoice created: ${invoice.id} for user ${userEmail}`);

      return {
        invoiceId: invoice.id,
        checkoutUrl: invoice.checkoutLink,
      };
    } catch (error) {
      logger.error('Failed to create BTCPay invoice:', error);
      throw new ApiError(500, 'Failed to create payment invoice');
    }
  }

  /**
   * Get invoice status
   */
  async getInvoice(invoiceId: string): Promise<BTCPayInvoice | null> {
    try {
      const response = await this.client.get<BTCPayInvoice>(
        `/api/v1/stores/${this.storeId}/invoices/${invoiceId}`
      );
      return response.data;
    } catch (error) {
      logger.error(`Failed to get invoice ${invoiceId}:`, error);
      return null;
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: Buffer, signature: string): boolean {
    const hmac = crypto.createHmac('sha256', this.webhookSecret);
    hmac.update(payload);
    const expectedSignature = `sha256=${hmac.digest('hex')}`;

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  /**
   * Process webhook event
   */
  async processWebhook(payload: WebhookPayload): Promise<void> {
    logger.info(`Processing BTCPay webhook: ${payload.type} for invoice ${payload.invoiceId}`);

    const payment = await prisma.payment.findUnique({
      where: { btcpayInvoiceId: payload.invoiceId },
      include: { user: true },
    });

    if (!payment) {
      logger.warn(`Payment not found for invoice ${payload.invoiceId}`);
      return;
    }

    switch (payload.type) {
      case 'InvoiceSettled':
      case 'InvoicePaymentSettled':
        await this.handlePaymentConfirmed(payment.id);
        break;

      case 'InvoiceExpired':
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'expired' },
        });
        break;

      case 'InvoiceInvalid':
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'cancelled' },
        });
        break;

      case 'InvoiceProcessing':
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'processing' },
        });
        break;

      default:
        logger.info(`Unhandled webhook type: ${payload.type}`);
    }
  }

  /**
   * Handle confirmed payment
   */
  private async handlePaymentConfirmed(paymentId: string): Promise<void> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { user: true },
    });

    if (!payment) {
      throw new Error(`Payment ${paymentId} not found`);
    }

    // Calculate subscription end date
    const durationDays = payment.planType === 'monthly'
      ? parseInt(process.env.MONTHLY_DURATION_DAYS || '30')
      : parseInt(process.env.YEARLY_DURATION_DAYS || '365');

    const subscriptionEnd = new Date();
    subscriptionEnd.setDate(subscriptionEnd.getDate() + durationDays);

    // Update payment and user
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'confirmed',
          confirmedAt: new Date(),
        },
      }),
      prisma.user.update({
        where: { id: payment.userId },
        data: {
          subscriptionStatus: 'active',
          subscriptionPlatform: payment.platform,
          subscriptionEnd,
        },
      }),
    ]);

    logger.info(`Payment confirmed: ${payment.id} for user ${payment.user.email}`);

    // Trigger Wizarr invitation (handled by separate service)
    // This will be called from the webhook route
  }

  /**
   * Test connection to BTCPay server
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.client.get(`/api/v1/stores/${this.storeId}`);
      return true;
    } catch {
      return false;
    }
  }
}

export const btcpayService = new BTCPayService();
export default btcpayService;
