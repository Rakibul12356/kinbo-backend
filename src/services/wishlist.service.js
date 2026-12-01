import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

export const getWishlist = async (userId) => {
  const items = await prisma.wishlist.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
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

  return items.map((item) => ({
    id: item.id,
    productId: item.productId,
    addedAt: item.createdAt,
    product: {
      ...item.product,
      isOutOfStock: item.product.stock <= 0 || item.product.isOutOfStockManual,
      primaryImage: item.product.images[0]?.url || null,
    },
  }));
};

export const addToWishlist = async (userId, productId) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const existing = await prisma.wishlist.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  if (existing) {
    throw new AppError('Product is already in your wishlist', 400);
  }

  return prisma.wishlist.create({
    data: { userId, productId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          finalPrice: true,
        },
      },
    },
  });
};

export const removeFromWishlist = async (userId, productId) => {
  const existing = await prisma.wishlist.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  if (!existing) {
    throw new AppError('Product not found in your wishlist', 404);
  }

  await prisma.wishlist.delete({
    where: { id: existing.id },
  });
};
