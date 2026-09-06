import twilio from 'twilio';
import logger from '../config/logger';
import { smsEnabled, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } from '../config/env';

// Standard opt-in integration pattern:
// If Twilio is not configured, we fallback to a console logger
// so local dev still works without crashing.

const client = smsEnabled ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN) : null;

export interface SendSmsOptions {
  to: string;
  body: string;
}

export async function sendSms(options: SendSmsOptions): Promise<boolean> {
  try {
    if (smsEnabled && client) {
      const message = await client.messages.create({
        body: options.body,
        from: TWILIO_PHONE_NUMBER,
        to: options.to,
      });
      logger.info('SMS sent successfully', { to: options.to, messageSid: message.sid });
    } else {
      logger.info('--- MOCK SMS DELIVERED ---');
      logger.info(`To: ${options.to}`);
      logger.info('--- BEGIN SMS CONTENT ---');
      logger.info(options.body);
      logger.info('--- END SMS CONTENT ---');
    }
    
    return true;
  } catch (error: any) {
    logger.error('Failed to send SMS', { error: error.message, to: options.to });
    return false;
  }
}
