import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { createTestStore, createTestUser, createTestProduct } from './fixtures';
import { signAccessToken } from './fixtures';

describe('Admin API (Multi-tenant isolation)', () => {
  let storeA: any;
  let storeB: any;
  let adminAToken: string;
  let adminBToken: string;
  let productA: any;

  beforeEach(async () => {
    storeA = await createTestStore({ slug: `store-a-${Date.now()}-${Math.random()}` });
    storeB = await createTestStore({ slug: `store-b-${Date.now()}-${Math.random()}` });

    const adminA = await createTestUser(storeA.id, 'ADMIN', { email: 'admin-a@test.com' });
    const adminB = await createTestUser(storeB.id, 'ADMIN', { email: 'admin-b@test.com' });

    adminAToken = await signAccessToken(adminA);
    adminBToken = await signAccessToken(adminB);

    productA = await createTestProduct(storeA.id);
  });

  it('Admin A can fetch their own product', async () => {
    const res = await request(app)
      .get(`/api/admin/products/${productA.id}`)
      .set('Authorization', `Bearer ${adminAToken}`);
      
    expect(res.status).toBe(200);
    expect(res.body.product.id).toBe(productA.id);
  });

  it('Admin B CANNOT fetch Admin A\'s product', async () => {
    const res = await request(app)
      .get(`/api/admin/products/${productA.id}`)
      .set('Authorization', `Bearer ${adminBToken}`);
      
    // Because of storeId scoping, it should return 404 Not Found
    expect(res.status).toBe(404);
  });

  it('Admin B CANNOT update Admin A\'s product', async () => {
    const res = await request(app)
      .put(`/api/admin/products/${productA.id}`)
      .set('Authorization', `Bearer ${adminBToken}`)
      .send({ name: 'Hacked by B' });
      
    expect(res.status).toBe(404);
  });

  it('Admin B CANNOT delete Admin A\'s product', async () => {
    const res = await request(app)
      .delete(`/api/admin/products/${productA.id}`)
      .set('Authorization', `Bearer ${adminBToken}`);
      
    expect(res.status).toBe(404);
  });
});
