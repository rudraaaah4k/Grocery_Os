import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { createError } from '../middleware/errorHandler';

/**
 * GET /api/users/me/addresses
 */
export async function getAddresses(req: Request, res: Response, next: NextFunction) {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/users/me/addresses
 */
export async function addAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const { label, line1, line2, city, state, postalCode, country, isDefault } = req.body;

    if (!line1 || !city || !state || !postalCode) {
      throw createError('Required address fields missing', 400);
    }

    if (isDefault) {
      // Clear other defaults
      await prisma.address.updateMany({
        where: { userId: req.user!.userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user!.userId,
        label: label || 'Home',
        line1,
        line2,
        city,
        state,
        postalCode,
        country: country || 'IN',
        isDefault: Boolean(isDefault),
      },
    });

    res.status(201).json({ address });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/users/me/addresses/:id/default
 */
export async function setDefaultAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const address = await prisma.address.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!address) {
      throw createError('Address not found', 404);
    }

    await prisma.$transaction([
      prisma.address.updateMany({
        where: { userId: req.user!.userId },
        data: { isDefault: false },
      }),
      prisma.address.update({
        where: { id },
        data: { isDefault: true },
      }),
    ]);

    res.json({ message: 'Default address updated' });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/users/me/addresses/:id
 */
export async function deleteAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const address = await prisma.address.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!address) {
      throw createError('Address not found', 404);
    }

    await prisma.address.delete({
      where: { id },
    });

    res.json({ message: 'Address deleted' });
  } catch (err) {
    next(err);
  }
}
