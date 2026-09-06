import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { createError } from '../middleware/errorHandler';

/**
 * POST /api/reviews/:productId
 * Create a review for a product. Must have purchased it via a COMPLETED order.
 */
export async function createReview(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      throw createError('Rating must be between 1 and 5', 400);
    }

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw createError('Product not found', 404);
    }

    // Enforce server-side: user must have a COMPLETED order containing this product
    const eligibleOrder = await prisma.orderItem.findFirst({
      where: {
        variant: {
          productId,
        },
        order: {
          userId,
          status: 'COMPLETED',
        },
      },
    });

    if (!eligibleOrder) {
      throw createError('You must purchase this product before reviewing it', 403);
    }

    // Check if user already reviewed this product
    const existingReview = await prisma.review.findFirst({
      where: { productId, userId },
    });

    if (existingReview) {
      throw createError('You have already reviewed this product', 400);
    }

    const review = await prisma.review.create({
      data: {
        productId,
        userId,
        rating,
        comment,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
}
