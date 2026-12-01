import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { notifyAdminsForEvent } from './notification.service.js';

export const createReview = async (userId, payload) => {
  const { orderId, productId, rating, comment } = payload;

  if (!orderId || !productId || rating === undefined) {
    throw new AppError('orderId, productId, and rating are required', 400);
  }

  const parsedRating = Number(rating);
  if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    throw new AppError('Rating must be an integer between 1 and 5', 400);
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order || order.userId !== userId) {
    throw new AppError('Order not found', 404);
  }

  if (order.status !== 'DELIVERED') {
    throw new AppError(
      'You can only review products from delivered orders',
      400
    );
  }

  const orderedProduct = order.items.find((item) => item.productId === productId);
  if (!orderedProduct) {
    throw new AppError(
      'This product was not part of the specified order',
      400
    );
  }

  const existingReview = await prisma.review.findUnique({
    where: {
      userId_productId_orderId: {
        userId,
        productId,
        orderId,
      },
    },
  });

  if (existingReview) {
    throw new AppError(
      'You have already submitted a review for this product in this order',
      400
    );
  }

  const review = await prisma.review.create({
    data: {
      userId,
      productId,
      orderId,
      rating: parsedRating,
      comment: comment ? comment.trim() : null,
      status: 'PENDING',
    },
    include: {
      product: { select: { id: true, name: true, slug: true } },
    },
  });

  await notifyAdminsForEvent({
    type: 'NEW_REVIEW',
    title: 'New Customer Review Pending Approval',
    message: `${parsedRating}-star review submitted for "${review.product.name}"`,
    entityId: review.id,
  });

  return review;
};

export const getPublishedProductReviews = async (productIdOrSlug, query) => {
  const { page = 1, limit = 10 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id: productIdOrSlug }, { slug: productIdOrSlug }],
    },
    select: { id: true },
  });

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const where = {
    productId: product.id,
    status: 'PUBLISHED',
  };

  const [reviews, total, ratingStats] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, avatar: true },
        },
      },
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({
      where,
      _avg: { rating: true },
    }),
  ]);

  return {
    averageRating: ratingStats._avg.rating
      ? Number(ratingStats._avg.rating.toFixed(1))
      : 0,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    reviews,
  };
};

// ==========================================
// ADMIN MODERATION SERVICES
// ==========================================

export const getAdminReviews = async (query) => {
  const { status, productId, rating, page = 1, limit = 15 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};

  if (status && ['PENDING', 'PUBLISHED'].includes(status)) {
    where.status = status;
  }

  if (productId) {
    where.productId = productId;
  }

  if (rating !== undefined) {
    const parsedRating = Number(rating);
    if (!isNaN(parsedRating)) {
      where.rating = parsedRating;
    }
  }

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        product: {
          select: { id: true, name: true, slug: true },
        },
        order: {
          select: { id: true, orderNumber: true },
        },
      },
    }),
    prisma.review.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    reviews,
  };
};

export const publishReview = async (reviewId) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) {
    throw new AppError('Review not found', 404);
  }

  if (review.status === 'PUBLISHED') {
    throw new AppError('Review is already published', 400);
  }

  return prisma.review.update({
    where: { id: reviewId },
    data: { status: 'PUBLISHED' },
    include: {
      user: { select: { id: true, name: true } },
      product: { select: { id: true, name: true } },
    },
  });
};

export const deleteReview = async (reviewId) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) {
    throw new AppError('Review not found', 404);
  }

  await prisma.review.delete({ where: { id: reviewId } });
};
