import { Request, Response, NextFunction } from 'express';
import { Parser } from 'json2csv';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

/**
 * GET /api/admin/reports/revenue
 */
export async function getRevenueReport(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { days = '30' } = req.query;
    const numDays = Math.min(365, Math.max(1, parseInt(days as string, 10)));

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - numDays);

    const orders = await prisma.order.findMany({
      where: {
        storeId,
        status: { not: 'CANCELLED' },
        createdAt: { gte: startDate },
      },
      select: {
        createdAt: true,
        grandTotal: true,
      },
    });

    // Group by day
    const dailyData: Record<string, number> = {};
    for (let i = 0; i < numDays; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dailyData[d.toISOString().split('T')[0]] = 0;
    }

    for (const o of orders) {
      const dateStr = o.createdAt.toISOString().split('T')[0];
      if (dailyData[dateStr] !== undefined) {
        dailyData[dateStr] += Number(o.grandTotal);
      }
    }

    const data = Object.keys(dailyData)
      .sort()
      .map((date) => ({
        date,
        revenue: Math.round(dailyData[date] * 100) / 100,
      }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports/top-products
 */
export async function getTopProductsReport(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    // Get order items from non-cancelled orders
    const items = await prisma.orderItem.groupBy({
      by: ['variantId', 'productName', 'variantName'],
      where: {
        order: {
          storeId,
          status: { not: 'CANCELLED' },
        },
      },
      _sum: {
        quantity: true,
        lineTotal: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 5,
    });

    const data = items.map((i) => ({
      productId: i.variantId,
      name: `${i.productName} (${i.variantName})`,
      quantitySold: i._sum?.quantity || 0,
      revenue: Number(i._sum?.lineTotal) || 0,
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports/export-orders
 */
export async function exportOrdersCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const orders = await prisma.order.findMany({
      where: { storeId },
      include: {
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const flattened = orders.map((o) => ({
      orderNumber: o.orderNumber,
      date: o.createdAt.toISOString(),
      customerName: o.user?.name || o.guestName || 'Guest',
      customerEmail: o.user?.email || o.guestEmail || '',
      status: o.status,
      type: o.type,
      paymentMethod: o.paymentMethod || 'COD',
      paymentStatus: o.paymentStatus,
      subtotal: Number(o.subtotal),
      discount: Number(o.discountTotal),
      tax: Number(o.taxTotal),
      grandTotal: Number(o.grandTotal),
    }));

    const parser = new Parser();
    const csv = parser.parse(flattened);

    res.header('Content-Type', 'text/csv');
    res.attachment(`orders-${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports/customer-analytics
 */
export async function getCustomerAnalytics(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    // Get orders with user info for segmentation and LTV
    const userOrderStats = await prisma.order.groupBy({
      by: ['userId'],
      where: {
        storeId,
        status: { not: 'CANCELLED' },
        userId: { not: null },
      },
      _count: {
        id: true,
      },
      _sum: {
        grandTotal: true,
      },
      _max: {
        createdAt: true,
      }
    });

    let vip = 0;
    let regular = 0;
    let newCustomers = 0;
    let atRisk = 0;
    let totalLtvSum = 0;
    let totalUsers = 0;

    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    for (const stats of userOrderStats) {
      totalUsers++;
      totalLtvSum += Number(stats._sum.grandTotal) || 0;

      const orderCount = stats._count.id;
      const lastOrderDate = stats._max.createdAt;

      if (lastOrderDate && lastOrderDate < sixtyDaysAgo) {
        atRisk++;
      } else if (orderCount >= 4) {
        vip++;
      } else if (orderCount >= 2) {
        regular++;
      } else {
        newCustomers++;
      }
    }

    const averageLtv = totalUsers > 0 ? (totalLtvSum / totalUsers) : 0;

    res.json({
      data: {
        segments: [
          { name: 'VIP (4+ orders)', value: vip },
          { name: 'Regular (2-3 orders)', value: regular },
          { name: 'New (1 order)', value: newCustomers },
          { name: 'At Risk (inactive >60 days)', value: atRisk },
        ],
        ltv: averageLtv,
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports/top-customers
 */
export async function getTopCustomers(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const topUsers = await prisma.order.groupBy({
      by: ['userId'],
      where: {
        storeId,
        status: { not: 'CANCELLED' },
        userId: { not: null },
      },
      _sum: {
        grandTotal: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          grandTotal: 'desc',
        },
      },
      take: 10,
    });

    // Fetch user details for these users
    const userIds = topUsers.map((tu) => tu.userId!).filter(Boolean);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    const data = topUsers.map((tu) => {
      const user = userMap.get(tu.userId!);
      return {
        id: user?.id,
        name: user?.name || 'Unknown',
        email: user?.email || '',
        orderCount: tu._count.id,
        totalSpend: Number(tu._sum.grandTotal) || 0,
      };
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports/cohort-retention
 * Monthly cohort retention (% of signup-month cohort that ordered again in months 1/2/3)
 */
export async function getCohortRetention(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    // Using PostgreSQL raw query for cohort retention
    const rawResult = await prisma.$queryRaw`
      WITH Cohort AS (
        SELECT 
          id AS user_id, 
          date_trunc('month', "createdAt") AS signup_month
        FROM users
      ),
      UserOrders AS (
        SELECT 
          "userId", 
          date_trunc('month', "createdAt") AS order_month
        FROM orders
        WHERE "storeId" = ${storeId} AND "status" != 'CANCELLED' AND "userId" IS NOT NULL
        GROUP BY "userId", date_trunc('month', "createdAt")
      ),
      CohortActivity AS (
        SELECT 
          c.signup_month,
          COUNT(DISTINCT c.user_id) AS total_users,
          COUNT(DISTINCT CASE WHEN o.order_month = c.signup_month + INTERVAL '1 month' THEN o."userId" END) AS month_1,
          COUNT(DISTINCT CASE WHEN o.order_month = c.signup_month + INTERVAL '2 months' THEN o."userId" END) AS month_2,
          COUNT(DISTINCT CASE WHEN o.order_month = c.signup_month + INTERVAL '3 months' THEN o."userId" END) AS month_3
        FROM Cohort c
        LEFT JOIN UserOrders o ON c.user_id = o."userId"
        GROUP BY c.signup_month
        ORDER BY c.signup_month DESC
        LIMIT 12
      )
      SELECT 
        signup_month,
        total_users,
        month_1,
        month_2,
        month_3
      FROM CohortActivity
    `;

    // Format for frontend
    const formattedData = (rawResult as any[]).map((row) => {
      const total = Number(row.total_users) || 1; // avoid div by 0
      return {
        cohort: new Date(row.signup_month).toLocaleDateString(undefined, { year: 'numeric', month: 'short' }),
        totalUsers: Number(row.total_users),
        month1: Math.round((Number(row.month_1) / total) * 100),
        month2: Math.round((Number(row.month_2) / total) * 100),
        month3: Math.round((Number(row.month_3) / total) * 100),
      };
    });

    res.json({ data: formattedData });
  } catch (err) {
    next(err);
  }
}
