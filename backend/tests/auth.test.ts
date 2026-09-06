import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { createTestStore, createTestUser } from './fixtures';
import prisma from '../src/config/prisma';

describe('Auth API', () => {
  let storeId: string;

  beforeEach(async () => {
    const store = await createTestStore({ slug: `auth-store-${Date.now()}-${Math.random()}` });
    storeId = store.id;
  });

  it('should sign up a new customer', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Test Customer',
        email: 'new-customer@example.com',
        password: 'password123',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toContain('verify your account');
  });

  it('should login an existing user', async () => {
    const user = await createTestUser(storeId, 'CUSTOMER', { email: 'login-test@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login-test@example.com',
        password: 'password123',
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body.user.id).toBe(user.id);
  });
});
