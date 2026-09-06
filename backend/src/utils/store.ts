import prisma from '../config/prisma';

/**
 * Resolves the storeId for an admin/staff user.
 * If the user has an explicit storeId, use it.
 * Otherwise, fall back to "the first store" (single-tenant compat).
 */
export async function getStoreIdForUser(user: { storeId?: string | null }): Promise<string> {
  if (user.storeId) return user.storeId;

  // Legacy fallback: grab the first store
  const store = await prisma.store.findFirst({ orderBy: { createdAt: 'asc' } });
  if (!store) throw new Error('No store exists. Run the seed script first.');
  return store.id;
}

/**
 * Resolves a store by slug or returns the first (default) store.
 * Used by public/checkout routes — optional `?store=<slug>` query param.
 */
export async function getStoreBySlugOrDefault(slug?: string) {
  if (slug) {
    const store = await prisma.store.findUnique({ where: { slug } });
    if (store) return store;
  }

  // Default to first store for single-tenant deployments
  const store = await prisma.store.findFirst({
    orderBy: { createdAt: 'asc' },
    include: { settings: true, timings: true },
  });
  if (!store) throw new Error('No store exists. Run the seed script first.');
  return store;
}

/**
 * Generate an order number: GRO-YYYYMMDD-XXXX (random 4-digit suffix)
 */
export function generateOrderNumber(): string {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GRO-${y}${m}${d}-${rand}`;
}
