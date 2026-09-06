import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import * as readline from 'readline';

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function askQuestion(query: string): Promise<string> {
  return new Promise((resolve) => rl.question(query, resolve));
}

async function main() {
  console.log('--- GroceryOS Store Provisioning ---');
  console.log('This script will create a new store tenant and its initial admin user.\n');

  try {
    const storeName = await askQuestion('Store Name (e.g. Fresh Mart): ');
    const storeSlug = await askQuestion('Store Slug (e.g. fresh-mart): ');
    
    // Check if store already exists
    const existingStore = await prisma.store.findUnique({ where: { slug: storeSlug } });
    if (existingStore) {
      console.error(`\nError: A store with slug "${storeSlug}" already exists.`);
      process.exit(1);
    }

    const adminName = await askQuestion('Admin Name: ');
    const adminEmail = await askQuestion('Admin Email: ');
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (existingUser) {
      console.error(`\nError: A user with email "${adminEmail}" already exists.`);
      process.exit(1);
    }

    const adminPassword = await askQuestion('Admin Password: ');

    console.log('\nProvisioning store...');

    const store = await prisma.store.create({
      data: {
        name: storeName,
        slug: storeSlug,
        country: 'US',
        currency: 'USD',
        timezone: 'UTC',
        isPickupEnabled: true,
        isDeliveryEnabled: false,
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
        timings: {
          create: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
            dayOfWeek: day,
            openTime: '08:00',
            closeTime: '20:00',
            isClosed: false,
          })),
        },
      },
    });

    console.log(`Store "${store.name}" created with ID: ${store.id}`);

    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const admin = await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'ADMIN',
        storeId: store.id,
      },
    });

    console.log(`Admin user "${admin.name}" created for store "${store.name}".`);
    console.log('\nProvisioning complete! You can now log in to the admin panel with these credentials.');
    
  } catch (error) {
    console.error('\nProvisioning failed:', error);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main();
