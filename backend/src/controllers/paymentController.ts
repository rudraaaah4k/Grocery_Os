import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import prisma from '../config/prisma';
import { createError } from '../middleware/errorHandler';
import logger from '../config/logger';
import { isRazorpayEnabled } from '../config/razorpay';

/**
 * POST /api/orders/verify-payment
 * Verify Razorpay payment signature and update order status.
 */
export async function verifyPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw createError('Missing payment verification details', 400);
    }

    if (!isRazorpayEnabled) {
      throw createError('Razorpay is not configured on this server', 400);
    }

    // Verify signature
    const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generatedSignature = hmac.digest('hex');

    if (generatedSignature !== razorpay_signature) {
      throw createError('Invalid payment signature', 400);
    }

    // Find the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw createError('Order not found', 404);
    }

    if (order.userId && order.userId !== req.user?.userId) {
       throw createError('Unauthorized to update this order', 403);
    }

    // Update order status to PAID
    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        paymentReference: razorpay_payment_id,
      },
    });

    logger.info(`Payment verified for order ${order.orderNumber}`, { razorpay_payment_id });

    res.json({ message: 'Payment verified successfully' });
  } catch (err) {
    next(err);
  }
}
