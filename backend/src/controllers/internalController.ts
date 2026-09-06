import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { generateOrderNumber } from '../utils/store';
import { StockMovementType } from '@prisma/client';

export async function processRecurringOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const now = new Date();

    const dueSubscriptions = await prisma.recurringOrder.findMany({
      where: {
        isActive: true,
        nextRunAt: { lte: now },
      },
      include: {
        store: { include: { settings: true } },
      },
    });

    const results = {
      processed: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const sub of dueSubscriptions) {
      try {
        await prisma.$transaction(async (tx) => {
          const itemsToCreate = [];
          let subtotal = 0;

          const requestedItems = sub.items as { productId: string; quantity: number }[];

          for (const reqItem of requestedItems) {
            const product = await tx.product.findUnique({
              where: { id: reqItem.productId },
              include: { variants: { include: { inventory: true } } },
            });

            // Skip if product doesn't exist, is inactive, or has no inventory record
            if (!product || !product.isActive || product.variants.length === 0) {
              continue;
            }

            const defaultVariant = product.variants[0];

            if (!defaultVariant.inventory) {
              continue;
            }

            // Available stock
            const available = defaultVariant.inventory.quantityInStock - defaultVariant.inventory.reservedQuantity;
            if (available <= 0) {
              continue; // Skip this item
            }

            const finalQuantity = Math.min(reqItem.quantity, available);
            const price = Number(product.price);
            const lineTotal = price * finalQuantity;

            itemsToCreate.push({
              variantId: defaultVariant.id,
              productName: product.name,
              variantName: defaultVariant.name,
              unitPrice: price,
              quantity: finalQuantity,
              lineTotal,
            });

            subtotal += lineTotal;

            // Deduct stock
            await tx.inventory.update({
              where: { id: defaultVariant.inventory.id },
              data: { quantityInStock: { decrement: finalQuantity } },
            });
          }

          if (itemsToCreate.length === 0) {
            // Nothing to order
            // Still push the nextRunAt so we don't get stuck in an infinite loop trying to process it today
            const nextRun = new Date();
            nextRun.setDate(nextRun.getDate() + sub.frequencyDays);
            
            await tx.recurringOrder.update({
              where: { id: sub.id },
              data: { nextRunAt: nextRun, lastRunAt: now },
            });
            results.skipped++;
            return;
          }

          const taxPercent = Number(sub.store.settings?.taxPercent || 0);
          const taxTotal = (subtotal * taxPercent) / 100;
          const grandTotal = subtotal + taxTotal;

          const orderNumber = generateOrderNumber();

          // Create the order
          const newOrder = await tx.order.create({
            data: {
              orderNumber,
              storeId: sub.storeId,
              userId: sub.userId,
              type: sub.orderType,
              addressId: sub.addressId,
              status: 'PENDING',
              paymentStatus: 'UNPAID',
              subtotal,
              taxTotal,
              grandTotal,
              items: {
                create: itemsToCreate,
              },
              customerNote: `Generated from recurring subscription: ${sub.label}`,
            },
          });

          // Log stock movements
          for (const item of itemsToCreate) {
            await tx.stockMovement.create({
              data: {
                variantId: item.variantId,
                type: StockMovementType.SALE,
                quantity: -item.quantity,
                reason: 'Recurring order processing',
                reference: newOrder.id,
              },
            });
          }

          // Update subscription
          const nextRun = new Date();
          nextRun.setDate(nextRun.getDate() + sub.frequencyDays);

          await tx.recurringOrder.update({
            where: { id: sub.id },
            data: {
              lastRunAt: now,
              nextRunAt: nextRun,
              lastOrderId: newOrder.id,
            },
          });

          results.processed++;
        });
      } catch (err: any) {
        results.errors.push(`Failed sub ${sub.id}: ${err.message}`);
      }
    }

    res.json({ success: true, ...results });
  } catch (err) {
    next(err);
  }
}
