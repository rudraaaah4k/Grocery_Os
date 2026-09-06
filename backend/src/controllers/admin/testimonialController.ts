import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

export async function listTestimonials(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const testimonials = await prisma.testimonial.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ testimonials });
  } catch (err) {
    next(err);
  }
}

export async function createTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { customerName, customerRole, avatarUrl, rating, message, isPublished } = req.body;

    const testimonial = await prisma.testimonial.create({
      data: {
        storeId,
        customerName,
        customerRole,
        avatarUrl,
        rating: rating ? Number(rating) : 5,
        message,
        isPublished: isPublished ?? true,
      },
    });

    res.status(201).json({ testimonial });
  } catch (err) {
    next(err);
  }
}

export async function updateTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { id } = req.params;
    const { customerName, customerRole, avatarUrl, rating, message, isPublished } = req.body;

    const existing = await prisma.testimonial.findFirst({
      where: { id, storeId },
    });

    if (!existing) throw createError('Testimonial not found', 404);

    const testimonial = await prisma.testimonial.update({
      where: { id },
      data: {
        customerName,
        customerRole,
        avatarUrl,
        rating: rating !== undefined ? Number(rating) : undefined,
        message,
        isPublished,
      },
    });

    res.json({ testimonial });
  } catch (err) {
    next(err);
  }
}

export async function deleteTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { id } = req.params;

    const existing = await prisma.testimonial.findFirst({
      where: { id, storeId },
    });

    if (!existing) throw createError('Testimonial not found', 404);

    await prisma.testimonial.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
