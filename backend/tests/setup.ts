import { beforeAll, beforeEach, afterAll } from 'vitest';
import prisma from '../src/config/prisma';

// Create a safe environment setup
beforeAll(async () => {
  // Ensure we are not accidentally wiping production
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Tests must be run with NODE_ENV=test');
  }
});

beforeEach(async () => {
  // Truncate all tables before each test for isolation
  const tablenames = await prisma.$queryRaw<
    Array<{ tablename: string }>
  >`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename != '_prisma_migrations';`;

  const tables = tablenames
    .map(({ tablename }) => `"public"."${tablename}"`)
    .join(', ');

  try {
    if (tables !== '') {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE;`);
    }
  } catch (error) {
    console.error({ error });
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});
