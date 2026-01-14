/**
 * Wizarr API Service
 * Handles invitation generation for Plex and Jellyfin
 */

import axios, { AxiosInstance } from 'axios';
import { prisma } from '../utils/prisma.js';
import { logger } from '../utils/logger.js';
import { emailService } from './email.service.js';

interface WizarrInvitationResponse {
  code: string;
  expires: string;
  used: boolean;
  plex_allow_sync?: boolean;
  jellyfin_libraries?: string[];
}

class WizarrService {
  private client: AxiosInstance;

  constructor() {
    const apiUrl = process.env.WIZARR_API_URL || '';
    const apiKey = process.env.WIZARR_API_KEY || '';

    this.client = axios.create({
      baseURL: apiUrl,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Create invitation for Plex or Jellyfin
   */
  async createInvitation(
    userId: string,
    email: string,
    platform: 'plex' | 'jellyfin',
    durationDays: number = 365
  ): Promise<{ code: string; inviteUrl: string }> {
    try {
      const response = await this.client.post<WizarrInvitationResponse>(
        '/invitations',
        {
          email,
          platform,
          duration_days: durationDays,
          unlimited: false,
          specific_libraries: [],
        }
      );

      const invitation = response.data;

      // Store invitation in database
      await prisma.wizarrInvitation.create({
        data: {
          userId,
          invitationCode: invitation.code,
          platform,
        },
      });

      const wizarrUrl = process.env.WIZARR_API_URL?.replace('/api', '') || '';
      const inviteUrl = `${wizarrUrl}/join/${invitation.code}`;

      logger.info(`Wizarr invitation created: ${invitation.code} for ${email} (${platform})`);

      // Send invitation email
      await emailService.sendInvitationEmail(email, platform, inviteUrl);

      return {
        code: invitation.code,
        inviteUrl,
      };
    } catch (error) {
      logger.error('Failed to create Wizarr invitation:', error);
      throw error;
    }
  }

  /**
   * Revoke user access (on subscription expiry)
   */
  async revokeAccess(userId: string): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { invitations: true },
      });

      if (!user) {
        logger.warn(`User ${userId} not found for revocation`);
        return;
      }

      // Delete invitations via Wizarr API
      for (const invitation of user.invitations) {
        try {
          await this.client.delete(`/invitations/${invitation.invitationCode}`);
          logger.info(`Revoked invitation: ${invitation.invitationCode}`);
        } catch (error) {
          logger.warn(`Failed to revoke invitation ${invitation.invitationCode}:`, error);
        }
      }

      // Update user status
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'expired',
        },
      });

      // Send expiration email
      await emailService.sendSubscriptionExpiredEmail(user.email);

      logger.info(`Access revoked for user: ${user.email}`);
    } catch (error) {
      logger.error('Failed to revoke access:', error);
      throw error;
    }
  }

  /**
   * Mark invitation as used
   */
  async markInvitationUsed(code: string): Promise<void> {
    await prisma.wizarrInvitation.update({
      where: { invitationCode: code },
      data: {
        used: true,
        usedAt: new Date(),
      },
    });
  }

  /**
   * Test connection to Wizarr
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/settings');
      return true;
    } catch {
      return false;
    }
  }
}

export const wizarrService = new WizarrService();
export default wizarrService;
