import { Request, Response, NextFunction } from 'express';
import prisma from '../../config/prisma';
import { getStoreIdForUser } from '../../utils/store';
import { createError } from '../../middleware/errorHandler';
import { parse } from 'csv-parse';
import { Parser } from 'json2csv';
import fs from 'fs';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/**
 * GET /api/admin/products
 */
export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      search,
      category,
      active,
      featured,
      page = '1',
      limit = '20',
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    const where: Record<string, unknown> = { storeId };

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { sku: { contains: search as string, mode: 'insensitive' } },
        { barcode: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.categoryId = category as string;
    }

    if (active !== undefined) {
      where.isActive = active === 'true';
    }

    if (featured === 'true') {
      where.isFeatured = true;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as any,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: { include: { inventory: { select: { quantityInStock: true, reorderLevel: true, expiryDate: true } } } },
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
 * GET /api/admin/products/:id
 */
export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, storeId },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { include: { inventory: true } },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) {
      throw createError('Product not found', 404);
    }

    res.json({ product });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/products
 */
export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const {
      name,
      description,
      categoryId,
      sku,
      barcode,
      unit,
      price,
      compareAtPrice,
      costPrice,
      imageUrl,
      images,
      isFeatured,
      tags,
      quantityInStock,
      reorderLevel,
      batchNumber,
      expiryDate,
      location,
    } = req.body;

    if (!name || price === undefined) {
      throw createError('Name and price are required', 400);
    }

    // Generate unique slug
    let baseSlug = slugify(name);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.product.findFirst({ where: { storeId, slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    // Validate category belongs to store if provided
    if (categoryId) {
      const cat = await prisma.category.findFirst({ where: { id: categoryId, storeId } });
      if (!cat) {
        throw createError('Category not found', 400);
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          storeId,
          name,
          slug,
          description: description || null,
          categoryId: categoryId || null,
          sku: sku || null,
          barcode: barcode || null,
          unit: unit || 'pc',
          price,
          compareAtPrice: compareAtPrice || null,
          costPrice: costPrice || null,
          imageUrl: imageUrl || null,
          images: images || [],
          isFeatured: isFeatured || false,
          tags: tags || [],
          variants: {
            create: {
              name: 'Default',
              sku: sku || null,
              price: price,
              compareAtPrice: compareAtPrice || null,
              costPrice: costPrice || null,
            }
          }
        },
        include: { variants: true }
      });

      const defaultVariant = p.variants[0];

      // Create inventory record
      await tx.inventory.create({
        data: {
          variantId: defaultVariant.id,
          quantityInStock: quantityInStock || 0,
          reorderLevel: reorderLevel || 10,
          batchNumber: batchNumber || null,
          expiryDate: expiryDate ? new Date(expiryDate) : null,
          location: location || null,
        },
      });

      // Log initial stock if any
      if (quantityInStock && quantityInStock > 0) {
        await tx.stockMovement.create({
          data: {
            variantId: defaultVariant.id,
            type: 'RESTOCK',
            quantity: quantityInStock,
            reason: 'Initial stock',
            actorId: req.user!.userId,
          },
        });
      }

      return tx.product.findUnique({
        where: { id: p.id },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: { include: { inventory: true } },
        },
      });
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/products/:id
 */
export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    // Verify product belongs to this store
    const existing = await prisma.product.findFirst({
      where: { id: req.params.id, storeId },
    });
    if (!existing) {
      throw createError('Product not found', 404);
    }

    const {
      name,
      description,
      categoryId,
      sku,
      barcode,
      unit,
      price,
      compareAtPrice,
      costPrice,
      imageUrl,
      images,
      isFeatured,
      isActive,
      tags,
    } = req.body;

    // If name changed, regenerate slug
    let slug = existing.slug;
    if (name && name !== existing.name) {
      let baseSlug = slugify(name);
      slug = baseSlug;
      let suffix = 1;
      while (true) {
        const clash = await prisma.product.findFirst({ where: { storeId, slug, id: { not: existing.id } } });
        if (!clash) break;
        slug = `${baseSlug}-${suffix++}`;
      }
    }

    // Validate category if changed
    if (categoryId !== undefined && categoryId !== existing.categoryId && categoryId !== null) {
      const cat = await prisma.category.findFirst({ where: { id: categoryId, storeId } });
      if (!cat) {
        throw createError('Category not found', 400);
      }
    }

    const product = await prisma.product.update({
      where: { id: existing.id },
      data: {
        ...(name !== undefined && { name, slug }),
        ...(description !== undefined && { description }),
        ...(categoryId !== undefined && { categoryId: categoryId || null }),
        ...(sku !== undefined && { sku: sku || null }),
        ...(barcode !== undefined && { barcode: barcode || null }),
        ...(unit !== undefined && { unit }),
        ...(price !== undefined && { price }),
        ...(compareAtPrice !== undefined && { compareAtPrice: compareAtPrice || null }),
        ...(costPrice !== undefined && { costPrice: costPrice || null }),
        ...(imageUrl !== undefined && { imageUrl: imageUrl || null }),
        ...(images !== undefined && { images }),
        ...(isFeatured !== undefined && { isFeatured }),
        ...(isActive !== undefined && { isActive }),
        ...(tags !== undefined && { tags }),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { include: { inventory: true } },
      },
    });

    res.json({ product });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/products/:id
 */
export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const existing = await prisma.product.findFirst({
      where: { id: req.params.id, storeId },
      include: {
        variants: {
          include: { _count: { select: { orderItems: true } } }
        }
      },
    });
    if (!existing) {
      throw createError('Product not found', 404);
    }

    // If product has order items in any variant, soft-delete instead
    const hasOrders = existing.variants.some((v) => v._count.orderItems > 0);
    if (hasOrders) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { isActive: false },
      });
      res.json({ message: 'Product deactivated (has existing orders)', softDeleted: true });
    } else {
      await prisma.product.delete({ where: { id: existing.id } });
      res.json({ message: 'Product deleted permanently' });
    }
  } catch (err) {
    next(err);
  }
}

export async function exportCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const products = await prisma.product.findMany({
      where: { storeId },
      include: { category: true, variants: { include: { inventory: true } } },
    });

    const data = products.map((p) => {
      const defaultVariant = p.variants[0];
      return {
        name: p.name,
        description: p.description || '',
        category: p.category?.name || '',
        sku: defaultVariant?.sku || p.sku || '',
        barcode: p.barcode || '',
        unit: p.unit,
        price: defaultVariant?.price || p.price,
        compareAtPrice: defaultVariant?.compareAtPrice || p.compareAtPrice || '',
        costPrice: defaultVariant?.costPrice || p.costPrice || '',
        imageUrl: p.imageUrl || '',
        isFeatured: p.isFeatured,
        isActive: p.isActive,
        quantityInStock: defaultVariant?.inventory?.quantityInStock || 0,
        reorderLevel: defaultVariant?.inventory?.reorderLevel || 10,
      };
    });

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header('Content-Type', 'text/csv');
    res.attachment('products.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    if (!req.file) throw createError('No file uploaded', 400);

    const fileContent = fs.readFileSync(req.file.path, 'utf-8');
    
    parse(fileContent, { columns: true, skip_empty_lines: true }, async (err: any, records: any[]) => {
      if (err) return next(createError('Invalid CSV format', 400));
      if (records.length > 1000) return next(createError('File too large. Maximum 1000 rows.', 400));

      const errors: any[] = [];
      let successCount = 0;

      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        try {
          if (!row.name || row.price === undefined) {
            throw new Error('Name and price are required');
          }

          let categoryId = null;
          if (row.category) {
            let cat = await prisma.category.findFirst({
              where: { storeId, name: { equals: row.category, mode: 'insensitive' } }
            });
            if (!cat) {
              let slug = slugify(row.category);
              let suffix = 1;
              while (await prisma.category.findFirst({ where: { storeId, slug } })) {
                slug = `${slugify(row.category)}-${suffix++}`;
              }
              cat = await prisma.category.create({
                data: { storeId, name: row.category, slug }
              });
            }
            categoryId = cat.id;
          }

          const existing = await prisma.product.findFirst({
            where: { storeId, name: { equals: row.name, mode: 'insensitive' } },
            include: { variants: { include: { inventory: true } } },
          });

          if (existing) {
            await prisma.product.update({
              where: { id: existing.id },
              data: {
                description: row.description || existing.description,
                categoryId: categoryId || existing.categoryId,
                sku: row.sku || existing.sku,
                barcode: row.barcode || existing.barcode,
                unit: row.unit || existing.unit,
                price: Number(row.price) || existing.price,
                compareAtPrice: row.compareAtPrice ? Number(row.compareAtPrice) : existing.compareAtPrice,
                costPrice: row.costPrice ? Number(row.costPrice) : existing.costPrice,
                imageUrl: row.imageUrl || existing.imageUrl,
                isFeatured: row.isFeatured ? String(row.isFeatured).toLowerCase() === 'true' : existing.isFeatured,
                isActive: row.isActive ? String(row.isActive).toLowerCase() !== 'false' : existing.isActive,
              }
            });
            if (row.quantityInStock !== undefined && row.quantityInStock !== '' && existing.variants.length > 0) {
               const defaultVariant = existing.variants[0];
               if (defaultVariant.inventory) {
                 await prisma.inventory.update({
                   where: { id: defaultVariant.inventory.id },
                   data: { quantityInStock: Number(row.quantityInStock), reorderLevel: row.reorderLevel ? Number(row.reorderLevel) : defaultVariant.inventory.reorderLevel }
                 });
               }
            }
          } else {
            let slug = slugify(row.name);
            let suffix = 1;
            while (await prisma.product.findFirst({ where: { storeId, slug } })) {
              slug = `${slugify(row.name)}-${suffix++}`;
            }

            const p = await prisma.product.create({
              data: {
                storeId,
                name: row.name,
                slug,
                description: row.description || null,
                categoryId,
                sku: row.sku || null,
                barcode: row.barcode || null,
                unit: row.unit || 'pc',
                price: Number(row.price),
                compareAtPrice: row.compareAtPrice ? Number(row.compareAtPrice) : null,
                costPrice: row.costPrice ? Number(row.costPrice) : null,
                imageUrl: row.imageUrl || null,
                isFeatured: String(row.isFeatured).toLowerCase() === 'true',
                isActive: String(row.isActive).toLowerCase() !== 'false',
                variants: {
                  create: {
                    name: 'Default',
                    sku: row.sku || null,
                    price: Number(row.price),
                    compareAtPrice: row.compareAtPrice ? Number(row.compareAtPrice) : null,
                    costPrice: row.costPrice ? Number(row.costPrice) : null,
                  }
                }
              },
              include: { variants: true }
            });
            await prisma.inventory.create({
              data: {
                variantId: p.variants[0].id,
                quantityInStock: row.quantityInStock ? Number(row.quantityInStock) : 0,
                reorderLevel: row.reorderLevel ? Number(row.reorderLevel) : 10,
              }
            });
          }
          successCount++;
        } catch (e: any) {
          errors.push({ row: i + 2, error: e.message });
        }
      }
      
      fs.unlinkSync(req.file!.path);
      res.json({ successCount, errors });
    });
  } catch (err) {
    if (req.file) fs.unlinkSync(req.file.path);
    next(err);
  }
}
