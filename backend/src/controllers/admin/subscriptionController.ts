import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';
import { razorpay, isRazorpayEnabled } from '../../config/razorpay';

/**
 * GET /api/admin/billing/subscription
 * Get the current subscription status for the store
 */
export async function getSubscriptionStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    let subscription = await prisma.subscription.findUnique({
      where: { storeId },
    });

    if (!subscription) {
      // Create a default FREE subscription if it doesn't exist
      subscription = await prisma.subscription.create({
        data: {
          storeId,
          plan: 'FREE',
          status: 'active',
        },
      });
    }

    res.json({ data: subscription });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/billing/subscription/create
 * Create a new subscription via Razorpay
 */
export async function createSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    if (!isRazorpayEnabled || !razorpay) {
      // Mock subscription creation for local dev without Razorpay
      const updated = await prisma.subscription.upsert({
        where: { storeId },
        update: {
          plan: 'PRO',
          status: 'active',
          providerSubscriptionId: `mock_sub_${Date.now()}`,
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          cancelAtPeriodEnd: false,
        },
        create: {
          storeId,
          plan: 'PRO',
          status: 'active',
          providerSubscriptionId: `mock_sub_${Date.now()}`,
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      return res.json({ data: updated });
    }

    // Since Razorpay requires a plan_id, which we don't dynamically create here,
    // we assume a fixed plan ID is available in env var RAZORPAY_PLAN_ID.
    const planId = process.env.RAZORPAY_PLAN_ID;
    if (!planId) {
      throw createError('RAZORPAY_PLAN_ID is not configured on the server', 500);
    }

    // In a real scenario we'd first create a Razorpay Customer for the Store/Admin
    // For simplicity, we just create the subscription.
    const razorpaySub = await razorpay.subscriptions.create({
      plan_id: planId,
      total_count: 120, // Example: 10 years
      customer_notify: 1,
    });

    const updated = await prisma.subscription.upsert({
      where: { storeId },
      update: {
        providerSubscriptionId: razorpaySub.id,
        status: 'pending', // Will become active after first payment
        plan: 'PRO',
      },
      create: {
        storeId,
        providerSubscriptionId: razorpaySub.id,
        status: 'pending',
        plan: 'PRO',
      },
    });

    res.json({ data: updated, subscription_id: razorpaySub.id });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/billing/subscription/cancel
 * Cancel the active subscription
 */
export async function cancelSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
    });

    if (!subscription || !subscription.providerSubscriptionId) {
      throw createError('No active subscription found', 400);
    }

    if (!isRazorpayEnabled || !razorpay || subscription.providerSubscriptionId.startsWith('mock_')) {
      // Mock cancellation
      const updated = await prisma.subscription.update({
        where: { storeId },
        data: {
          status: 'canceled',
          plan: 'FREE',
          cancelAtPeriodEnd: false,
        },
      });
      return res.json({ data: updated });
    }

    // Cancel in Razorpay
    await razorpay.subscriptions.cancel(subscription.providerSubscriptionId, false);

    const updated = await prisma.subscription.update({
      where: { storeId },
      data: {
        status: 'canceled',
        plan: 'FREE',
        cancelAtPeriodEnd: false,
      },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}
