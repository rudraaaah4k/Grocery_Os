import nodemailer from 'nodemailer';
import logger from '../config/logger';

// Standard opt-in integration pattern:
// If SMTP is not configured, we fallback to a console logger transport
// so local dev still works without crashing.

const isSmtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : nodemailer.createTransport({
      streamTransport: true,
      newline: 'unix',
      buffer: true,
    });

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: SendEmailOptions) {
  try {
    const from = process.env.SMTP_FROM || 'noreply@groceryos.local';
    const info = await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]+>/g, ''), // primitive strip tags if no text provided
    });

    if (isSmtpConfigured) {
      logger.info('Email sent successfully', { to: options.to, messageId: info.messageId });
    } else {
      logger.info('--- MOCK EMAIL DELIVERED ---');
      logger.info(`To: ${options.to}`);
      logger.info(`Subject: ${options.subject}`);
      logger.info('--- BEGIN EMAIL CONTENT ---');
      logger.info((info as any).message.toString());
      logger.info('--- END EMAIL CONTENT ---');
    }
    
    return true;
  } catch (error: any) {
    logger.error('Failed to send email', { error: error.message, to: options.to });
    return false;
  }
}
