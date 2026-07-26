require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { ALGERIAN_WILAYAS } = require('../src/constants/algerianWilayas');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const DEFAULT_AR_MODEL_URL = '/images/AqnrpagIw5Nzg13H1O4l8_model.glb';
  const DEFAULT_REALTIME_URL = 'https://mywebar.com/pi/879765';
  const DEFAULT_GLASSES_MODEL_URL = '/images/glasses3d.glb';

  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const managerPassword = await bcrypt.hash('Manager123!', 10);
  const userPassword = await bcrypt.hash('User123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@evestore.com' },
    update: {
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'admin@evestore.com',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
    },
  });
  console.log('Created admin user:', admin.email);

  const catalogueManager = await prisma.user.upsert({
    where: { email: 'catalogue@evestore.com' },
    update: {
      passwordHash: managerPassword,
      firstName: 'Sarah',
      lastName: 'Benali',
      role: 'catalogue_manager',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'catalogue@evestore.com',
      passwordHash: managerPassword,
      firstName: 'Sarah',
      lastName: 'Benali',
      role: 'catalogue_manager',
      isEmailVerified: true,
      isActive: true,
    },
  });
  console.log('Created catalogue manager:', catalogueManager.email);

  const ar3dDeveloper = await prisma.user.upsert({
    where: { email: 'ar3d@evestore.com' },
    update: {
      passwordHash: managerPassword,
      firstName: 'Yasmine',
      lastName: 'Belaid',
      role: 'ar_3d_developer',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'ar3d@evestore.com',
      passwordHash: managerPassword,
      firstName: 'Yasmine',
      lastName: 'Belaid',
      role: 'ar_3d_developer',
      isEmailVerified: true,
      isActive: true,
    },
  });
  console.log('Created AR / 3D developer:', ar3dDeveloper.email);

  const financeManager = await prisma.user.upsert({
    where: { email: 'finance@evestore.com' },
    update: {
      passwordHash: managerPassword,
      firstName: 'Ahmed',
      lastName: 'Kermiche',
      role: 'finance_manager',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'finance@evestore.com',
      passwordHash: managerPassword,
      firstName: 'Ahmed',
      lastName: 'Kermiche',
      role: 'finance_manager',
      isEmailVerified: true,
      isActive: true,
    },
  });
  console.log('Created finance manager:', financeManager.email);

  const marketingManager = await prisma.user.upsert({
    where: { email: 'marketing@evestore.com' },
    update: {
      passwordHash: managerPassword,
      firstName: 'Fatima',
      lastName: 'Zahra',
      role: 'marketing_manager',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'marketing@evestore.com',
      passwordHash: managerPassword,
      firstName: 'Fatima',
      lastName: 'Zahra',
      role: 'marketing_manager',
      isEmailVerified: true,
      isActive: true,
    },
  });
  console.log('Created marketing manager:', marketingManager.email);

  const deliveryManager = await prisma.user.upsert({
    where: { email: 'delivery@evestore.com' },
    update: {
      passwordHash: managerPassword,
      firstName: 'Karim',
      lastName: 'Bensalah',
      role: 'delivery_manager',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'delivery@evestore.com',
      passwordHash: managerPassword,
      firstName: 'Karim',
      lastName: 'Bensalah',
      role: 'delivery_manager',
      isEmailVerified: true,
      isActive: true,
    },
  });
  console.log('Created delivery manager:', deliveryManager.email);

  const customer = await prisma.user.upsert({
    where: { email: 'customer@evestore.com' },
    update: {
      passwordHash: userPassword,
      firstName: 'Lina',
      lastName: 'Boukerker',
      phone: '+213 555 14 89 20',
      role: 'customer',
      isEmailVerified: true,
      isActive: true,
    },
    create: {
      email: 'customer@evestore.com',
      passwordHash: userPassword,
      firstName: 'Lina',
      lastName: 'Boukerker',
      phone: '+213 555 14 89 20',
      role: 'customer',
      isEmailVerified: true,
    },
  });
  console.log('Created customer user:', customer.email);

  await prisma.settings.upsert({
    where: { id: 'default' },
    update: {
      chatbotEnabled: true,
      estimatedDeliveryDays: 3,
      freeShippingThreshold: 20000,
      standardShippingFee: 900,
      expressShippingFee: 1500,
      collectionPointFee: 400,
    },
    create: {
      id: 'default',
      chatbotEnabled: true,
      estimatedDeliveryDays: 3,
      freeShippingThreshold: 20000,
      standardShippingFee: 900,
      expressShippingFee: 1500,
      collectionPointFee: 400,
    },
  });

  await prisma.deliveryZone.createMany({
    data: ALGERIAN_WILAYAS.map((wilaya) => ({
      wilaya,
      fee: 900,
      freeShippingThreshold: null,
      isActive: true,
    })),
    skipDuplicates: true,
  });

  await Promise.all(
    [
      { key: 'chatbot', enabled: true },
      { key: 'ar', enabled: true },
    ].map((flag) =>
      prisma.featureFlag.upsert({
        where: { key: flag.key },
        update: { enabled: flag.enabled },
        create: flag,
      })
    )
  );
  console.log('Created feature flags');

  const dressesCat = await prisma.category.upsert({
    where: { slug: 'dresses' },
    update: {},
    create: {
      name: { en: 'Dresses', ar: 'فساتين', fr: 'Robes' },
      slug: 'dresses',
      image: '/images/dress.jpg',
    },
  });

  const topsCat = await prisma.category.upsert({
    where: { slug: 'tops' },
    update: {},
    create: {
      name: { en: 'Tops', ar: 'قمصان', fr: 'Hauts' },
      slug: 'tops',
      image: '/images/topscat.jpg',
    },
  });

  const accessoriesCat = await prisma.category.upsert({
    where: { slug: 'accessories' },
    update: {},
    create: {
      name: { en: 'Accessories', ar: 'اكسسوارات', fr: 'Accessoires' },
      slug: 'accessories',
      image: '/images/bagcat.jpg',
    },
  });

  console.log('Created categories');

  const newArrivals = await prisma.collection.upsert({
    where: { slug: 'new-arrivals' },
    update: {},
    create: {
      name: { en: 'New Arrivals', ar: 'وصل حديثاً', fr: 'Nouveautés' },
      slug: 'new-arrivals',
      description: { en: 'Latest fashion pieces', ar: 'أحدث القطع', fr: 'Dernières pièces de mode' },
      isActive: true,
    },
  });

  console.log('Created collections');

  await prisma.product.upsert({
    where: { slug: 'elegant-evening-dress' },
    update: {
      category: {
        connect: { id: dressesCat.id },
      },
      compareAtPrice: 15000,
      images: ['/images/dress.jpg', '/images/spring.jpg'],
      colors: ['Black', 'Burgundy', 'Navy'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      stock: 25,
      arLevel: 'basic',
      has3DModel: true,
      modelUrl: DEFAULT_AR_MODEL_URL,
      aiTryOnEnabled: true,
      aiTryOnProvider: 'Gemini',
      aiTryOnEndpoint: '/api/ai-try-on',
      realtimeMode: 'none',
      realtimeProvider: null,
      realtimeEmbedUrl: null,
      realtimeLaunchUrl: null,
      realtimeAssetId: null,
      features: { aiTryOn: true, seeInSpace: false, virtualTryOn: false },
      sku: 'DRS-ELEG-001',
      isActive: true,
      isFeatured: true,
      tags: ['dress', 'evening', 'elegant', 'formal'],
      collections: {
        set: [{ id: newArrivals.id }],
      },
    },
    create: {
      name: { en: 'Elegant Evening Dress', ar: 'فستان سهرة أنيق', fr: 'Robe de soirée élégante' },
      slug: 'elegant-evening-dress',
      description: {
        en: 'Beautiful elegant evening dress perfect for special occasions',
        ar: 'فستان سهرة جميل مثالي للمناسبات الخاصة',
        fr: 'Belle robe de soirée parfaite pour les occasions spéciales',
      },
      price: 12500,
      compareAtPrice: 15000,
      images: ['/images/dress.jpg', '/images/spring.jpg'],
      category: {
        connect: { id: dressesCat.id },
      },
      colors: ['Black', 'Burgundy', 'Navy'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      stock: 25,
      arLevel: 'basic',
      has3DModel: true,
      modelUrl: DEFAULT_AR_MODEL_URL,
      aiTryOnEnabled: true,
      aiTryOnProvider: 'Gemini',
      aiTryOnEndpoint: '/api/ai-try-on',
      realtimeMode: 'none',
      features: { aiTryOn: true, seeInSpace: false, virtualTryOn: false },
      sku: 'DRS-ELEG-001',
      isActive: true,
      isFeatured: true,
      tags: ['dress', 'evening', 'elegant', 'formal'],
      collections: {
        connect: { id: newArrivals.id },
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: 'coquette-cardigan' },
    update: {
      category: {
        connect: { id: topsCat.id },
      },
      images: ['/images/cardigan.jpg', '/images/jeans.jpg'],
      colors: ['Cream', 'Pink', 'White'],
      sizes: ['S', 'M', 'L', 'XL'],
      stock: 40,
      arLevel: 'none',
      has3DModel: false,
      modelUrl: null,
      aiTryOnEnabled: false,
      aiTryOnProvider: null,
      aiTryOnEndpoint: null,
      realtimeMode: 'none',
      realtimeProvider: null,
      realtimeEmbedUrl: null,
      realtimeLaunchUrl: null,
      realtimeAssetId: null,
      features: null,
      sku: 'CRD-COQ-001',
      isActive: true,
      isFeatured: true,
      tags: ['cardigan', 'cozy', 'casual'],
    },
    create: {
      name: { en: 'Coquette Cardigan', ar: 'كارديجان كوكيت', fr: 'Cardigan Coquette' },
      slug: 'coquette-cardigan',
      description: {
        en: 'Cozy and stylish cardigan for everyday wear',
        ar: 'كارديجان مريح وعصري للارتداء اليومي',
        fr: 'Cardigan confortable et élégant pour le quotidien',
      },
      price: 7500,
      images: ['/images/cardigan.jpg', '/images/jeans.jpg'],
      category: {
        connect: { id: topsCat.id },
      },
      colors: ['Cream', 'Pink', 'White'],
      sizes: ['S', 'M', 'L', 'XL'],
      stock: 40,
      arLevel: 'none',
      has3DModel: false,
      aiTryOnEnabled: false,
      realtimeMode: 'none',
      sku: 'CRD-COQ-001',
      isActive: true,
      isFeatured: true,
      tags: ['cardigan', 'cozy', 'casual'],
    },
  });

  await prisma.product.upsert({
    where: { slug: 'leather-jacket' },
    update: {
      category: {
        connect: { id: topsCat.id },
      },
      compareAtPrice: 22000,
      images: ['/images/leather jacket.jpg', '/images/leather.jpg'],
      colors: ['Black', 'Brown'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      stock: 15,
      arLevel: 'advanced',
      has3DModel: true,
      modelUrl: DEFAULT_AR_MODEL_URL,
      aiTryOnEnabled: true,
      aiTryOnProvider: 'Gemini',
      aiTryOnEndpoint: '/api/ai-try-on',
      realtimeMode: 'space',
      realtimeProvider: 'MyWebAR',
      realtimeEmbedUrl: DEFAULT_REALTIME_URL,
      realtimeLaunchUrl: DEFAULT_REALTIME_URL,
      realtimeAssetId: 'placeholder-space-demo',
      features: { aiTryOn: true, seeInSpace: true, virtualTryOn: false },
      sku: 'JKT-LEATHER-001',
      isActive: true,
      isFeatured: true,
      tags: ['leather', 'jacket', 'premium', 'winter'],
    },
    create: {
      name: { en: 'Leather Jacket', ar: ' jacket جلدي', fr: 'Veste en cuir' },
      slug: 'leather-jacket',
      description: {
        en: 'Premium leather jacket with modern design',
        ar: ' jacket جلدي بخ تصميم عصري',
        fr: 'Veste en cuir premium avec design moderne',
      },
      price: 18000,
      compareAtPrice: 22000,
      images: ['/images/leather jacket.jpg', '/images/leather.jpg'],
      category: {
        connect: { id: topsCat.id },
      },
      colors: ['Black', 'Brown'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      stock: 15,
      arLevel: 'advanced',
      has3DModel: true,
      modelUrl: DEFAULT_AR_MODEL_URL,
      aiTryOnEnabled: true,
      aiTryOnProvider: 'Gemini',
      aiTryOnEndpoint: '/api/ai-try-on',
      realtimeMode: 'space',
      realtimeProvider: 'MyWebAR',
      realtimeEmbedUrl: DEFAULT_REALTIME_URL,
      realtimeLaunchUrl: DEFAULT_REALTIME_URL,
      realtimeAssetId: 'placeholder-space-demo',
      features: { aiTryOn: true, seeInSpace: true, virtualTryOn: false },
      sku: 'JKT-LEATHER-001',
      isActive: true,
      isFeatured: true,
      tags: ['leather', 'jacket', 'premium', 'winter'],
    },
  });

  await prisma.product.upsert({
    where: { slug: 'glasses' },
    update: {
      name: { en: 'Eye Glasses', ar: 'نظارات', fr: 'Lunettes' },
      description: {
        en: 'Classic acetate glasses with an immersive virtual try-on experience.',
        ar: 'نظارات كلاسيكية مع تجربة واقع معزز غامرة.',
        fr: 'Lunettes classiques avec une expérience d’essayage immersive.',
      },
      price: 4800,
      images: ['/images/glasses.jpg', '/images/glasses2.jpg', '/images/glasses3.jpg', '/images/glasses4.jpg'],
      category: {
        connect: { id: accessoriesCat.id },
      },
      colors: ['Black', 'Brown'],
      sizes: ['One Size'],
      stock: 18,
      arLevel: 'advanced',
      has3DModel: true,
      modelUrl: DEFAULT_GLASSES_MODEL_URL,
      aiTryOnEnabled: true,
      aiTryOnProvider: 'Gemini',
      aiTryOnEndpoint: '/api/ai-try-on',
      realtimeMode: 'virtual_try_on',
      realtimeProvider: 'MyWebAR',
      realtimeEmbedUrl: DEFAULT_REALTIME_URL,
      realtimeLaunchUrl: DEFAULT_REALTIME_URL,
      realtimeAssetId: 'placeholder-virtual-try-on-demo',
      features: { aiTryOn: true, seeInSpace: false, virtualTryOn: true },
      sku: 'ACC-GLASSES-001',
      isActive: true,
      isFeatured: true,
      tags: ['glasses', 'accessories', 'virtual try-on'],
    },
    create: {
      name: { en: 'Eye Glasses', ar: 'نظارات', fr: 'Lunettes' },
      slug: 'glasses',
      description: {
        en: 'Classic acetate glasses with an immersive virtual try-on experience.',
        ar: 'نظارات كلاسيكية مع تجربة واقع معزز غامرة.',
        fr: 'Lunettes classiques avec une expérience d’essayage immersive.',
      },
      price: 4800,
      images: ['/images/glasses.jpg', '/images/glasses2.jpg', '/images/glasses3.jpg', '/images/glasses4.jpg'],
      category: {
        connect: { id: accessoriesCat.id },
      },
      colors: ['Black', 'Brown'],
      sizes: ['One Size'],
      stock: 18,
      arLevel: 'advanced',
      has3DModel: true,
      modelUrl: DEFAULT_GLASSES_MODEL_URL,
      aiTryOnEnabled: true,
      aiTryOnProvider: 'Gemini',
      aiTryOnEndpoint: '/api/ai-try-on',
      realtimeMode: 'virtual_try_on',
      realtimeProvider: 'MyWebAR',
      realtimeEmbedUrl: DEFAULT_REALTIME_URL,
      realtimeLaunchUrl: DEFAULT_REALTIME_URL,
      realtimeAssetId: 'placeholder-virtual-try-on-demo',
      features: { aiTryOn: true, seeInSpace: false, virtualTryOn: true },
      sku: 'ACC-GLASSES-001',
      isActive: true,
      isFeatured: true,
      tags: ['glasses', 'accessories', 'virtual try-on'],
    },
  });

  console.log('Created products');

  // ===== ADDRESSES =====
  const customerAddress = await prisma.address.create({
    data: {
      userId: customer.id,
      label: 'Home',
      fullName: 'Lina Boukerker',
      phone: '+213 555 14 89 20',
      wilaya: 'Algiers',
      commune: 'Alger Centre',
      addressLine: '15 Rue Aissat Idir',
      postalCode: '16000',
      isDefault: true,
    },
  });

  const workAddress = await prisma.address.create({
    data: {
      userId: customer.id,
      label: 'Work',
      fullName: 'Lina Boukerker',
      phone: '+213 555 14 89 20',
      wilaya: 'Algiers',
      commune: 'Bab Ezzouar',
      addressLine: '22 Rue des Entrepreneurs',
      postalCode: '16000',
      isDefault: false,
    },
  });

  console.log('Created addresses');

  // ===== PRODUCTS (Get IDs) =====
  const products = await prisma.product.findMany();
  const dress = products.find(p => p.slug === 'elegant-evening-dress');
  const cardigan = products.find(p => p.slug === 'coquette-cardigan');
  const jacket = products.find(p => p.slug === 'leather-jacket');

  // ===== ORDERS (check if exist first, then create only if needed) =====
  const existingOrders = await prisma.order.findMany({ select: { orderNumber: true } });
  const existingOrderNumbers = existingOrders.map(o => o.orderNumber);

  if (!existingOrderNumbers.includes('EVE-2026-1001')) {
    await prisma.order.create({
      data: {
        orderNumber: 'EVE-2026-1001',
        userId: customer.id,
        addressId: customerAddress.id,
        status: 'pending',
        subtotal: 12500,
        deliveryFee: 0,
        total: 12500,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        deliveryMethod: 'standard',
        expectedDelivery: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        items: {
          create: {
            productId: dress.id,
            title: 'Elegant Evening Dress',
            size: 'M',
            color: 'Black',
            quantity: 1,
            price: 12500,
          },
        },
      },
    });
  }

  if (!existingOrderNumbers.includes('EVE-2026-1002')) {
    await prisma.order.create({
      data: {
        orderNumber: 'EVE-2026-1002',
        userId: customer.id,
        addressId: customerAddress.id,
        status: 'confirmed',
        subtotal: 7500,
        deliveryFee: 0,
        total: 7500,
        paymentMethod: 'cod',
        paymentStatus: 'paid',
        deliveryMethod: 'express',
        trackingNumber: 'YT1234567890',
        expectedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        items: {
          create: {
            productId: cardigan.id,
            title: 'Coquette Cardigan',
            size: 'S',
            color: 'Pink',
            quantity: 1,
            price: 7500,
          },
        },
      },
    });
  }

  if (!existingOrderNumbers.includes('EVE-2026-1003')) {
    await prisma.order.create({
      data: {
        orderNumber: 'EVE-2026-1003',
        userId: customer.id,
        addressId: workAddress.id,
        status: 'shipped',
        subtotal: 18000,
        deliveryFee: 0,
        total: 18000,
        paymentMethod: 'edahabia',
        paymentStatus: 'paid',
        deliveryMethod: 'standard',
        trackingNumber: 'YT9876543210',
        expectedDelivery: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        items: {
          create: [
            {
              productId: jacket.id,
              title: 'Leather Jacket',
              size: 'M',
              color: 'Black',
              quantity: 1,
              price: 18000,
            },
          ],
        },
      },
    });
  }

  if (!existingOrderNumbers.includes('EVE-2026-0999')) {
    await prisma.order.create({
      data: {
        orderNumber: 'EVE-2026-0999',
        userId: customer.id,
        addressId: customerAddress.id,
        status: 'delivered',
        subtotal: 20000,
        deliveryFee: 0,
        total: 20000,
        paymentMethod: 'cod',
        paymentStatus: 'paid',
        deliveryMethod: 'standard',
        trackingNumber: 'YT1111222233',
        expectedDelivery: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        items: {
          create: [
            {
              productId: dress.id,
              title: 'Elegant Evening Dress',
              size: 'L',
              color: 'Burgundy',
              quantity: 1,
              price: 12500,
            },
            {
              productId: cardigan.id,
              title: 'Coquette Cardigan',
              size: 'M',
              color: 'Cream',
              quantity: 1,
              price: 7500,
            },
          ],
        },
      },
    });
  }

  if (!existingOrderNumbers.includes('EVE-2026-0998')) {
    await prisma.order.create({
      data: {
        orderNumber: 'EVE-2026-0998',
        userId: customer.id,
        addressId: customerAddress.id,
        status: 'cancelled',
        subtotal: 18000,
        deliveryFee: 1500,
        total: 19500,
        paymentMethod: 'cod',
        paymentStatus: 'refunded',
        deliveryMethod: 'express',
        expectedDelivery: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        items: {
          create: {
            productId: jacket.id,
            title: 'Leather Jacket',
            size: 'L',
            color: 'Brown',
            quantity: 1,
            price: 18000,
          },
        },
      },
    });
  }

  // Get orders for later use
  const order1 = await prisma.order.findUnique({ where: { orderNumber: 'EVE-2026-1001' } });
  const order2 = await prisma.order.findUnique({ where: { orderNumber: 'EVE-2026-1002' } });
  const order3 = await prisma.order.findUnique({ where: { orderNumber: 'EVE-2026-1003' } });
  const order4 = await prisma.order.findUnique({ where: { orderNumber: 'EVE-2026-0999' } });
  const order5 = await prisma.order.findUnique({ where: { orderNumber: 'EVE-2026-0998' } });

  console.log('Created orders');

  // ===== REVIEWS =====
  await prisma.review.create({
    data: {
      userId: customer.id,
      productId: dress.id,
      rating: 5,
      title: 'Absolutely beautiful!',
      comment: 'This dress exceeded my expectations. The quality is amazing and it fits perfectly.',
      status: 'approved',
      isVerified: true,
    },
  });

  await prisma.review.create({
    data: {
      userId: customer.id,
      productId: cardigan.id,
      rating: 4,
      title: 'Great quality',
      comment: 'Very comfortable and warm. The color is exactly as shown.',
      status: 'approved',
      isVerified: true,
    },
  });

  await prisma.review.create({
    data: {
      userId: customer.id,
      productId: jacket.id,
      rating: 5,
      title: 'Worth every dinar',
      comment: 'Excellent leather quality. True to size.',
      status: 'approved',
      isVerified: true,
    },
  });

  await prisma.review.create({
    data: {
      userId: customer.id,
      productId: dress.id,
      rating: 3,
      title: 'Good but...',
      comment: 'The dress is nice but the shipping took too long.',
      status: 'pending',
      isVerified: true,
    },
  });

  console.log('Created reviews');

  // ===== RETURNS =====
  await prisma.returnRequest.create({
    data: {
      userId: customer.id,
      orderId: order4.id,
      reason: 'Wrong size ordered',
      status: 'approved',
      processedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      adminResponse: 'Approved - refund initiated',
    },
  });

  await prisma.returnRequest.create({
    data: {
      userId: customer.id,
      orderId: order2.id,
      reason: 'Product defect',
      status: 'pending',
    },
  });

  console.log('Created returns');

  // ===== PROMOTIONS (skip if exists) =====
  const existingPromos = await prisma.promotion.findMany({ select: { code: true } });
  const existingPromoCodes = existingPromos.map(p => p.code);

  if (!existingPromoCodes.includes('EVE10')) {
    await prisma.promotion.create({
      data: {
        code: 'EVE10',
        type: 'percentage',
        value: 10,
        minOrderAmount: 5000,
        maxUses: 100,
        usedCount: 5,
        startsAt: new Date('2026-01-01'),
        expiresAt: new Date('2026-12-31'),
        isActive: true,
      },
    });
  }

  if (!existingPromoCodes.includes('LUXE15')) {
    await prisma.promotion.create({
      data: {
        code: 'LUXE15',
        type: 'percentage',
        value: 15,
        minOrderAmount: 10000,
        maxUses: 50,
        usedCount: 2,
        startsAt: new Date('2026-01-01'),
        expiresAt: new Date('2026-12-31'),
        isActive: true,
      },
    });
  }

  if (!existingPromoCodes.includes('FREESHIP')) {
    await prisma.promotion.create({
      data: {
        code: 'FREESHIP',
        type: 'shipping',
        value: 100,
        minOrderAmount: 20000,
        maxUses: 200,
        usedCount: 15,
        startsAt: new Date('2026-01-01'),
        expiresAt: new Date('2026-06-30'),
        isActive: true,
      },
    });
  }

  if (!existingPromoCodes.includes('EXPIRED50')) {
    await prisma.promotion.create({
      data: {
        code: 'EXPIRED50',
        type: 'percentage',
        value: 50,
        maxUses: 10,
        usedCount: 10,
        startsAt: new Date('2025-01-01'),
        expiresAt: new Date('2025-12-31'),
        isActive: false,
      },
    });
  }

  console.log('Created promotions');

  // ===== SUBSCRIBERS =====
  await prisma.subscriber.createMany({
    data: [
      { email: 'subscriber1@gmail.com', status: 'active' },
      { email: 'ahmed@yahoo.fr', status: 'active' },
      { email: 'fatima@gmail.com', status: 'active' },
      { email: 'karim@hotmail.com', status: 'active' },
      { email: 'sarah@outlook.com', status: 'unsubscribed' },
    ],
    skipDuplicates: true,
  });

  console.log('Created subscribers');

  // ===== CONTACT MESSAGES =====
  await prisma.contact.create({
    data: {
      name: 'Amina B.',
      email: 'amina@example.com',
      message: 'Hi, I wanted to know if you have this dress in size XS?',
      status: 'new',
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Youssef M.',
      email: 'youssef@example.com',
      message: 'I ordered a jacket last week but haven\'t received any updates. Order #EVE-2026-1003',
      status: 'replied',
      repliedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      reply: 'Your order has been shipped and is on its way!',
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Nadia K.',
      email: 'nadia@example.com',
      message: 'Do you offer international shipping?',
      status: 'new',
    },
  });

  console.log('Created contact messages');

  // ===== WISHLIST ITEMS (skip if exists) =====
  const existingWishlist = await prisma.wishlistItem.findMany({ 
    where: { userId: customer.id },
    select: { productId: true } 
  });
  const existingWishlistProducts = existingWishlist.map(w => w.productId);

  if (!existingWishlistProducts.includes(dress.id)) {
    await prisma.wishlistItem.create({
      data: {
        userId: customer.id,
        productId: dress.id,
      },
    });
  }

  if (!existingWishlistProducts.includes(jacket.id)) {
    await prisma.wishlistItem.create({
      data: {
        userId: customer.id,
        productId: jacket.id,
      },
    });
  }

  console.log('Created wishlist items');

  console.log('Seeding completed!');
  console.log('\n=== TEST USERS ===');
  console.log('Admin: admin@evestore.com / Admin123!');
  console.log('Catalogue: catalogue@evestore.com / Manager123!');
  console.log('Finance: finance@evestore.com / Manager123!');
  console.log('Marketing: marketing@evestore.com / Manager123!');
  console.log('Delivery: delivery@evestore.com / Manager123!');
  console.log('Customer: customer@evestore.com / User123!');
  console.log('\n=== TEST DATA ===');
  console.log('Orders: 5 (pending, confirmed, shipped, delivered, cancelled)');
  console.log('Reviews: 4 (3 approved, 1 pending)');
  console.log('Returns: 2 (1 approved, 1 pending)');
  console.log('Promotions: 4 (3 active, 1 expired)');
  console.log('Subscribers: 5 (4 active)');
  console.log('Contacts: 3 (1 replied, 2 pending)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
