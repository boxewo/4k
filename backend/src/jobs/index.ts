/**
 * Cron Jobs
 * Automated tasks for catalog sync and subscription management
 */

import cron from 'node-cron';
import { prisma } from '../utils/prisma.js';
import { logger } from '../utils/logger.js';
import { plexService } from '../services/plex.service.js';
import { wizarrService } from '../services/wizarr.service.js';
import { emailService } from '../services/email.service.js';
import { cleanupExpiredTokens } from '../services/auth.service.js';

/**
 * Initialize all cron jobs
 */
export function initCronJobs(): void {
  // Catalog sync - every hour
  const catalogSyncCron = process.env.CATALOG_SYNC_CRON || '0 * * * *';
  cron.schedule(catalogSyncCron, async () => {
    logger.info('Starting scheduled catalog sync...');
    try {
      const result = await plexService.syncLibrary();
      logger.info(`Catalog sync completed: ${result.added} added, ${result.updated} updated`);
    } catch (error) {
      logger.error('Scheduled catalog sync failed:', error);
    }
  });

  // Subscription check - daily at midnight
  const subscriptionCheckCron = process.env.SUBSCRIPTION_CHECK_CRON || '0 0 * * *';
  cron.schedule(subscriptionCheckCron, async () => {
    logger.info('Starting subscription expiration check...');
    try {
      await checkSubscriptionExpirations();
    } catch (error) {
      logger.error('Subscription check failed:', error);
    }
  });

  // Expiration reminders - daily at 9 AM
  cron.schedule('0 9 * * *', async () => {
    logger.info('Starting expiration reminder check...');
    try {
      await sendExpirationReminders();
    } catch (error) {
      logger.error('Expiration reminder check failed:', error);
    }
  });

  // Cleanup expired tokens - daily at 3 AM
  cron.schedule('0 3 * * *', async () => {
    logger.info('Starting token cleanup...');
    try {
      const count = await cleanupExpiredTokens();
      logger.info(`Cleaned up ${count} expired tokens`);
    } catch (error) {
      logger.error('Token cleanup failed:', error);
    }
  });

  // Initial catalog sync on startup (delayed by 30 seconds)
  setTimeout(async () => {
    logger.info('Running initial catalog sync...');
    try {
      const result = await plexService.syncLibrary();
      logger.info(`Initial catalog sync completed: ${result.total} items`);
    } catch (error) {
      logger.error('Initial catalog sync failed:', error);
    }
  }, 30000);

  logger.info('Cron jobs scheduled:');
  logger.info(`  - Catalog sync: ${catalogSyncCron}`);
  logger.info(`  - Subscription check: ${subscriptionCheckCron}`);
  logger.info('  - Expiration reminders: 0 9 * * *');
  logger.info('  - Token cleanup: 0 3 * * *');
}

/**
 * Check for expired subscriptions and revoke access
 */
async function checkSubscriptionExpirations(): Promise<void> {
  const now = new Date();

  // Find expired subscriptions
  const expiredUsers = await prisma.user.findMany({
    where: {
      subscriptionStatus: 'active',
      subscriptionEnd: {
        lte: now,
      },
    },
  });

  logger.info(`Found ${expiredUsers.length} expired subscriptions`);

  for (const user of expiredUsers) {
    try {
      // Revoke access via Wizarr
      await wizarrService.revokeAccess(user.id);

      // Log sync result
      await prisma.syncLog.create({
        data: {
          type: 'subscriptions',
          status: 'success',
          itemsCount: 1,
        },
      });

      logger.info(`Revoked access for expired user: ${user.email}`);
    } catch (error) {
      logger.error(`Failed to revoke access for ${user.email}:`, error);

      await prisma.syncLog.create({
        data: {
          type: 'subscriptions',
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }
  }
}

/**
 * Send expiration reminder emails
 */
async function sendExpirationReminders(): Promise<void> {
  const reminderDays = parseInt(process.env.REMINDER_DAYS_BEFORE || '7');
  const reminderDate = new Date();
  reminderDate.setDate(reminderDate.getDate() + reminderDays);

  // Find users expiring within reminder window
  const expiringUsers = await prisma.user.findMany({
    where: {
      subscriptionStatus: 'active',
      subscriptionEnd: {
        gte: new Date(),
        lte: reminderDate,
      },
    },
  });

  logger.info(`Found ${expiringUsers.length} users expiring within ${reminderDays} days`);

  for (const user of expiringUsers) {
    if (!user.subscriptionEnd) continue;

    const daysRemaining = Math.ceil(
      (user.subscriptionEnd.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );

    try {
      await emailService.sendExpirationReminderEmail(
        user.email,
        daysRemaining,
        user.subscriptionEnd
      );

      logger.info(`Sent expiration reminder to ${user.email} (${daysRemaining} days remaining)`);
    } catch (error) {
      logger.error(`Failed to send reminder to ${user.email}:`, error);
    }
  }
}

/**
 * Manually trigger catalog sync (for testing)
 */
export async function triggerCatalogSync(): Promise<void> {
  logger.info('Manual catalog sync triggered');
  await plexService.syncLibrary();
}

/**
 * Manually trigger subscription check (for testing)
 */
export async function triggerSubscriptionCheck(): Promise<void> {
  logger.info('Manual subscription check triggered');
  await checkSubscriptionExpirations();
}
