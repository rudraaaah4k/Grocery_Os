import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

export async function listAnnouncements(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const announcements = await prisma.announcement.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncement(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { title, message, audience, isActive, startsAt, endsAt } = req.body;

    const announcement = await prisma.announcement.create({
      data: {
        storeId,
        title,
        message,
        audience: audience || 'ALL',
        isActive: isActive ?? true,
        startsAt: startsAt ? new Date(startsAt) : null,
        endsAt: endsAt ? new Date(endsAt) : null,
      },
    });

    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
}

export async function updateAnnouncement(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { id } = req.params;
    const { title, message, audience, isActive, startsAt, endsAt } = req.body;

    const existing = await prisma.announcement.findFirst({
      where: { id, storeId },
    });

    if (!existing) throw createError('Announcement not found', 404);

    const announcement = await prisma.announcement.update({
      where: { id },
      data: {
        title,
        message,
        audience,
        isActive,
        startsAt: startsAt ? new Date(startsAt) : null,
        endsAt: endsAt ? new Date(endsAt) : null,
      },
    });

    res.json({ announcement });
  } catch (err) {
    next(err);
  }
}

export async function deleteAnnouncement(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { id } = req.params;

    const existing = await prisma.announcement.findFirst({
      where: { id, storeId },
    });

    if (!existing) throw createError('Announcement not found', 404);

    await prisma.announcement.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
