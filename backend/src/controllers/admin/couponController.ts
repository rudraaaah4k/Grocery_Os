import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

/**
 * GET /api/admin/coupons
 */
export async function listCoupons(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { search, active, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    const where: Record<string, unknown> = { storeId };

    if (search) {
      where.OR = [
        { code: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (active !== undefined) {
      where.isActive = active === 'true';
    }

    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        where: where as any,
        include: {
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.coupon.count({ where: where as any }),
    ]);

    res.json({
      coupons,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/coupons
 */
export async function createCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      code,
      description,
      type,
      value,
      minOrderValue,
      maxDiscount,
      usageLimit,
      perUserLimit,
      isActive,
      startsAt,
      expiresAt,
    } = req.body;

    if (!code || !value) {
      throw createError('Code and value are required', 400);
    }

    // Check unique code per store
    const existing = await prisma.coupon.findFirst({
      where: { storeId, code: code.toUpperCase() },
    });
    if (existing) {
      throw createError('A coupon with this code already exists', 409);
    }

    const coupon = await prisma.coupon.create({
      data: {
        storeId,
        code: code.toUpperCase(),
        description: description || null,
        type: type || 'PERCENTAGE',
        value,
        minOrderValue: minOrderValue || null,
        maxDiscount: maxDiscount || null,
        usageLimit: usageLimit || null,
        perUserLimit: perUserLimit || null,
        isActive: isActive !== false,
        startsAt: startsAt ? new Date(startsAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    res.status(201).json({ coupon });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/coupons/:id
 */
export async function updateCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const existing = await prisma.coupon.findFirst({
      where: { id: req.params.id, storeId },
    });
    if (!existing) {
      throw createError('Coupon not found', 404);
    }

    const {
      code,
      description,
      type,
      value,
      minOrderValue,
      maxDiscount,
      usageLimit,
      perUserLimit,
      isActive,
      startsAt,
      expiresAt,
    } = req.body;

    // If code changed, check uniqueness
    if (code && code.toUpperCase() !== existing.code) {
      const clash = await prisma.coupon.findFirst({
        where: { storeId, code: code.toUpperCase(), id: { not: existing.id } },
      });
      if (clash) {
        throw createError('A coupon with this code already exists', 409);
      }
    }

    const coupon = await prisma.coupon.update({
      where: { id: existing.id },
      data: {
        ...(code !== undefined && { code: code.toUpperCase() }),
        ...(description !== undefined && { description: description || null }),
        ...(type !== undefined && { type }),
        ...(value !== undefined && { value }),
        ...(minOrderValue !== undefined && { minOrderValue: minOrderValue || null }),
        ...(maxDiscount !== undefined && { maxDiscount: maxDiscount || null }),
        ...(usageLimit !== undefined && { usageLimit: usageLimit || null }),
        ...(perUserLimit !== undefined && { perUserLimit: perUserLimit || null }),
        ...(isActive !== undefined && { isActive }),
        ...(startsAt !== undefined && { startsAt: startsAt ? new Date(startsAt) : null }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
      },
    });

    res.json({ coupon });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/coupons/:id
 */
export async function deleteCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const existing = await prisma.coupon.findFirst({
      where: { id: req.params.id, storeId },
      include: { _count: { select: { orders: true } } },
    });
    if (!existing) {
      throw createError('Coupon not found', 404);
    }

    // If coupon was used in orders, deactivate instead of deleting
    if (existing._count.orders > 0) {
      await prisma.coupon.update({
        where: { id: existing.id },
        data: { isActive: false },
      });
      res.json({ message: 'Coupon deactivated (used in existing orders)', softDeleted: true });
    } else {
      await prisma.coupon.delete({ where: { id: existing.id } });
      res.json({ message: 'Coupon deleted permanently' });
    }
  } catch (err) {
    next(err);
  }
}
