/**
 * Email Service
 * Handles all transactional emails
 */

import nodemailer from 'nodemailer';
import { logger } from '../utils/logger.js';

class EmailService {
  private transporter: nodemailer.Transporter;
  private fromName: string;
  private fromEmail: string;
  private frontendUrl: string;

  constructor() {
    this.fromName = process.env.SMTP_FROM_NAME || 'PlexSub';
    this.fromEmail = process.env.SMTP_FROM_EMAIL || 'noreply@plexsub.com';
    this.frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * Send invitation email after successful payment
   */
  async sendInvitationEmail(
    email: string,
    platform: 'plex' | 'jellyfin',
    inviteUrl: string
  ): Promise<void> {
    const platformName = platform === 'plex' ? 'Plex' : 'Jellyfin';
    const platformInstructions = platform === 'plex'
      ? 'Vous aurez besoin d\'un compte Plex gratuit. Si vous n\'en avez pas, vous pouvez en créer un sur plex.tv.'
      : 'Créez simplement un compte avec le lien d\'invitation ci-dessous.';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #e50914, #b20710); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .button { display: inline-block; background: #e50914; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          .platform-badge { display: inline-block; background: ${platform === 'plex' ? '#e5a00d' : '#00a4dc'}; color: white; padding: 5px 15px; border-radius: 20px; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Bienvenue sur PlexSub!</h1>
            <span class="platform-badge">${platformName}</span>
          </div>
          <div class="content">
            <h2>Votre abonnement est activé!</h2>
            <p>Merci pour votre paiement. Votre accès à notre bibliothèque de streaming est maintenant actif.</p>

            <p><strong>Plateforme choisie:</strong> ${platformName}</p>
            <p>${platformInstructions}</p>

            <p style="text-align: center;">
              <a href="${inviteUrl}" class="button">Créer mon compte ${platformName}</a>
            </p>

            <h3>Prochaines étapes:</h3>
            <ol>
              <li>Cliquez sur le bouton ci-dessus pour créer votre compte</li>
              <li>Suivez les instructions de ${platformName}</li>
              <li>Une fois votre compte créé, retournez sur <a href="${this.frontendUrl}">${this.frontendUrl}</a></li>
              <li>Connectez-vous avec votre email et commencez à regarder!</li>
            </ol>

            <p>Ce lien d'invitation est valable pendant 7 jours.</p>
          </div>
          <div class="footer">
            <p>PlexSub - Votre service de streaming personnel</p>
            <p>Si vous avez des questions, répondez à cet email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail(
      email,
      `Bienvenue sur PlexSub - Votre accès ${platformName}`,
      html
    );
  }

  /**
   * Send subscription expiring reminder
   */
  async sendExpirationReminderEmail(
    email: string,
    daysRemaining: number,
    expirationDate: Date
  ): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff9800; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .button { display: inline-block; background: #e50914; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
          .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Votre abonnement expire bientôt</h1>
          </div>
          <div class="content">
            <div class="warning">
              <strong>Attention:</strong> Votre abonnement expire dans ${daysRemaining} jour${daysRemaining > 1 ? 's' : ''}
              (le ${expirationDate.toLocaleDateString('fr-FR')}).
            </div>

            <p>Pour continuer à profiter de notre catalogue de films et séries, pensez à renouveler votre abonnement.</p>

            <p style="text-align: center;">
              <a href="${this.frontendUrl}/account" class="button">Renouveler maintenant</a>
            </p>

            <p>Si vous ne renouvelez pas, votre accès sera révoqué automatiquement à la date d'expiration.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail(
      email,
      `Rappel: Votre abonnement PlexSub expire dans ${daysRemaining} jours`,
      html
    );
  }

  /**
   * Send subscription expired notification
   */
  async sendSubscriptionExpiredEmail(email: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #dc3545; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .button { display: inline-block; background: #e50914; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Votre abonnement a expiré</h1>
          </div>
          <div class="content">
            <p>Votre abonnement PlexSub est arrivé à expiration et votre accès a été révoqué.</p>

            <p>Vous pouvez toujours parcourir notre catalogue, mais vous ne pourrez plus regarder de contenu jusqu'à ce que vous renouveliez votre abonnement.</p>

            <p style="text-align: center;">
              <a href="${this.frontendUrl}/pricing" class="button">Renouveler mon abonnement</a>
            </p>

            <p>Nous espérons vous revoir bientôt!</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail(
      email,
      'Votre abonnement PlexSub a expiré',
      html
    );
  }

  /**
   * Send payment confirmation
   */
  async sendPaymentConfirmationEmail(
    email: string,
    amount: number,
    currency: string,
    planType: 'monthly' | 'yearly',
    expirationDate: Date
  ): Promise<void> {
    const planName = planType === 'monthly' ? 'Mensuel' : 'Annuel';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #28a745; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .receipt { background: white; padding: 20px; border: 1px solid #ddd; border-radius: 5px; margin: 20px 0; }
          .receipt-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .receipt-row:last-child { border-bottom: none; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Paiement confirmé!</h1>
          </div>
          <div class="content">
            <p>Merci pour votre paiement. Voici votre reçu:</p>

            <div class="receipt">
              <div class="receipt-row">
                <span>Plan:</span>
                <span>${planName}</span>
              </div>
              <div class="receipt-row">
                <span>Montant:</span>
                <span>${amount} ${currency}</span>
              </div>
              <div class="receipt-row">
                <span>Date:</span>
                <span>${new Date().toLocaleDateString('fr-FR')}</span>
              </div>
              <div class="receipt-row">
                <span>Valide jusqu'au:</span>
                <span>${expirationDate.toLocaleDateString('fr-FR')}</span>
              </div>
            </div>

            <p>Votre abonnement est maintenant actif. Profitez de notre catalogue!</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail(
      email,
      'Confirmation de paiement PlexSub',
      html
    );
  }

  /**
   * Generic email sending method
   */
  private async sendEmail(
    to: string,
    subject: string,
    html: string
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"${this.fromName}" <${this.fromEmail}>`,
        to,
        subject,
        html,
      });

      logger.info(`Email sent to ${to}: ${subject}`);
    } catch (error) {
      logger.error(`Failed to send email to ${to}:`, error);
      // Don't throw - email failure shouldn't break the flow
    }
  }

  /**
   * Test email configuration
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch {
      return false;
    }
  }
}

export const emailService = new EmailService();
export default emailService;
