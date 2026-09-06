import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';
import { sendEmail } from '../../utils/mailer';
import { sendSms } from '../../utils/sms';

// Valid status transitions
const STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKING', 'CANCELLED'],
  PACKING: ['READY_FOR_PICKUP', 'CANCELLED'],
  READY_FOR_PICKUP: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

/**
 * GET /api/admin/orders
 */
export async function listOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      status,
      search,
      dateFrom,
      dateTo,
      page = '1',
      limit = '20',
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    const where: Record<string, unknown> = { storeId };

    if (status) {
      where.status = status as string;
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search as string, mode: 'insensitive' } },
        { user: { name: { contains: search as string, mode: 'insensitive' } } },
        { user: { email: { contains: search as string, mode: 'insensitive' } } },
        { guestName: { contains: search as string, mode: 'insensitive' } },
        { guestEmail: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom && { gte: new Date(dateFrom as string) }),
        ...(dateTo && { lte: new Date(dateTo as string) }),
      };
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: where as any,
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { items: true } },
        },
        orderBy: { [sort as string]: order as string },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.order.count({ where: where as any }),
    ]);

    res.json({
      orders,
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
 * GET /api/admin/orders/:id
 */
export async function getOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const order = await prisma.order.findFirst({
      where: { id: req.params.id, storeId },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: {
          include: {
            variant: {
              include: {
                product: { select: { id: true, slug: true, imageUrl: true } },
              },
            },
          },
        },
        coupon: { select: { id: true, code: true, type: true, value: true } },
        address: true,
      },
    });

    if (!order) {
      throw createError('Order not found', 404);
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/orders/:id/status
 */
export async function updateOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { status, internalNote } = req.body;

    if (!status) {
      throw createError('Status is required', 400);
    }

    const order = await prisma.order.findFirst({
      where: { id: req.params.id, storeId },
      include: { items: true },
    });

    if (!order) {
      throw createError('Order not found', 404);
    }

    // Validate status transition
    const allowed = STATUS_TRANSITIONS[order.status] || [];
    if (!allowed.includes(status)) {
      throw createError(
        `Cannot transition from ${order.status} to ${status}. Allowed: ${allowed.join(', ') || 'none'}`,
        400
      );
    }

    // If cancelling, release stock
    if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
      await prisma.$transaction(async (tx) => {
        // Release reserved stock for each item
        for (const item of order.items) {
          await tx.inventory.updateMany({
            where: { variantId: item.variantId },
            data: { quantityInStock: { increment: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              variantId: item.variantId,
              type: 'RETURN',
              quantity: item.quantity,
              reason: `Order ${order.orderNumber} cancelled`,
              reference: order.id,
              actorId: req.user!.userId,
            },
          });
        }

        await tx.order.update({
          where: { id: order.id },
          data: {
            status,
            ...(internalNote !== undefined && { internalNote }),
          },
        });
      });
    } else {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status,
          ...(internalNote !== undefined && { internalNote }),
          ...(status === 'COMPLETED' && order.paymentMethod === 'COD' && { paymentStatus: 'PAID' }),
        },
      });
    }

    const updated = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        _count: { select: { items: true } },
      },
    });

    if (updated?.user?.email) {
      const emailHtml = `
        <h1>Order Status Update</h1>
        <p>Your order <strong>#${updated.orderNumber}</strong> has been updated to: <strong>${status}</strong>.</p>
        <p>Thank you for shopping with us!</p>
      `;
      // We don't await to avoid blocking the response
      sendEmail({
        to: updated.user.email,
        subject: `Order ${updated.orderNumber} Status: ${status}`,
        html: emailHtml,
      }).catch(err => console.error('Failed to send status email', err));
    }

    if (updated) {
      const phone = updated.user?.phone || updated.guestPhone;
      if (phone) {
        sendSms({
          to: phone,
          body: `GroceryOS: Your order #${updated.orderNumber} status is now ${status}.`,
        }).catch(err => console.error('Failed to send status SMS', err));
      }
    }

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
}
