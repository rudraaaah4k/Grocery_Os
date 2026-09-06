import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/**
 * GET /api/admin/categories
 */
export async function listCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { search, active } = req.query;

    const where: Record<string, unknown> = { storeId };

    if (search) {
      where.name = { contains: search as string, mode: 'insensitive' };
    }

    if (active !== undefined) {
      where.isActive = active === 'true';
    }

    const categories = await prisma.category.findMany({
      where: where as any,
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true, children: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/categories
 */
export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { name, description, imageUrl, isFeatured, isActive, sortOrder, parentId } = req.body;

    if (!name) {
      throw createError('Category name is required', 400);
    }

    // Generate unique slug
    let baseSlug = slugify(name);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.category.findFirst({ where: { storeId, slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    // Validate parent belongs to same store
    if (parentId) {
      const parent = await prisma.category.findFirst({ where: { id: parentId, storeId } });
      if (!parent) {
        throw createError('Parent category not found', 400);
      }
    }

    const category = await prisma.category.create({
      data: {
        storeId,
        name,
        slug,
        description: description || null,
        imageUrl: imageUrl || null,
        isFeatured: isFeatured || false,
        isActive: isActive !== false,
        sortOrder: sortOrder || 0,
        parentId: parentId || null,
      },
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true, children: true } },
      },
    });

    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/categories/:id
 */
export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const existing = await prisma.category.findFirst({
      where: { id: req.params.id, storeId },
    });
    if (!existing) {
      throw createError('Category not found', 404);
    }

    const { name, description, imageUrl, isFeatured, isActive, sortOrder, parentId } = req.body;

    // If name changed, regenerate slug
    let slug = existing.slug;
    if (name && name !== existing.name) {
      let baseSlug = slugify(name);
      slug = baseSlug;
      let suffix = 1;
      while (true) {
        const clash = await prisma.category.findFirst({ where: { storeId, slug, id: { not: existing.id } } });
        if (!clash) break;
        slug = `${baseSlug}-${suffix++}`;
      }
    }

    // Prevent circular parent reference
    if (parentId === existing.id) {
      throw createError('A category cannot be its own parent', 400);
    }

    if (parentId) {
      const parent = await prisma.category.findFirst({ where: { id: parentId, storeId } });
      if (!parent) {
        throw createError('Parent category not found', 400);
      }
    }

    const category = await prisma.category.update({
      where: { id: existing.id },
      data: {
        ...(name !== undefined && { name, slug }),
        ...(description !== undefined && { description: description || null }),
        ...(imageUrl !== undefined && { imageUrl: imageUrl || null }),
        ...(isFeatured !== undefined && { isFeatured }),
        ...(isActive !== undefined && { isActive }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(parentId !== undefined && { parentId: parentId || null }),
      },
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true, children: true } },
      },
    });

    res.json({ category });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/categories/:id
 */
export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const existing = await prisma.category.findFirst({
      where: { id: req.params.id, storeId },
      include: { _count: { select: { products: true, children: true } } },
    });
    if (!existing) {
      throw createError('Category not found', 404);
    }

    if (existing._count.children > 0) {
      throw createError('Cannot delete a category with subcategories. Remove or reassign them first.', 400);
    }

    // Unlink products from this category (set categoryId to null)
    if (existing._count.products > 0) {
      await prisma.product.updateMany({
        where: { categoryId: existing.id },
        data: { categoryId: null },
      });
    }

    await prisma.category.delete({ where: { id: existing.id } });
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
}
