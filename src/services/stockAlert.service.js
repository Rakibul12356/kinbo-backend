import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { notifyCustomer } from './notification.service.js';

export const getNotifiedProducts = async (userId) => {
  const alerts = await prisma.stockAlert.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          discountPercent: true,
          finalPrice: true,
          stock: true,
          isOutOfStockManual: true,
          images: {
            where: { isPrimary: true },
            take: 1,
            select: { url: true },
          },
        },
      },
    },
  });

  return alerts.map((alert) => {
    const isAvailableNow =
      alert.product.stock > 0 && !alert.product.isOutOfStockManual;

    return {
      id: alert.id,
      productId: alert.productId,
      status: isAvailableNow ? 'RESTOCKED' : 'OUT_OF_STOCK',
      statusLabel: isAvailableNow ? 'Restocked' : 'Still Out of Stock',
      notifiedAt: alert.notifiedAt,
      createdAt: alert.createdAt,
      product: {
        ...alert.product,
        primaryImage: alert.product.images[0]?.url || null,
      },
    };
  });
};

export const subscribeToStockAlert = async (userId, productId) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const isOutOfStock = product.stock <= 0 || product.isOutOfStockManual;
  if (!isOutOfStock) {
    throw new AppError(
      'This product is currently in stock and ready to order',
      400
    );
  }

  const existing = await prisma.stockAlert.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  if (existing && existing.status === 'OUT_OF_STOCK') {
    throw new AppError(
      'You are already subscribed to stock notifications for this product',
      400
    );
  }

  return prisma.stockAlert.upsert({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
    update: {
      status: 'OUT_OF_STOCK',
      notifiedAt: null,
    },
    create: {
      userId,
      productId,
      status: 'OUT_OF_STOCK',
    },
  });
};

export const unsubscribeFromStockAlert = async (userId, productId) => {
  const existing = await prisma.stockAlert.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  if (!existing) {
    throw new AppError('Product not found in your notified products list', 404);
  }

  await prisma.stockAlert.delete({
    where: { id: existing.id },
  });
};

// Triggered automatically when an Admin restocks or re-enables a product
export const markProductRestockedAlerts = async (productId) => {
  const waitingAlerts = await prisma.stockAlert.findMany({
    where: {
      productId,
      status: 'OUT_OF_STOCK',
    },
    include: {
      product: { select: { name: true } },
    },
  });

  if (waitingAlerts.length === 0) return;

  await prisma.stockAlert.updateMany({
    where: {
      productId,
      status: 'OUT_OF_STOCK',
    },
    data: {
      status: 'RESTOCKED',
      notifiedAt: new Date(),
    },
  });

  for (const alert of waitingAlerts) {
    await notifyCustomer({
      recipientId: alert.userId,
      type: 'PRODUCT_RESTOCKED',
      title: 'Product Back in Stock!',
      message: `"${alert.product.name}" is now back in stock and ready to order.`,
      entityId: productId,
    });
  }
};
