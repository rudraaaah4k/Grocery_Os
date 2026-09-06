import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

/**
 * GET /api/admin/customers
 */
export async function listCustomers(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      search,
      active,
      page = '1',
      limit = '20',
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    // Only show customers who have ordered from this store
    const where: Record<string, unknown> = {
      role: 'CUSTOMER',
      orders: { some: { storeId } },
    };

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
        { phone: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (active !== undefined) {
      where.isActive = active === 'true';
    }

    const [customers, total] = await Promise.all([
      prisma.user.findMany({
        where: where as any,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              orders: { where: { storeId } },
            },
          },
          orders: {
            where: { storeId, paymentStatus: 'PAID' },
            select: { grandTotal: true },
          },
        },
        orderBy: { [sort as string]: order as string },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.user.count({ where: where as any }),
    ]);

    // Compute totalSpend from orders
    const enriched = customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      avatarUrl: c.avatarUrl,
      isActive: c.isActive,
      createdAt: c.createdAt,
      orderCount: c._count.orders,
      totalSpend: c.orders.reduce((sum, o) => sum + Number(o.grandTotal), 0),
    }));

    res.json({
      customers: enriched,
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
 * GET /api/admin/customers/:id
 */
export async function getCustomer(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const customer = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        role: 'CUSTOMER',
        orders: { some: { storeId } },
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
        addresses: true,
        orders: {
          where: { storeId },
          include: {
            _count: { select: { items: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!customer) {
      throw createError('Customer not found', 404);
    }

    res.json({ customer });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/customers/:id/status
 */
export async function updateCustomerStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { isActive } = req.body;

    if (isActive === undefined) {
      throw createError('isActive is required', 400);
    }

    // Verify customer has ordered from this store
    const customer = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        role: 'CUSTOMER',
        orders: { some: { storeId } },
      },
    });

    if (!customer) {
      throw createError('Customer not found', 404);
    }

    const updated = await prisma.user.update({
      where: { id: customer.id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    res.json({ customer: updated });
  } catch (err) {
    next(err);
  }
}
