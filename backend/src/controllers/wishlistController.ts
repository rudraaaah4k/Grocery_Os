import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { createError } from '../middleware/errorHandler';

/**
 * GET /api/wishlist
 * List user's wishlisted products
 */
export async function getWishlist(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;

    const items = await prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        variant: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                imageUrl: true,
                isActive: true,
              },
            },
            inventory: { select: { quantityInStock: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      items: items.map(item => ({
        id: item.id,
        productId: item.variant.productId,
        variantId: item.variantId,
        product: {
          ...item.variant.product,
          price: item.variant.price,
          inventory: item.variant.inventory,
        },
        createdAt: item.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/wishlist/:productId
 * Add a product to the wishlist
 */
export async function addToWishlist(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });

    if (!product || product.variants.length === 0) {
      throw createError('Product not found', 404);
    }

    const defaultVariant = product.variants[0];

    const item = await prisma.wishlistItem.upsert({
      where: {
        userId_variantId: {
          userId,
          variantId: defaultVariant.id,
        },
      },
      update: {}, // Do nothing if it exists
      create: {
        userId,
        variantId: defaultVariant.id,
      },
    });

    res.status(201).json({ message: 'Added to wishlist', item });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/wishlist/:productId
 * Remove a product from the wishlist
 */
export async function removeFromWishlist(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });

    if (!product || product.variants.length === 0) {
      throw createError('Product not found', 404);
    }

    const defaultVariant = product.variants[0];

    await prisma.wishlistItem.deleteMany({
      where: {
        userId,
        variantId: defaultVariant.id,
      },
    });

    res.json({ message: 'Removed from wishlist' });
  } catch (err) {
    next(err);
  }
}
