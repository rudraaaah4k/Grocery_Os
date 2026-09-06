import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

/**
 * GET /api/admin/settings
 */
export async function getSettings(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        settings: true,
        timings: { orderBy: { dayOfWeek: 'asc' } },
      },
    });

    if (!store) {
      throw createError('Store not found', 404);
    }

    res.json({ store });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/settings/profile
 */
export async function updateProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      name,
      description,
      email,
      phone,
      addressLine1,
      addressLine2,
      city,
      state,
      postalCode,
      country,
      logoUrl,
      bannerUrl,
    } = req.body;

    const store = await prisma.store.update({
      where: { id: storeId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description: description || null }),
        ...(email !== undefined && { email: email || null }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(addressLine1 !== undefined && { addressLine1: addressLine1 || null }),
        ...(addressLine2 !== undefined && { addressLine2: addressLine2 || null }),
        ...(city !== undefined && { city: city || null }),
        ...(state !== undefined && { state: state || null }),
        ...(postalCode !== undefined && { postalCode: postalCode || null }),
        ...(country !== undefined && { country }),
        ...(logoUrl !== undefined && { logoUrl: logoUrl || null }),
        ...(bannerUrl !== undefined && { bannerUrl: bannerUrl || null }),
      },
    });

    res.json({ store });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/settings/preferences
 */
export async function updatePreferences(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      taxPercent,
      lowStockThreshold,
      expiryAlertDays,
      allowGuestCheckout,
      maintenanceMode,
      isPickupEnabled,
      isDeliveryEnabled,
      currency,
      timezone,
      theme,
      socialLinks,
      metaTitle,
      metaDescription,
    } = req.body;

    // Update store-level fields
    if (isPickupEnabled !== undefined || isDeliveryEnabled !== undefined || currency !== undefined || timezone !== undefined) {
      await prisma.store.update({
        where: { id: storeId },
        data: {
          ...(isPickupEnabled !== undefined && { isPickupEnabled }),
          ...(isDeliveryEnabled !== undefined && { isDeliveryEnabled }),
          ...(currency !== undefined && { currency }),
          ...(timezone !== undefined && { timezone }),
        },
      });
    }

    // Upsert store settings
    const settings = await prisma.storeSettings.upsert({
      where: { storeId },
      create: {
        storeId,
        taxPercent: taxPercent ?? 0,
        lowStockThreshold: lowStockThreshold ?? 10,
        expiryAlertDays: expiryAlertDays ?? 7,
        allowGuestCheckout: allowGuestCheckout ?? false,
        maintenanceMode: maintenanceMode ?? false,
        theme: theme ?? 'system',
        socialLinks: socialLinks ?? null,
        metaTitle: metaTitle ?? null,
        metaDescription: metaDescription ?? null,
      },
      update: {
        ...(taxPercent !== undefined && { taxPercent }),
        ...(lowStockThreshold !== undefined && { lowStockThreshold }),
        ...(expiryAlertDays !== undefined && { expiryAlertDays }),
        ...(allowGuestCheckout !== undefined && { allowGuestCheckout }),
        ...(maintenanceMode !== undefined && { maintenanceMode }),
        ...(theme !== undefined && { theme }),
        ...(socialLinks !== undefined && { socialLinks }),
        ...(metaTitle !== undefined && { metaTitle: metaTitle || null }),
        ...(metaDescription !== undefined && { metaDescription: metaDescription || null }),
      },
    });

    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/settings/hours
 */
export async function updateHours(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { timings } = req.body;

    if (!Array.isArray(timings)) {
      throw createError('Timings must be an array', 400);
    }

    // Validate and upsert each day
    const results = await prisma.$transaction(
      timings.map((timing: { dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean }) => {
        if (timing.dayOfWeek < 0 || timing.dayOfWeek > 6) {
          throw createError('dayOfWeek must be 0-6 (Sun-Sat)', 400);
        }

        return prisma.storeTiming.upsert({
          where: {
            storeId_dayOfWeek: {
              storeId,
              dayOfWeek: timing.dayOfWeek,
            },
          },
          create: {
            storeId,
            dayOfWeek: timing.dayOfWeek,
            openTime: timing.openTime || '09:00',
            closeTime: timing.closeTime || '21:00',
            isClosed: timing.isClosed || false,
          },
          update: {
            openTime: timing.openTime,
            closeTime: timing.closeTime,
            isClosed: timing.isClosed,
          },
        });
      })
    );

    res.json({ timings: results });
  } catch (err) {
    next(err);
  }
}
