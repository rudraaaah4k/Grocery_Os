import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { createTestStore, createTestUser, createTestProduct } from './fixtures';
import prisma from '../src/config/prisma';
import { signAccessToken } from './fixtures';

describe('Checkout API', () => {
  let store: any;
  let customerToken: string;
  let product: any;

  beforeEach(async () => {
    store = await createTestStore({ slug: `checkout-store-${Date.now()}-${Math.random()}` });
    const user = await createTestUser(store.id, 'CUSTOMER');
    customerToken = await signAccessToken(user);
    product = await createTestProduct(store.id);
  });

  it('should successfully place an order', async () => {
    const res = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        storeSlug: store.slug,
        items: [{ productId: product.id, quantity: 2 }],
        orderType: 'PICKUP',
        paymentMethod: 'COD',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('order');
    expect(res.body.order.status).toBe('PENDING');
    
    const updatedInventory = await prisma.inventory.findUnique({
      where: { productId: product.id }
    });
    expect(updatedInventory?.quantityInStock).toBe(98); // 100 - 2
  }, 10000);

  it('should reject order if stock is insufficient', async () => {
    const res = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        storeSlug: store.slug,
        items: [{ productId: product.id, quantity: 200 }], // only 98 left
        orderType: 'PICKUP',
        paymentMethod: 'COD',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Insufficient stock');
  });
});
