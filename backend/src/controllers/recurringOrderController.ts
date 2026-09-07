import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { getStoreIdForUser } from '../utils/store';
import { createError } from '../middleware/errorHandler';
import { OrderType } from '@prisma/client';

/**
 * GET /api/subscriptions
 * Fetch user's recurring orders
 */
export async function getMySubscriptions(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const subscriptions = await prisma.recurringOrder.findMany({
      where: {
        userId: req.user!.userId,
        storeId,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ subscriptions });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/subscriptions
 * Create a new recurring order
 */
export async function createSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { label, items, frequencyDays, orderType, addressId } = req.body;

    if (!label || !items || !Array.isArray(items) || items.length === 0) {
      throw createError('Label and items are required', 400);
    }

    if (![7, 14, 30].includes(frequencyDays)) {
      throw createError('Invalid frequency. Must be 7, 14, or 30 days.', 400);
    }

    // Verify products exist and belong to the store
    for (const item of items) {
      const product = await prisma.product.findFirst({
        where: { id: item.productId, storeId, isActive: true },
      });
      if (!product) {
        throw createError(`Product not found or inactive: ${item.productId}`, 400);
      }
    }

    if (orderType === OrderType.DELIVERY && !addressId) {
      throw createError('Address is required for delivery subscriptions', 400);
    }

    const nextRunAt = new Date();
    nextRunAt.setDate(nextRunAt.getDate() + frequencyDays);

    const subscription = await prisma.recurringOrder.create({
      data: {
        userId: req.user!.userId,
        storeId,
        label,
        items,
        frequencyDays,
        orderType: orderType as OrderType,
        addressId,
        nextRunAt,
      },
    });

    res.status(201).json({ subscription });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/subscriptions/:id
 * Pause, resume or update subscription
 */
export async function updateSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { isActive, label } = req.body;

    const existing = await prisma.recurringOrder.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!existing) {
      throw createError('Subscription not found', 404);
    }

    const updated = await prisma.recurringOrder.update({
      where: { id },
      data: {
        ...(isActive !== undefined && { isActive }),
        ...(label && { label }),
      },
    });

    res.json({ subscription: updated });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/subscriptions/:id
 * Delete a subscription entirely
 */
export async function deleteSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const existing = await prisma.recurringOrder.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!existing) {
      throw createError('Subscription not found', 404);
    }

    await prisma.recurringOrder.delete({
      where: { id },
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
