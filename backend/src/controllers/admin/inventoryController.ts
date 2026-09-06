import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

/**
 * GET /api/admin/inventory
 */
export async function listInventory(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      search,
      lowStock,
      expiring,
      page = '1',
      limit = '20',
      sort = 'updatedAt',
      order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    const productWhere: Record<string, unknown> = { storeId, isActive: true };

    if (search) {
      productWhere.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { sku: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (lowStock === 'true') {
      productWhere.inventory = { quantityInStock: { lte: prisma.inventory.fields?.reorderLevel || 10 } };
    }

    // Build the query based on filters
    const baseWhere: any = {
      product: productWhere,
    };

    if (lowStock === 'true') {
      baseWhere.quantityInStock = { lte: 10 }; // Will compare against reorderLevel in results
    }

    if (expiring === 'true') {
      const alertDate = new Date();
      alertDate.setDate(alertDate.getDate() + 7);
      baseWhere.expiryDate = { lte: alertDate, not: null };
    }

    const [items, total] = await Promise.all([
      prisma.inventory.findMany({
        where: {
          variant: {
            product: { storeId, isActive: true, ...(search ? { OR: [
              { name: { contains: search as string, mode: 'insensitive' } },
              { sku: { contains: search as string, mode: 'insensitive' } },
            ] } : {}) }
          },
          ...(lowStock === 'true' ? { quantityInStock: { lte: 10 } } : {}),
          ...(expiring === 'true' ? { expiryDate: { lte: new Date(Date.now() + 7 * 86400000), not: null } } : {}),
        },
        include: {
          variant: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  sku: true,
                  unit: true,
                  price: true,
                  imageUrl: true,
                  isActive: true,
                  category: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
        orderBy: sort === 'name'
          ? { variant: { product: { name: order as 'asc' | 'desc' } } }
          : { [sort as string]: order as string },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.inventory.count({
        where: {
          variant: {
            product: { storeId, isActive: true, ...(search ? { OR: [
              { name: { contains: search as string, mode: 'insensitive' } },
              { sku: { contains: search as string, mode: 'insensitive' } },
            ] } : {}) }
          },
          ...(lowStock === 'true' ? { quantityInStock: { lte: 10 } } : {}),
          ...(expiring === 'true' ? { expiryDate: { lte: new Date(Date.now() + 7 * 86400000), not: null } } : {}),
        },
      }),
    ]);

    res.json({
      inventory: items,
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
 * POST /api/admin/inventory/:productId/adjust
 */
export async function adjustStock(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { productId } = req.params;
    const { type, quantity, reason, batchNumber, expiryDate, location } = req.body;

    if (!type || quantity === undefined) {
      throw createError('Type and quantity are required', 400);
    }

    const validTypes = ['RESTOCK', 'ADJUSTMENT', 'DAMAGED', 'EXPIRED', 'RETURN'];
    if (!validTypes.includes(type)) {
      throw createError(`Invalid type. Must be one of: ${validTypes.join(', ')}`, 400);
    }

    // Verify product belongs to this store
    const product = await prisma.product.findFirst({
      where: { id: productId, storeId },
      include: { variants: { include: { inventory: true } } },
    });
    if (!product || product.variants.length === 0) {
      throw createError('Product not found', 404);
    }

    const defaultVariant = product.variants[0];

    if (!defaultVariant.inventory) {
      throw createError('Product has no inventory record', 400);
    }

    // Calculate the actual quantity change
    const isAddition = ['RESTOCK', 'RETURN'].includes(type);
    const quantityChange = isAddition ? Math.abs(quantity) : -Math.abs(quantity);
    const newStock = defaultVariant.inventory.quantityInStock + quantityChange;

    if (newStock < 0) {
      throw createError('Stock cannot go below zero', 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      // Update inventory
      const inventory = await tx.inventory.update({
        where: { variantId: defaultVariant.id },
        data: {
          quantityInStock: newStock,
          ...(batchNumber !== undefined && { batchNumber }),
          ...(expiryDate !== undefined && { expiryDate: expiryDate ? new Date(expiryDate) : null }),
          ...(location !== undefined && { location: location || null }),
        },
      });

      // Log stock movement
      const movement = await tx.stockMovement.create({
        data: {
          variantId: defaultVariant.id,
          type,
          quantity: Math.abs(quantity),
          reason: reason || null,
          actorId: req.user!.userId,
        },
      });

      return { inventory, movement };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/inventory/:productId/movements
 */
export async function getStockMovements(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { productId } = req.params;
    const { page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    // Verify product belongs to this store
    const product = await prisma.product.findFirst({
      where: { id: productId, storeId },
    });
    if (!product) {
      throw createError('Product not found', 404);
    }

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where: { variant: { productId } },
        include: {
          actor: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.stockMovement.count({ where: { variant: { productId } } }),
    ]);

    res.json({
      movements,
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
