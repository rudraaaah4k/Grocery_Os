import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { getStoreBySlugOrDefault } from '../utils/store';
import { createError } from '../middleware/errorHandler';

/**
 * GET /api/store — public store info
 */
export async function getStoreInfo(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = req.query.store as string | undefined;
    const store = await prisma.store.findFirst({
      where: slug ? { slug } : undefined,
      orderBy: { createdAt: 'asc' },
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
 * GET /api/categories — public categories for a store
 */
export async function getCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await getStoreBySlugOrDefault(req.query.store as string | undefined);

    const categories = await prisma.category.findMany({
      where: { storeId: store.id, isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        isFeatured: true,
        sortOrder: true,
        parentId: true,
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });

    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products — public products (with filters)
 */
export async function getProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await getStoreBySlugOrDefault(req.query.store as string | undefined);
    const {
      category,
      featured,
      search,
      page = '1',
      limit = '12',
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    const where: Record<string, unknown> = {
      storeId: store.id,
      isActive: true,
    };

    if (category) {
      const cat = await prisma.category.findFirst({
        where: { storeId: store.id, slug: category as string },
      });
      if (cat) where.categoryId = cat.id;
    }

    if (featured === 'true') {
      where.isFeatured = true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
        { tags: { hasSome: [(search as string).toLowerCase()] } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as any,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: { include: { inventory: { select: { quantityInStock: true } } } },
          _count: { select: { reviews: true } },
        },
        orderBy: { [sort as string]: order as string },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.product.count({ where: where as any }),
    ]);

    res.json({
      products,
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
 * GET /api/products/:slug — single product detail
 */
export async function getProductBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await getStoreBySlugOrDefault(req.query.store as string | undefined);

    const product = await prisma.product.findFirst({
      where: {
        storeId: store.id,
        slug: req.params.slug,
        isActive: true,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { include: { inventory: { select: { quantityInStock: true } } } },
        reviews: {
          where: { isPublished: true },
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) {
      throw createError('Product not found', 404);
    }

    // Get related products from the same category
    const related = product.categoryId
      ? await prisma.product.findMany({
          where: {
            storeId: store.id,
            categoryId: product.categoryId,
            isActive: true,
            id: { not: product.id },
          },
          include: {
            variants: { include: { inventory: { select: { quantityInStock: true } } } },
          },
          take: 4,
        })
      : [];

    res.json({ product, related });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/testimonials — public testimonials
 */
export async function getTestimonials(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await getStoreBySlugOrDefault(req.query.store as string | undefined);

    const testimonials = await prisma.testimonial.findMany({
      where: { storeId: store.id, isPublished: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ testimonials });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/announcements — active announcements
 */
export async function getAnnouncements(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await getStoreBySlugOrDefault(req.query.store as string | undefined);
    const now = new Date();

    const announcements = await prisma.announcement.findMany({
      where: {
        storeId: store.id,
        isActive: true,
        OR: [
          { startsAt: null, endsAt: null },
          { startsAt: { lte: now }, endsAt: null },
          { startsAt: null, endsAt: { gte: now } },
          { startsAt: { lte: now }, endsAt: { gte: now } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ announcements });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/dashboard-stats — public-facing stats (counts only)
 */
export async function getDashboardStats(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await getStoreBySlugOrDefault(req.query.store as string | undefined);

    const [productCount, categoryCount] = await Promise.all([
      prisma.product.count({ where: { storeId: store.id, isActive: true } }),
      prisma.category.count({ where: { storeId: store.id, isActive: true } }),
    ]);

    res.json({
      stats: {
        products: productCount,
        categories: categoryCount,
      },
    });
  } catch (err) {
    next(err);
  }
}
