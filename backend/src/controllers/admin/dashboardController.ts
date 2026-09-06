import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

/**
 * GET /api/admin/dashboard — admin dashboard stats
 */
export async function getDashboardStats(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const [
      totalProducts,
      totalOrders,
      totalCustomers,
      pendingOrders,
      recentOrders,
      lowStockProducts,
      revenueResult,
      recentMovements,
    ] = await Promise.all([
      prisma.product.count({ where: { storeId } }),
      prisma.order.count({ where: { storeId } }),
      prisma.order.groupBy({
        by: ['userId'],
        where: { storeId, userId: { not: null } },
      }).then(g => g.length),
      prisma.order.count({
        where: { storeId, status: { in: ['PENDING', 'CONFIRMED'] } },
      }),
      prisma.order.findMany({
        where: { storeId },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.product.findMany({
        where: {
          storeId,
          isActive: true,
          variants: { some: { inventory: { quantityInStock: { lte: 10 } } } },
        },
        include: {
          variants: { include: { inventory: { select: { quantityInStock: true, reorderLevel: true } } } },
        },
        take: 10,
      }),
      prisma.order.aggregate({
        where: { storeId, paymentStatus: 'PAID' },
        _sum: { grandTotal: true },
      }),
      prisma.stockMovement.findMany({
        where: { variant: { product: { storeId } } },
        include: {
          variant: { include: { product: { select: { name: true, id: true } } } },
          actor: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const recentActivity = recentMovements.map(m => ({
      id: m.id,
      title: `${m.type} - ${m.variant.product.name} (${m.variant.name})`,
      description: `${m.quantity > 0 ? '+' : ''}${m.quantity} (${m.reason || 'No reason'})`,
      date: m.createdAt,
      actor: m.actor?.name || 'System',
    }));

    res.json({
      stats: {
        totalProducts,
        totalOrders,
        totalCustomers,
        pendingOrders,
        totalRevenue: revenueResult._sum.grandTotal || 0,
      },
      recentOrders,
      lowStockProducts,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}
