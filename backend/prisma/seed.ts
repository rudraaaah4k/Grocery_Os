import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding GroceryOS database...\n');

  // ──── 1. Create demo store ────
  const store = await prisma.store.upsert({
    where: { slug: 'fresh-mart' },
    update: {},
    create: {
      name: 'Fresh Mart',
      slug: 'fresh-mart',
      description: 'Your neighborhood grocery store with the freshest produce, pantry staples, and daily essentials — delivered to your door or ready for pickup.',
      email: 'hello@freshmart.in',
      phone: '+91-9876543210',
      addressLine1: '42 Market Street',
      addressLine2: 'Koramangala 4th Block',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560034',
      country: 'IN',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      isPickupEnabled: true,
      isDeliveryEnabled: true,
    },
  });
  console.log(`✅ Store: ${store.name} (${store.slug})`);

  // Store settings
  await prisma.storeSettings.upsert({
    where: { storeId: store.id },
    update: {},
    create: {
      storeId: store.id,
      taxPercent: 5.0,
      lowStockThreshold: 10,
      expiryAlertDays: 7,
      allowGuestCheckout: false,
      metaTitle: 'Fresh Mart — Fresh Groceries Delivered',
      metaDescription: 'Shop the freshest groceries online. Fast pickup and delivery from your local Fresh Mart store.',
      socialLinks: {
        instagram: 'https://instagram.com/freshmart',
        twitter: 'https://twitter.com/freshmart',
        facebook: 'https://facebook.com/freshmart',
      },
    },
  });

  // Store timings (Mon-Sun)
  const timings = [
    { dayOfWeek: 0, openTime: '09:00', closeTime: '21:00', isClosed: false },
    { dayOfWeek: 1, openTime: '07:00', closeTime: '22:00', isClosed: false },
    { dayOfWeek: 2, openTime: '07:00', closeTime: '22:00', isClosed: false },
    { dayOfWeek: 3, openTime: '07:00', closeTime: '22:00', isClosed: false },
    { dayOfWeek: 4, openTime: '07:00', closeTime: '22:00', isClosed: false },
    { dayOfWeek: 5, openTime: '07:00', closeTime: '23:00', isClosed: false },
    { dayOfWeek: 6, openTime: '08:00', closeTime: '23:00', isClosed: false },
  ];

  for (const t of timings) {
    await prisma.storeTiming.upsert({
      where: { storeId_dayOfWeek: { storeId: store.id, dayOfWeek: t.dayOfWeek } },
      update: t,
      create: { storeId: store.id, ...t },
    });
  }
  console.log('✅ Store timings set');

  // ──── 2. Create demo users ────
  const adminHash = await bcrypt.hash('admin123', 12);
  const customerHash = await bcrypt.hash('customer123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@freshmart.in' },
    update: {},
    create: {
      name: 'Rajesh Kumar',
      email: 'admin@freshmart.in',
      passwordHash: adminHash,
      phone: '+91-9876543210',
      role: 'ADMIN',
      storeId: store.id,
    },
  });
  console.log(`✅ Admin: ${admin.email} / admin123`);

  const customer = await prisma.user.upsert({
    where: { email: 'priya@example.com' },
    update: {},
    create: {
      name: 'Priya Sharma',
      email: 'priya@example.com',
      passwordHash: customerHash,
      phone: '+91-9123456789',
      role: 'CUSTOMER',
    },
  });
  console.log(`✅ Customer: ${customer.email} / customer123`);

  // ──── 3. Create categories ────
  const categoryData = [
    { name: 'Fruits & Vegetables', slug: 'fruits-vegetables', description: 'Farm-fresh fruits and seasonal vegetables', isFeatured: true, sortOrder: 1 },
    { name: 'Dairy & Eggs', slug: 'dairy-eggs', description: 'Fresh milk, cheese, yogurt, and farm eggs', isFeatured: true, sortOrder: 2 },
    { name: 'Bakery & Bread', slug: 'bakery-bread', description: 'Freshly baked breads, cakes, and pastries', isFeatured: true, sortOrder: 3 },
    { name: 'Pantry Staples', slug: 'pantry-staples', description: 'Rice, dal, spices, oils, and cooking essentials', isFeatured: true, sortOrder: 4 },
    { name: 'Snacks & Beverages', slug: 'snacks-beverages', description: 'Chips, cookies, juices, and soft drinks', isFeatured: false, sortOrder: 5 },
    { name: 'Meat & Seafood', slug: 'meat-seafood', description: 'Fresh cuts, poultry, and ocean-fresh seafood', isFeatured: true, sortOrder: 6 },
  ];

  const categories: Record<string, string> = {};
  for (const c of categoryData) {
    const cat = await prisma.category.upsert({
      where: { storeId_slug: { storeId: store.id, slug: c.slug } },
      update: c,
      create: { storeId: store.id, ...c },
    });
    categories[c.slug] = cat.id;
  }
  console.log(`✅ ${categoryData.length} categories created`);

  // ──── 4. Create products ────
  const productData = [
    { name: 'Organic Bananas', slug: 'organic-bananas', description: 'Sweet, ripe organic bananas — perfect for smoothies or snacking.', unit: 'dozen', price: 60, compareAtPrice: 80, costPrice: 40, categorySlug: 'fruits-vegetables', isFeatured: true, tags: ['organic', 'fruit', 'healthy'], stock: 150 },
    { name: 'Fresh Tomatoes', slug: 'fresh-tomatoes', description: 'Vine-ripened tomatoes, great for curries and salads.', unit: 'kg', price: 40, costPrice: 25, categorySlug: 'fruits-vegetables', isFeatured: false, tags: ['vegetable', 'fresh'], stock: 200 },
    { name: 'Baby Spinach', slug: 'baby-spinach', description: 'Tender baby spinach leaves, triple-washed and ready to eat.', unit: 'pack', price: 45, costPrice: 30, categorySlug: 'fruits-vegetables', isFeatured: true, tags: ['organic', 'greens'], stock: 80 },
    { name: 'Amul Taza Milk', slug: 'amul-taza-milk', description: 'Fresh toned milk, 500ml packet. Pasteurized and homogenized.', unit: 'pack', price: 27, costPrice: 22, categorySlug: 'dairy-eggs', isFeatured: true, tags: ['dairy', 'milk'], stock: 300 },
    { name: 'Farm Fresh Eggs', slug: 'farm-fresh-eggs', description: 'Free-range eggs from happy hens. Pack of 12.', unit: 'dozen', price: 90, compareAtPrice: 110, costPrice: 65, categorySlug: 'dairy-eggs', isFeatured: true, tags: ['eggs', 'protein'], stock: 120 },
    { name: 'Greek Yogurt', slug: 'greek-yogurt', description: 'Thick, creamy Greek yogurt. High in protein, low in sugar.', unit: 'cup', price: 55, costPrice: 35, categorySlug: 'dairy-eggs', isFeatured: false, tags: ['dairy', 'yogurt', 'healthy'], stock: 90 },
    { name: 'Multigrain Bread', slug: 'multigrain-bread', description: 'Hearty multigrain bread, made with 7 grains. Sliced, 400g loaf.', unit: 'loaf', price: 55, compareAtPrice: 65, costPrice: 35, categorySlug: 'bakery-bread', isFeatured: true, tags: ['bread', 'whole-grain'], stock: 60 },
    { name: 'Chocolate Croissant', slug: 'chocolate-croissant', description: 'Flaky, buttery croissant filled with rich chocolate. Freshly baked.', unit: 'pc', price: 45, costPrice: 25, categorySlug: 'bakery-bread', isFeatured: false, tags: ['bakery', 'pastry', 'chocolate'], stock: 40 },
    { name: 'Basmati Rice 5kg', slug: 'basmati-rice-5kg', description: 'Premium aged Basmati rice. Long grain, aromatic. 5kg pack.', unit: 'bag', price: 450, compareAtPrice: 520, costPrice: 350, categorySlug: 'pantry-staples', isFeatured: true, tags: ['rice', 'staple', 'grain'], stock: 100 },
    { name: 'Toor Dal 1kg', slug: 'toor-dal-1kg', description: 'Polished toor dal, essential for everyday Indian cooking.', unit: 'kg', price: 160, costPrice: 130, categorySlug: 'pantry-staples', isFeatured: false, tags: ['dal', 'lentil', 'staple'], stock: 150 },
    { name: 'Cold Pressed Coconut Oil', slug: 'cold-pressed-coconut-oil', description: 'Pure, unrefined cold-pressed coconut oil. 500ml glass bottle.', unit: 'bottle', price: 280, costPrice: 200, categorySlug: 'pantry-staples', isFeatured: true, tags: ['oil', 'cooking', 'organic'], stock: 70 },
    { name: 'Masala Chai Mix', slug: 'masala-chai-mix', description: 'Aromatic blend of Assam tea with cardamom, ginger, and cinnamon. 250g.', unit: 'pack', price: 180, costPrice: 120, categorySlug: 'snacks-beverages', isFeatured: false, tags: ['tea', 'chai', 'beverage'], stock: 90 },
    { name: 'Mango Lassi', slug: 'mango-lassi', description: 'Refreshing mango lassi made with real Alphonso mangoes. 250ml.', unit: 'bottle', price: 45, costPrice: 25, categorySlug: 'snacks-beverages', isFeatured: true, tags: ['drink', 'mango', 'lassi'], stock: 60 },
    { name: 'Chicken Breast', slug: 'chicken-breast', description: 'Boneless, skinless chicken breast. Fresh, never frozen. 500g.', unit: 'pack', price: 220, costPrice: 170, categorySlug: 'meat-seafood', isFeatured: true, tags: ['meat', 'chicken', 'protein'], stock: 50 },
    { name: 'Atlantic Salmon Fillet', slug: 'atlantic-salmon-fillet', description: 'Premium Norwegian salmon fillet. Rich in Omega-3. 250g.', unit: 'pack', price: 650, compareAtPrice: 750, costPrice: 500, categorySlug: 'meat-seafood', isFeatured: true, tags: ['fish', 'seafood', 'omega-3'], stock: 25 },
  ];

  for (const p of productData) {
    const { categorySlug, stock, ...productFields } = p;
    const product = await prisma.product.upsert({
      where: { storeId_slug: { storeId: store.id, slug: p.slug } },
      update: {},
      create: {
        storeId: store.id,
        categoryId: categories[categorySlug],
        ...productFields,
      },
    });

    // Create default variant if it doesn't exist
    let variant = await prisma.productVariant.findFirst({
      where: { productId: product.id }
    });
    if (!variant) {
      variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          name: 'Default',
          sku: `${p.slug}-default`,
          price: productFields.price,
          compareAtPrice: productFields.compareAtPrice,
          costPrice: productFields.costPrice,
        },
      });
    }

    // Create inventory record
    await prisma.inventory.upsert({
      where: { variantId: variant.id },
      update: { quantityInStock: stock },
      create: {
        variantId: variant.id,
        quantityInStock: stock,
        reorderLevel: 10,
      },
    });
  }
  console.log(`✅ ${productData.length} products with inventory created`);

  // ──── 5. Create testimonials ────
  const testimonialData = [
    { customerName: 'Ananya Desai', customerRole: 'Regular Customer', rating: 5, message: 'Fresh Mart has completely changed my grocery shopping experience. The produce is always fresh, and the delivery is incredibly fast. I love the organic selection!' },
    { customerName: 'Vikram Patel', customerRole: 'Home Chef', rating: 5, message: 'As a home chef, quality ingredients matter to me. Fresh Mart consistently delivers premium quality meat and seafood. Their salmon is the best in the city!' },
    { customerName: 'Meera Joshi', customerRole: 'Busy Mom', rating: 4, message: 'With two kids, I barely have time for grocery runs. Fresh Mart\'s pickup service is a lifesaver — I order online and grab everything in 5 minutes!' },
    { customerName: 'Arjun Reddy', customerRole: 'Fitness Enthusiast', rating: 5, message: 'Love the range of healthy options — from Greek yogurt to fresh chicken breast. Everything is clearly labeled and always in stock. My go-to store!' },
  ];

  for (const t of testimonialData) {
    await prisma.testimonial.create({
      data: { storeId: store.id, ...t },
    });
  }
  console.log(`✅ ${testimonialData.length} testimonials created`);

  // ──── 6. Create announcement ────
  await prisma.announcement.create({
    data: {
      storeId: store.id,
      title: '🎉 Grand Opening Sale!',
      message: 'Get 20% off on your first order with code WELCOME20. Valid for new customers only. Shop now!',
      audience: 'ALL',
      isActive: true,
    },
  });
  console.log('✅ Announcement created');

  // ──── 7. Create coupon ────
  await prisma.coupon.upsert({
    where: { storeId_code: { storeId: store.id, code: 'WELCOME20' } },
    update: {},
    create: {
      storeId: store.id,
      code: 'WELCOME20',
      description: '20% off your first order',
      type: 'PERCENTAGE',
      value: 20,
      minOrderValue: 200,
      maxDiscount: 150,
      usageLimit: 1000,
      perUserLimit: 1,
      isActive: true,
    },
  });
  console.log('✅ Coupon WELCOME20 created');

  console.log('\n🎉 Seed complete! Your Fresh Mart store is ready.\n');
  console.log('Demo logins:');
  console.log('  Admin:    admin@freshmart.in / admin123');
  console.log('  Customer: priya@example.com / customer123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
