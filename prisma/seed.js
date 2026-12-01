import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting comprehensive database seed...');

  // 1. Seed Users (Admin + 2 Customers)
  const salt = await bcrypt.genSalt(10);
  const adminPassword = await bcrypt.hash('Kinboadmin@gmail.com', salt);
  const userPassword = await bcrypt.hash('user123456', salt);

  const admin = await prisma.user.upsert({
    where: { email: 'Kinboadmin@gmail.com' },
    update: {},
    create: {
      email: 'Kinboadmin@gmail.com',
      password: adminPassword,
      name: 'Kinbo Admin',
      phone: '01700000001',
      role: 'ADMIN',
    },
  });

  const customer1 = await prisma.user.upsert({
    where: { email: 'rakib.user@gmail.com' },
    update: {},
    create: {
      email: 'rakib.user@gmail.com',
      password: userPassword,
      name: 'Rakib Hossain',
      phone: '01711111111',
      gender: 'MALE',
      dateOfBirth: new Date('1998-05-15'),
      role: 'USER',
      firstOrderFreeDeliveryUsed: true,
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'tania.user@gmail.com' },
    update: {},
    create: {
      email: 'tania.user@gmail.com',
      password: userPassword,
      name: 'Tania Akter',
      phone: '01822222222',
      gender: 'FEMALE',
      dateOfBirth: new Date('2000-08-20'),
      role: 'USER',
      firstOrderFreeDeliveryUsed: false,
    },
  });

  console.log('Seeded Users:', admin.email, customer1.email, customer2.email);

  // 2. Seed Categories
  const electronics = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {},
    create: {
      name: 'Electronics',
      slug: 'electronics',
      image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600',
      description: 'Smartphones, laptops, audio gear, and smart gadgets',
    },
  });

  const fashion = await prisma.category.upsert({
    where: { slug: 'fashion' },
    update: {},
    create: {
      name: 'Fashion',
      slug: 'fashion',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600',
      description: 'Clothing, watches, bags, and accessories',
    },
  });

  const homeLiving = await prisma.category.upsert({
    where: { slug: 'home-living' },
    update: {},
    create: {
      name: 'Home & Living',
      slug: 'home-living',
      image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600',
      description: 'Home decor, kitchen appliances, and furniture',
    },
  });

  // 3. Seed Subcategories
  const smartphones = await prisma.subcategory.upsert({
    where: {
      categoryId_slug: { categoryId: electronics.id, slug: 'smartphones' },
    },
    update: {},
    create: {
      name: 'Smartphones',
      slug: 'smartphones',
      categoryId: electronics.id,
    },
  });

  const audioGear = await prisma.subcategory.upsert({
    where: {
      categoryId_slug: { categoryId: electronics.id, slug: 'audio-gear' },
    },
    update: {},
    create: {
      name: 'Audio Gear',
      slug: 'audio-gear',
      categoryId: electronics.id,
    },
  });

  const mensWear = await prisma.subcategory.upsert({
    where: {
      categoryId_slug: { categoryId: fashion.id, slug: 'mens-wear' },
    },
    update: {},
    create: {
      name: "Men's Wear",
      slug: 'mens-wear',
      categoryId: fashion.id,
    },
  });

  const kitchen = await prisma.subcategory.upsert({
    where: {
      categoryId_slug: { categoryId: homeLiving.id, slug: 'kitchen-appliances' },
    },
    update: {},
    create: {
      name: 'Kitchen Appliances',
      slug: 'kitchen-appliances',
      categoryId: homeLiving.id,
    },
  });

  console.log('Seeded Categories & Subcategories');

  // 4. Seed Products & ProductImages
  const productsPayload = [
    {
      name: 'Samsung Galaxy S24 Ultra',
      slug: 'samsung-galaxy-s24-ultra',
      description: 'Flagship smartphone with S-Pen, 200MP camera, and AMOLED 2X display.',
      price: 120000,
      discountPercent: 10,
      finalPrice: 108000,
      stock: 15,
      brand: 'Samsung',
      isFeatured: true,
      categoryId: electronics.id,
      subcategoryId: smartphones.id,
      images: [
        { url: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600', isPrimary: false },
      ],
    },
    {
      name: 'Sony WH-1000XM5 Headphones',
      slug: 'sony-wh-1000xm5-headphones',
      description: 'Industry-leading wireless noise cancelling headphones with 30-hour battery life.',
      price: 35000,
      discountPercent: 15,
      finalPrice: 29750,
      stock: 8,
      brand: 'Sony',
      isFeatured: true,
      categoryId: electronics.id,
      subcategoryId: audioGear.id,
      images: [
        { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', isPrimary: true },
      ],
    },
    {
      name: 'Premium Cotton Polo Shirt',
      slug: 'premium-cotton-polo-shirt',
      description: '100% combed cotton breathable polo shirt for everyday comfort.',
      price: 1200,
      discountPercent: 20,
      finalPrice: 960,
      stock: 40,
      brand: 'Kinbo Wear',
      isFeatured: false,
      categoryId: fashion.id,
      subcategoryId: mensWear.id,
      images: [
        { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600', isPrimary: true },
      ],
    },
    {
      name: 'Electric Espresso Coffee Maker',
      slug: 'electric-espresso-coffee-maker',
      description: 'Compact 15-bar pressure espresso and cappuccino machine for home kitchens.',
      price: 15000,
      discountPercent: 0,
      finalPrice: 15000,
      stock: 12,
      brand: 'Philips',
      isFeatured: true,
      categoryId: homeLiving.id,
      subcategoryId: kitchen.id,
      images: [
        { url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600', isPrimary: true },
      ],
    },
    {
      name: 'Apple AirPods Pro 2nd Gen',
      slug: 'apple-airpods-pro-2nd-gen',
      description: 'Active noise cancellation wireless earbuds with MagSafe charging case.',
      price: 28000,
      discountPercent: 5,
      finalPrice: 26600,
      stock: 0,
      isOutOfStockManual: false,
      brand: 'Apple',
      isFeatured: true,
      categoryId: electronics.id,
      subcategoryId: audioGear.id,
      images: [
        { url: 'https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?w=600', isPrimary: true },
      ],
    },
  ];

  const seededProducts = [];
  for (const p of productsPayload) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      seededProducts.push(existing);
    } else {
      const created = await prisma.product.create({
        data: {
          name: p.name,
          slug: p.slug,
          description: p.description,
          price: p.price,
          discountPercent: p.discountPercent,
          finalPrice: p.finalPrice,
          stock: p.stock,
          isOutOfStockManual: p.isOutOfStockManual || false,
          brand: p.brand,
          isFeatured: p.isFeatured,
          categoryId: p.categoryId,
          subcategoryId: p.subcategoryId,
          images: { create: p.images },
        },
      });
      seededProducts.push(created);
    }
  }

  const [phoneProduct, headphoneProduct, shirtProduct, coffeeProduct, airpodsProduct] =
    seededProducts;

  console.log('Seeded Products & ProductImages');

  // 5. Seed Addresses
  let addr1 = await prisma.address.findFirst({
    where: { userId: customer1.id, isDefault: true },
  });
  if (!addr1) {
    addr1 = await prisma.address.create({
      data: {
        userId: customer1.id,
        customerName: 'Rakib Hossain',
        phone: '01711111111',
        streetAddress: 'House 12, Road 5, Dhanmondi',
        city: 'Dhaka',
        deliveryArea: 'INSIDE_DHAKA',
        isDefault: true,
      },
    });
    await prisma.address.create({
      data: {
        userId: customer1.id,
        customerName: 'Rakib Family Home',
        phone: '01711111112',
        streetAddress: 'Station Road, Sadar',
        city: 'Cumilla',
        deliveryArea: 'OUTSIDE_DHAKA',
        isDefault: false,
      },
    });
  }

  let addr2 = await prisma.address.findFirst({
    where: { userId: customer2.id, isDefault: true },
  });
  if (!addr2) {
    addr2 = await prisma.address.create({
      data: {
        userId: customer2.id,
        customerName: 'Tania Akter',
        phone: '01822222222',
        streetAddress: 'Flat 4B, Nasirabad Housing Society',
        city: 'Chattogram',
        deliveryArea: 'OUTSIDE_DHAKA',
        isDefault: true,
      },
    });
  }

  console.log('Seeded Addresses');

  // 6. Seed Cart & CartItem for customer2
  let cart2 = await prisma.cart.findUnique({ where: { userId: customer2.id } });
  if (!cart2) {
    cart2 = await prisma.cart.create({
      data: {
        userId: customer2.id,
        items: {
          create: [
            { productId: headphoneProduct.id, quantity: 1 },
            { productId: shirtProduct.id, quantity: 2 },
          ],
        },
      },
    });
  }

  console.log('Seeded Cart & CartItems');

  // 7. Seed Wishlist
  await prisma.wishlist.upsert({
    where: {
      userId_productId: { userId: customer1.id, productId: coffeeProduct.id },
    },
    update: {},
    create: { userId: customer1.id, productId: coffeeProduct.id },
  });

  await prisma.wishlist.upsert({
    where: {
      userId_productId: { userId: customer2.id, productId: phoneProduct.id },
    },
    update: {},
    create: { userId: customer2.id, productId: phoneProduct.id },
  });

  console.log('Seeded Wishlists');

  // 8. Seed StockAlert (for out-of-stock AirPods Pro)
  await prisma.stockAlert.upsert({
    where: {
      userId_productId: { userId: customer1.id, productId: airpodsProduct.id },
    },
    update: {},
    create: {
      userId: customer1.id,
      productId: airpodsProduct.id,
      status: 'OUT_OF_STOCK',
    },
  });

  await prisma.stockAlert.upsert({
    where: {
      userId_productId: { userId: customer2.id, productId: airpodsProduct.id },
    },
    update: {},
    create: {
      userId: customer2.id,
      productId: airpodsProduct.id,
      status: 'OUT_OF_STOCK',
    },
  });

  console.log('Seeded StockAlerts');

  // 9. Seed Orders, OrderItems, OrderStatusHistory
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

  let order1 = await prisma.order.findUnique({ where: { orderNumber: 'ORD-20261125-1001' } });
  if (!order1) {
    order1 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-20261125-1001',
        userId: customer1.id,
        totalProductPrice: 36200,
        discountAmount: 5490,
        regularDeliveryCharge: 70,
        deliveryDiscount: 70,
        finalDeliveryCharge: 0,
        isFirstOrderFreeDelivery: true,
        finalOrderAmount: 30710,
        deliveryArea: 'INSIDE_DHAKA',
        status: 'DELIVERED',
        paymentMethod: 'COD',
        paymentStatus: 'PAID',
        stockDeducted: true,
        deliveredAt: oneDayAgo,
        shippingAddress: {
          customerName: addr1.customerName,
          phone: addr1.phone,
          email: customer1.email,
          streetAddress: addr1.streetAddress,
          city: addr1.city,
          deliveryArea: addr1.deliveryArea,
        },
        items: {
          create: [
            {
              productId: headphoneProduct.id,
              productName: headphoneProduct.name,
              quantity: 1,
              unitPrice: 35000,
              discountPercent: 15,
              finalUnitPrice: 29750,
              totalPrice: 29750,
            },
            {
              productId: shirtProduct.id,
              productName: shirtProduct.name,
              quantity: 1,
              unitPrice: 1200,
              discountPercent: 20,
              finalUnitPrice: 960,
              totalPrice: 960,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: 'PENDING', note: 'Order placed by customer (COD)', updatedBy: customer1.id },
            { status: 'CONFIRMED', note: 'Order confirmed by Admin', updatedBy: admin.id },
            { status: 'DELIVERED', note: 'Delivered and COD collected', updatedBy: admin.id },
          ],
        },
      },
    });
  }

  let order2 = await prisma.order.findUnique({ where: { orderNumber: 'ORD-20261126-1002' } });
  if (!order2) {
    order2 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-20261126-1002',
        userId: customer1.id,
        totalProductPrice: 15000,
        discountAmount: 0,
        regularDeliveryCharge: 120,
        deliveryDiscount: 0,
        finalDeliveryCharge: 120,
        isFirstOrderFreeDelivery: false,
        finalOrderAmount: 15120,
        deliveryArea: 'OUTSIDE_DHAKA',
        status: 'CONFIRMED',
        paymentMethod: 'COD',
        paymentStatus: 'UNPAID',
        stockDeducted: true,
        shippingAddress: {
          customerName: 'Rakib Family Home',
          phone: '01711111112',
          email: customer1.email,
          streetAddress: 'Station Road, Sadar',
          city: 'Cumilla',
          deliveryArea: 'OUTSIDE_DHAKA',
        },
        items: {
          create: [
            {
              productId: coffeeProduct.id,
              productName: coffeeProduct.name,
              quantity: 1,
              unitPrice: 15000,
              discountPercent: 0,
              finalUnitPrice: 15000,
              totalPrice: 15000,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: 'PENDING', note: 'Order placed by customer (COD)', updatedBy: customer1.id },
            { status: 'CONFIRMED', note: 'Confirmed by Admin, stock deducted', updatedBy: admin.id },
          ],
        },
      },
    });
  }

  let order3 = await prisma.order.findUnique({ where: { orderNumber: 'ORD-20261124-1003' } });
  if (!order3) {
    order3 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-20261124-1003',
        userId: customer2.id,
        totalProductPrice: 120000,
        discountAmount: 12000,
        regularDeliveryCharge: 120,
        deliveryDiscount: 120,
        finalDeliveryCharge: 0,
        isFirstOrderFreeDelivery: true,
        finalOrderAmount: 108000,
        deliveryArea: 'OUTSIDE_DHAKA',
        status: 'DELIVERED',
        paymentMethod: 'COD',
        paymentStatus: 'PAID',
        stockDeducted: true,
        deliveredAt: twoDaysAgo,
        shippingAddress: {
          customerName: addr2.customerName,
          phone: addr2.phone,
          email: customer2.email,
          streetAddress: addr2.streetAddress,
          city: addr2.city,
          deliveryArea: addr2.deliveryArea,
        },
        items: {
          create: [
            {
              productId: phoneProduct.id,
              productName: phoneProduct.name,
              quantity: 1,
              unitPrice: 120000,
              discountPercent: 10,
              finalUnitPrice: 108000,
              totalPrice: 108000,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: 'PENDING', note: 'Order placed by customer (COD)', updatedBy: customer2.id },
            { status: 'DELIVERED', note: 'Delivered and COD collected', updatedBy: admin.id },
          ],
        },
      },
    });
  }

  console.log('Seeded Orders, OrderItems & OrderStatusHistory');

  // 10. Seed ReturnRequest
  const existingReturn = await prisma.returnRequest.findUnique({
    where: { orderId: order3.id },
  });
  if (!existingReturn) {
    await prisma.returnRequest.create({
      data: {
        orderId: order3.id,
        userId: customer2.id,
        reason: 'Received wrong color variant in the box',
        status: 'PENDING',
      },
    });
  }

  console.log('Seeded ReturnRequest');

  // 11. Seed Reviews (1 Published, 1 Pending)
  await prisma.review.upsert({
    where: {
      userId_productId_orderId: {
        userId: customer1.id,
        productId: headphoneProduct.id,
        orderId: order1.id,
      },
    },
    update: {},
    create: {
      userId: customer1.id,
      productId: headphoneProduct.id,
      orderId: order1.id,
      rating: 5,
      comment: 'Amazing noise cancellation and super fast delivery!',
      status: 'PUBLISHED',
    },
  });

  await prisma.review.upsert({
    where: {
      userId_productId_orderId: {
        userId: customer1.id,
        productId: shirtProduct.id,
        orderId: order1.id,
      },
    },
    update: {},
    create: {
      userId: customer1.id,
      productId: shirtProduct.id,
      orderId: order1.id,
      rating: 4,
      comment: 'Good fabric quality, waiting for admin approval.',
      status: 'PENDING',
    },
  });

  console.log('Seeded Reviews (1 Published, 1 Pending)');

  // 12. Seed SupportTickets (1 Guest Support, 1 Customer Complaint)
  await prisma.supportTicket.upsert({
    where: { ticketNumber: 'TKT-20261126-1001' },
    update: {},
    create: {
      ticketNumber: 'TKT-20261126-1001',
      name: 'Guest Visitor',
      email: 'guest.inquiry@gmail.com',
      phone: '01912345678',
      subject: 'Delivery time inquiry for Dhaka',
      message: 'How many days does it usually take to deliver inside Dhaka?',
      type: 'SUPPORT',
      status: 'OPEN',
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketNumber: 'TKT-20261126-1002' },
    update: {},
    create: {
      ticketNumber: 'TKT-20261126-1002',
      userId: customer1.id,
      orderId: order1.id,
      name: customer1.name,
      email: customer1.email,
      phone: customer1.phone,
      subject: 'Packaging was slightly damaged',
      message: 'The outer box was dented during delivery, requesting a partial compensation.',
      type: 'COMPLAINT',
      status: 'IN_PROGRESS',
    },
  });

  console.log('Seeded SupportTickets');

  // 13. Seed Jobs & JobApplications
  let job1 = await prisma.job.findFirst({ where: { title: 'Backend Node.js Developer' } });
  if (!job1) {
    job1 = await prisma.job.create({
      data: {
        title: 'Backend Node.js Developer',
        department: 'Engineering',
        location: 'Dhaka (Hybrid)',
        type: 'FULL_TIME',
        status: 'OPEN',
        description: 'Build scalable REST APIs using Node.js, Express, and Prisma ORM.',
        requirements: '1+ years of experience with Node.js, PostgreSQL, and REST APIs.',
      },
    });
  }

  let job2 = await prisma.job.findFirst({ where: { title: 'Digital Marketing Intern' } });
  if (!job2) {
    job2 = await prisma.job.create({
      data: {
        title: 'Digital Marketing Intern',
        department: 'Marketing',
        location: 'Dhaka (On-site)',
        type: 'INTERN',
        status: 'OPEN',
        description: 'Assist with social media campaigns, SEO, and product promotions.',
        requirements: 'Strong communication skills and passion for e-commerce.',
      },
    });
  }

  const existingApp = await prisma.jobApplication.findFirst({
    where: { jobId: job1.id, email: 'candidate.karim@gmail.com' },
  });
  if (!existingApp) {
    await prisma.jobApplication.create({
      data: {
        jobId: job1.id,
        fullName: 'Karim Ahmed',
        email: 'candidate.karim@gmail.com',
        phone: '01611223344',
        resumeUrl: 'https://example.com/resumes/karim-ahmed-cv.pdf',
        coverLetter: 'Excited to contribute to the Kinbo engineering team!',
      },
    });
  }

  console.log('Seeded Jobs & JobApplications');

  // 14. Seed AdminNotificationSetting & Sample Notifications
  await prisma.adminNotificationSetting.upsert({
    where: { adminId: admin.id },
    update: {},
    create: {
      adminId: admin.id,
      notifyNewOrder: true,
      notifyCancelledOrder: true,
      notifySupportComplaint: true,
      notifyReview: true,
    },
  });

  const existingNotifCount = await prisma.notification.count({
    where: { recipientId: admin.id },
  });
  if (existingNotifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          recipientId: admin.id,
          type: 'NEW_ORDER',
          title: 'New Order Received',
          message: `Order ${order2.orderNumber} placed for ${order2.finalOrderAmount} BDT`,
          entityId: order2.id,
          isRead: false,
        },
        {
          recipientId: admin.id,
          type: 'NEW_REVIEW',
          title: 'New Review Pending Approval',
          message: `4-star review submitted for "${shirtProduct.name}"`,
          entityId: shirtProduct.id,
          isRead: false,
        },
        {
          recipientId: customer1.id,
          type: 'ORDER_STATUS_UPDATE',
          title: 'Order Status Updated',
          message: `Your order ${order1.orderNumber} has been DELIVERED.`,
          entityId: order1.id,
          isRead: true,
        },
      ],
    });
  }

  console.log('Seeded Notifications & AdminNotificationSetting');
  console.log('All tables seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
