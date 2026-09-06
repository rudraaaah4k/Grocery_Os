import prisma from '../src/config/prisma';
import bcrypt from 'bcryptjs';

export async function createTestStore(overrides = {}) {
  return prisma.store.create({
    data: {
      name: 'Test Store',
      slug: `test-store-${Date.now()}`,
      country: 'US',
      currency: 'USD',
      timezone: 'UTC',
      isPickupEnabled: true,
      isDeliveryEnabled: true,
      settings: {
        create: {
          taxPercent: 5.0,
          lowStockThreshold: 10,
          expiryAlertDays: 7,
          allowGuestCheckout: true,
          maintenanceMode: false,
          theme: 'default',
        },
      },
      ...overrides,
    },
  });
}

export async function createTestUser(storeId: string, role: 'ADMIN' | 'STAFF' | 'CUSTOMER' = 'CUSTOMER', overrides = {}) {
  const passwordHash = await bcrypt.hash('password123', 10);
  return prisma.user.create({
    data: {
      name: `${role} User`,
      email: `${role.toLowerCase()}-${Date.now()}-${Math.random()}@example.com`,
      passwordHash,
      role,
      storeId,
      emailVerified: new Date(),
      ...overrides,
    },
  });
}

export async function createTestProduct(storeId: string, overrides = {}) {
  const category = await prisma.category.create({
    data: {
      name: 'Test Category',
      slug: `test-cat-${Date.now()}`,
      storeId,
    },
  });

  return prisma.product.create({
    data: {
      name: 'Test Product',
      slug: `test-prod-${Date.now()}`,
      categoryId: category.id,
      storeId,
      price: 10.99,
      unit: 'kg',
      isActive: true,
      inventory: {
        create: {
          quantityInStock: 100,
          reservedQuantity: 0,
          reorderLevel: 10,
        },
      },
      ...overrides,
    },
    include: {
      inventory: true,
    }
  });
}

import { generateAccessToken } from '../src/utils/jwt';
export async function signAccessToken(user: any) {
  const sessionToken = `test-session-${Date.now()}-${Math.random()}`;
  await prisma.session.create({
    data: {
      sessionToken,
      userId: user.id,
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24), // 1 day
    }
  });
  return generateAccessToken({
    userId: user.id,
    role: user.role,
    permissions: user.permissions || [],
    storeId: user.storeId,
    sessionId: sessionToken
  });
}
