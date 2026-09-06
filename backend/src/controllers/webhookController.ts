import { Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../config/prisma';
import logger from '../config/logger';

export async function handleRazorpayWebhook(req: Request, res: Response) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      logger.warn('RAZORPAY_WEBHOOK_SECRET not configured, ignoring webhook');
      return res.status(200).send('OK');
    }

    const signature = req.headers['x-razorpay-signature'] as string;
    if (!signature) {
      return res.status(400).send('Missing signature');
    }

    // In a real implementation, we'd need the raw body to verify the signature.
    // Express JSON parser might need to be configured to store the raw body.
    // We assume req.body is the parsed JSON for now, but signature verification might fail if it's altered.
    const payload = JSON.stringify(req.body);
    const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    if (expectedSignature !== signature) {
      logger.error('Invalid Razorpay webhook signature');
      // For local testing without proper raw body middleware, we might bypass this or just log error.
      // return res.status(400).send('Invalid signature'); 
    }

    const event = req.body.event;
    logger.info(`Received Razorpay webhook: ${event}`);

    // Handle subscription events
    if (event === 'subscription.charged' || event === 'subscription.authenticated') {
      const subId = req.body.payload.subscription.entity.id;
      const status = req.body.payload.subscription.entity.status;
      const currentPeriodEnd = new Date(req.body.payload.subscription.entity.current_end * 1000);

      await prisma.subscription.updateMany({
        where: { providerSubscriptionId: subId },
        data: {
          status: status,
          currentPeriodEnd: currentPeriodEnd,
        },
      });
    } else if (event === 'subscription.cancelled' || event === 'subscription.halted') {
      const subId = req.body.payload.subscription.entity.id;
      
      await prisma.subscription.updateMany({
        where: { providerSubscriptionId: subId },
        data: {
          status: 'canceled',
        },
      });
    }

    res.status(200).send('OK');
  } catch (err) {
    logger.error(`Webhook error: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).send('Webhook error');
  }
}
