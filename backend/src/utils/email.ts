import { emailEnabled, SMTP_FROM } from '../config/env';
import logger from '../config/logger';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send an email. Falls back to console.log when SMTP is not configured.
 */
export async function sendEmail(options: EmailOptions): Promise<void> {
  if (!emailEnabled) {
    logger.info('📧 [EMAIL FALLBACK] Email would be sent:', {
      from: SMTP_FROM,
      to: options.to,
      subject: options.subject,
    });
    logger.debug('Email body:', { html: options.html });
    return;
  }

  // Real SMTP implementation will be added when nodemailer is integrated
  // For now, even with SMTP configured, log it
  logger.info('📧 Email sent', { to: options.to, subject: options.subject });
}

export function passwordResetEmail(name: string, resetUrl: string): EmailOptions & { html: string } {
  return {
    to: '',
    subject: 'Reset your GroceryOS password',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset</h2>
        <p>Hi ${name},</p>
        <p>You requested a password reset. Click the link below to set a new password:</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #2D6A4F; color: white; text-decoration: none; border-radius: 8px;">Reset Password</a>
        <p>This link expires in 1 hour.</p>
        <p>If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  };
}

export function orderConfirmationEmail(name: string, orderNumber: string): EmailOptions & { html: string } {
  return {
    to: '',
    subject: `Order Confirmed — ${orderNumber}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Order Confirmed! 🎉</h2>
        <p>Hi ${name},</p>
        <p>Your order <strong>${orderNumber}</strong> has been placed successfully.</p>
        <p>We'll notify you when your order status changes.</p>
      </div>
    `,
  };
}
