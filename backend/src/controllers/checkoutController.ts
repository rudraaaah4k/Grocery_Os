import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { getStoreBySlugOrDefault, generateOrderNumber } from '../utils/store';
import { createError } from '../middleware/errorHandler';
import logger from '../config/logger';
import { sendEmail } from '../utils/mailer';
import { razorpay } from '../config/razorpay';
import { sendSms } from '../utils/sms';

/**
 * POST /api/orders/checkout
 * Atomic checkout: validate stock, apply coupon, create order + items, decrement stock, log movements.
 */
export async function checkout(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const {
      items,
      couponCode,
      customerNote,
      type = 'PICKUP',
      paymentMethod = 'COD',
      addressId,
      storeSlug,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw createError('Cart is empty', 400);
    }

    const store = await getStoreBySlugOrDefault(storeSlug);
    const storeId = store.id;

    // Fetch store settings for tax
    const storeSettings = await prisma.storeSettings.findUnique({
      where: { storeId },
    });
    const taxPercent = storeSettings ? Number(storeSettings.taxPercent) : 0;

    // Validate delivery option
    if (type === 'DELIVERY' && !store.isDeliveryEnabled) {
      throw createError('Delivery is not available for this store', 400);
    }

    const order = await prisma.$transaction(async (tx) => {
      // 1. Validate all products and check stock
      const lineItems: Array<{
        productId: string;
        productName: string;
        variantId: string;
        variantName: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      let subtotal = 0;

      for (const item of items) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, storeId, isActive: true },
          include: { variants: { include: { inventory: true } } },
        });

        if (!product) {
          throw createError(`Product not found: ${item.productId}`, 400);
        }

        if (product.variants.length === 0 || !product.variants[0].inventory) {
          throw createError(`Product not found or has no inventory: ${item.productId}`, 400);
        }

        const defaultVariant = product.variants[0];

        if (defaultVariant.inventory!.quantityInStock < item.quantity) {
          const available = defaultVariant.inventory!.quantityInStock;
          throw createError(
            `Insufficient stock for "${product.name}". Available: ${available}, requested: ${item.quantity}`,
            400
          );
        }

        const unitPrice = Number(product.price);
        const lineTotal = unitPrice * item.quantity;

        lineItems.push({
          productId: product.id,
          productName: product.name,
          variantId: defaultVariant.id,
          variantName: defaultVariant.name,
          unitPrice,
          quantity: item.quantity,
          lineTotal,
        });

        subtotal += lineTotal;
      }

      // 2. Validate and apply coupon
      let discountTotal = 0;
      let couponId: string | null = null;

      if (couponCode) {
        const now = new Date();
        const coupon = await tx.coupon.findFirst({
          where: {
            storeId,
            code: couponCode.toUpperCase(),
            isActive: true,
          },
        });

        if (!coupon) {
          throw createError('Invalid coupon code', 400);
        }

        // Check date validity
        if (coupon.startsAt && coupon.startsAt > now) {
          throw createError('This coupon is not yet active', 400);
        }
        if (coupon.expiresAt && coupon.expiresAt < now) {
          throw createError('This coupon has expired', 400);
        }

        // Check usage limits
        if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
          throw createError('This coupon has reached its usage limit', 400);
        }

        // Check per-user limit
        if (coupon.perUserLimit) {
          const userUsage = await tx.order.count({
            where: { userId, couponId: coupon.id },
          });
          if (userUsage >= coupon.perUserLimit) {
            throw createError('You have already used this coupon the maximum number of times', 400);
          }
        }

        // Check minimum order value
        if (coupon.minOrderValue && subtotal < Number(coupon.minOrderValue)) {
          throw createError(
            `Minimum order value of ₹${Number(coupon.minOrderValue)} required for this coupon`,
            400
          );
        }

        // Calculate discount
        if (coupon.type === 'PERCENTAGE') {
          discountTotal = subtotal * (Number(coupon.value) / 100);
          if (coupon.maxDiscount) {
            discountTotal = Math.min(discountTotal, Number(coupon.maxDiscount));
          }
        } else {
          discountTotal = Math.min(Number(coupon.value), subtotal);
        }

        discountTotal = Math.round(discountTotal * 100) / 100;
        couponId = coupon.id;

        // Increment usage count
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usageCount: { increment: 1 } },
        });
      }

      // 3. Calculate totals
      const taxableAmount = subtotal - discountTotal;
      const taxTotal = Math.round(taxableAmount * (taxPercent / 100) * 100) / 100;
      const grandTotal = Math.round((taxableAmount + taxTotal) * 100) / 100;

      // 4. Create order
      const orderNumber = generateOrderNumber();
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          storeId,
          userId,
          status: 'PENDING',
          type: type as 'PICKUP' | 'DELIVERY',
          paymentStatus: 'UNPAID',
          paymentMethod,
          subtotal,
          discountTotal,
          taxTotal,
          grandTotal,
          couponId,
          customerNote: customerNote || null,
          addressId: addressId || null,
          items: {
            create: lineItems.map((li) => ({
              variantId: li.variantId,
              variantName: li.variantName,
              productId: li.productId,
              productName: li.productName,
              unitPrice: li.unitPrice,
              quantity: li.quantity,
              lineTotal: li.lineTotal,
            })),
          },
        },
        include: {
          items: true,
          user: true,
        },
      });

      // 5. Decrement stock and log movements
      for (const li of lineItems) {
        await tx.inventory.update({
          where: { variantId: li.variantId },
          data: { quantityInStock: { decrement: li.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            variantId: li.variantId,
            type: 'SALE',
            quantity: li.quantity,
            reason: `Order ${orderNumber}`,
            reference: newOrder.id,
          },
        });
      }

      return newOrder;
    }, { maxWait: 10000, timeout: 30000 });

    logger.info('Order placed', { orderNumber: order.orderNumber, userId, total: Number(order.grandTotal) });

    let razorpayOrderId: string | undefined;

    if (paymentMethod === 'ONLINE' && razorpay) {
      try {
        const rzpOrder = await razorpay.orders.create({
          amount: Math.round(Number(order.grandTotal) * 100), // paise
          currency: store.currency || 'INR',
          receipt: order.orderNumber,
        });
        razorpayOrderId = rzpOrder.id;
      } catch (err: any) {
        logger.error('Failed to create Razorpay order', err);
        // order is saved as UNPAID, which is fine, but client needs to know
        throw createError('Payment gateway error. Order saved but payment failed.', 500);
      }
    }

    if (order.user?.email) {
      const itemsList = order.items.map(i => `<li>${i.quantity}x ${i.productName} - ₹${Number(i.lineTotal).toFixed(2)}</li>`).join('');
      const emailHtml = `
        <h1>Order Confirmation</h1>
        <p>Thank you for your order, <strong>${order.user.name}</strong>!</p>
        <p>Your order number is <strong>#${order.orderNumber}</strong>.</p>
        <h3>Order Items:</h3>
        <ul>${itemsList}</ul>
        <p><strong>Total: ₹${Number(order.grandTotal).toFixed(2)}</strong></p>
      `;
      sendEmail({
        to: order.user.email,
        subject: `Order Confirmation: #${order.orderNumber}`,
        html: emailHtml,
      }).catch(err => console.error('Failed to send confirmation email', err));
    }

    if (order.user?.phone || order.guestPhone) {
      const phone = order.user?.phone || order.guestPhone;
      if (phone) {
        sendSms({
          to: phone,
          body: `Hi ${order.user?.name || order.guestName}, your GroceryOS order #${order.orderNumber} is confirmed! Total: ₹${Number(order.grandTotal).toFixed(2)}.`,
        }).catch(err => console.error('Failed to send confirmation SMS', err));
      }
    }

    res.status(201).json({ order, razorpayOrderId });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/coupons/validate
 * Validate a coupon code without placing an order.
 */
export async function validateCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const { code, subtotal: rawSubtotal, storeSlug } = req.body;

    if (!code) {
      throw createError('Coupon code is required', 400);
    }

    const store = await getStoreBySlugOrDefault(storeSlug);
    const now = new Date();
    const subtotal = Number(rawSubtotal) || 0;

    const coupon = await prisma.coupon.findFirst({
      where: {
        storeId: store.id,
        code: code.toUpperCase(),
        isActive: true,
      },
    });

    if (!coupon) {
      throw createError('Invalid coupon code', 400);
    }

    if (coupon.startsAt && coupon.startsAt > now) {
      throw createError('This coupon is not yet active', 400);
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      throw createError('This coupon has expired', 400);
    }
    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      throw createError('This coupon has reached its usage limit', 400);
    }
    if (coupon.minOrderValue && subtotal < Number(coupon.minOrderValue)) {
      throw createError(
        `Minimum order value of ₹${Number(coupon.minOrderValue)} required`,
        400
      );
    }

    // Per-user limit check
    if (coupon.perUserLimit && req.user) {
      const userUsage = await prisma.order.count({
        where: { userId: req.user.userId, couponId: coupon.id },
      });
      if (userUsage >= coupon.perUserLimit) {
        throw createError('You have already used this coupon the maximum number of times', 400);
      }
    }

    // Calculate discount preview
    let discount = 0;
    if (coupon.type === 'PERCENTAGE') {
      discount = subtotal * (Number(coupon.value) / 100);
      if (coupon.maxDiscount) {
        discount = Math.min(discount, Number(coupon.maxDiscount));
      }
    } else {
      discount = Math.min(Number(coupon.value), subtotal);
    }

    res.json({
      valid: true,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: Number(coupon.value),
        description: coupon.description,
      },
      discount: Math.round(discount * 100) / 100,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/orders/mine — customer's order history
 */
export async function getMyOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const { page = '1', limit = '10', status } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));

    const where: Record<string, unknown> = { userId };
    if (status) {
      where.status = status as string;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: where as any,
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: { select: { id: true, slug: true, imageUrl: true } },
                },
              },
            },
          },
          store: { select: { id: true, name: true, slug: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: 'desc' },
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
 * GET /api/orders/mine/:id — single order detail (verify ownership)
 */
export async function getMyOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;

    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: { select: { id: true, slug: true, imageUrl: true } },
              },
            },
          },
        },
        store: { select: { id: true, name: true, slug: true } },
        coupon: { select: { code: true, type: true, value: true } },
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
 * POST /api/orders/mine/:id/cancel — customer self-cancel for PENDING/CONFIRMED orders
 */
export async function cancelMyOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;

    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId },
      include: { items: true },
    });

    if (!order) {
      throw createError('Order not found', 404);
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw createError('Only PENDING or CONFIRMED orders can be cancelled', 400);
    }

    await prisma.$transaction(async (tx) => {
      // Release stock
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
            reason: `Order ${order.orderNumber} cancelled by customer`,
            reference: order.id,
          },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });
    });

    logger.info('Order cancelled by customer', { orderNumber: order.orderNumber, userId });

    res.json({ message: 'Order cancelled successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/orders/reorder/:orderId
 * Validate a previous order's items against current stock and return valid cart items.
 */
export async function reorder(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const { orderId } = req.params;

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                inventory: true,
                product: { include: { category: true } },
              },
            },
          },
        },
      },
    });

    if (!order) {
      throw createError('Order not found', 404);
    }

    const validItems = [];
    const skippedItems = [];

    for (const item of order.items) {
      const variant = item.variant;
      const product = variant.product;

      if (!product || !product.isActive || !variant.isActive) {
        skippedItems.push(`${item.productName}: Product is no longer available.`);
        continue;
      }

      if (!variant.inventory || variant.inventory.quantityInStock <= 0) {
        skippedItems.push(`${product.name}: Out of stock.`);
        continue;
      }

      const availableQuantity = variant.inventory.quantityInStock;
      const requestedQuantity = item.quantity;

      if (availableQuantity < requestedQuantity) {
        skippedItems.push(`${product.name}: Only ${availableQuantity} available in stock. Adjusted quantity.`);
        validItems.push({
          product,
          variant,
          quantity: availableQuantity,
        });
      } else {
        validItems.push({
          product,
          variant,
          quantity: requestedQuantity,
        });
      }
    }

    res.json({
      validItems,
      skippedItems,
    });
  } catch (err) {
    next(err);
  }
}
