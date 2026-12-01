import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { calculateCheckoutSummary } from './checkout.service.js';
import { shouldPreserveFreeDeliveryOnCancel } from './delivery.service.js';
import { notifyAdminsForEvent, notifyCustomer } from './notification.service.js';
import { createCheckoutSessionForOrder } from './payment.service.js';

const ALL_ORDER_STATUSES = [
  'PENDING',
  'PROCESSING',
  'CONFIRMED',
  'PACKING',
  'PACKED',
  'DELIVERING',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

const STOCK_DEDUCTION_STAGES = [
  'CONFIRMED',
  'PACKING',
  'PACKED',
  'DELIVERING',
  'DELIVERED',
];

const CUSTOMER_CANCELLABLE_STAGES = [
  'PENDING',
  'PROCESSING',
  'CONFIRMED',
  'PACKING',
  'PACKED',
];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${datePart}-${randomPart}`;
};

export const createOrder = async (userId, payload) => {
  const {
    addressId,
    customerName,
    phone,
    streetAddress,
    city,
    deliveryArea,
    items,
    paymentMethod: rawPaymentMethod = 'COD',
  } = payload;

  const paymentMethod = String(rawPaymentMethod || 'COD').toUpperCase();
  if (!['COD', 'STRIPE'].includes(paymentMethod)) {
    throw new AppError('paymentMethod must be either COD or STRIPE', 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, phone: true },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const summary = await calculateCheckoutSummary(userId, {
    addressId,
    deliveryArea,
    items,
  });

  let shippingSnapshot;
  if (summary.selectedAddress) {
    shippingSnapshot = {
      customerName: summary.selectedAddress.customerName,
      phone: summary.selectedAddress.phone,
      email: user.email,
      streetAddress: summary.selectedAddress.streetAddress,
      city: summary.selectedAddress.city,
      deliveryArea: summary.selectedAddress.deliveryArea,
    };
  } else {
    if (!customerName || !phone || !streetAddress || !city) {
      throw new AppError(
        'Provide addressId or full shipping details (customerName, phone, streetAddress, city, deliveryArea)',
        400
      );
    }

    shippingSnapshot = {
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: user.email,
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      deliveryArea: summary.pricing.deliveryArea,
    };
  }

  const usedCartItems = !Array.isArray(items) || items.length === 0;
  const orderNumber = generateOrderNumber();
  const historyNote =
    paymentMethod === 'STRIPE'
      ? 'Order created. Waiting for Stripe online payment before confirmation.'
      : 'Order placed by customer (Cash on Delivery)';

  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        totalProductPrice: summary.pricing.totalProductPrice,
        discountAmount: summary.pricing.productDiscountAmount,
        regularDeliveryCharge: summary.pricing.regularDeliveryCharge,
        deliveryDiscount: summary.pricing.deliveryDiscount,
        finalDeliveryCharge: summary.pricing.finalDeliveryCharge,
        isFirstOrderFreeDelivery: summary.pricing.isFirstOrderFreeDelivery,
        finalOrderAmount: summary.pricing.finalOrderAmount,
        deliveryArea: summary.pricing.deliveryArea,
        status: 'PENDING',
        paymentMethod,
        paymentStatus: 'UNPAID',
        shippingAddress: shippingSnapshot,
        stockDeducted: false,
        items: {
          create: summary.items.map((item) => ({
            productId: item.productId,
            productName: item.name,
            quantity: item.quantity,
            unitPrice: item.price,
            discountPercent: item.discountPercent,
            finalUnitPrice: item.finalPrice,
            totalPrice: item.itemTotal,
          })),
        },
        statusHistory: {
          create: {
            status: 'PENDING',
            note: historyNote,
            updatedBy: userId,
          },
        },
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (summary.pricing.isFirstOrderFreeDelivery) {
      await tx.user.update({
        where: { id: userId },
        data: { firstOrderFreeDeliveryUsed: true },
      });
    }

    if (usedCartItems) {
      const cart = await tx.cart.findUnique({ where: { userId } });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }
    }

    return order;
  });

  await notifyAdminsForEvent({
    type: 'NEW_ORDER',
    title: 'New Order Received',
    message:
      paymentMethod === 'STRIPE'
        ? `Order ${createdOrder.orderNumber} created (Stripe). Awaiting payment.`
        : `Order ${createdOrder.orderNumber} placed for ${createdOrder.finalOrderAmount} BDT (COD)`,
    entityId: createdOrder.id,
  });

  if (paymentMethod === 'COD') {
    return {
      order: createdOrder,
      payment: {
        method: 'COD',
        requiresPayment: false,
        checkoutUrl: null,
        sessionId: null,
      },
    };
  }

  // Stripe: order exists as UNPAID PENDING; customer must pay via Checkout Session
  const stripeCheckout = await createCheckoutSessionForOrder(createdOrder);

  return {
    order: stripeCheckout.order,
    payment: {
      method: 'STRIPE',
      requiresPayment: true,
      checkoutUrl: stripeCheckout.checkoutUrl,
      sessionId: stripeCheckout.sessionId,
    },
  };
};

export const startStripePaymentForOrder = async (userId, orderId) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });

  if (!order || order.userId !== userId) {
    throw new AppError('Order not found', 404);
  }

  const stripeCheckout = await createCheckoutSessionForOrder(order);

  return {
    order: stripeCheckout.order,
    payment: {
      method: 'STRIPE',
      requiresPayment: true,
      checkoutUrl: stripeCheckout.checkoutUrl,
      sessionId: stripeCheckout.sessionId,
    },
  };
};

export const getMyOrders = async (userId, query) => {
  const { page = 1, limit = 10, status } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = { userId };
  if (status && ALL_ORDER_STATUSES.includes(status)) {
    where.status = status;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
        returnRequest: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    orders,
  };
};

export const getCustomerOrderById = async (userId, orderId) => {
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id: orderId }, { orderNumber: orderId }],
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              slug: true,
              images: {
                where: { isPrimary: true },
                take: 1,
                select: { url: true },
              },
            },
          },
        },
      },
      statusHistory: { orderBy: { createdAt: 'asc' } },
      returnRequest: true,
    },
  });

  if (!order || order.userId !== userId) {
    throw new AppError('Order not found', 404);
  }

  return order;
};

export const cancelMyOrder = async (userId, orderId, reason) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order || order.userId !== userId) {
    throw new AppError('Order not found', 404);
  }

  if (!CUSTOMER_CANCELLABLE_STAGES.includes(order.status)) {
    throw new AppError(
      `Order cannot be cancelled at the '${order.status}' stage`,
      400
    );
  }

  const preserveFreeDelivery =
    order.isFirstOrderFreeDelivery &&
    shouldPreserveFreeDeliveryOnCancel(order.status);

  const cancelledOrder = await prisma.$transaction(async (tx) => {
    if (order.stockDeducted) {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    if (preserveFreeDelivery) {
      await tx.user.update({
        where: { id: userId },
        data: { firstOrderFreeDeliveryUsed: false },
      });
    }

    return tx.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        cancelledAtStage: order.status,
        stockDeducted: false,
        statusHistory: {
          create: {
            status: 'CANCELLED',
            note: reason
              ? `Cancelled by customer: ${reason}`
              : 'Cancelled by customer',
            updatedBy: userId,
          },
        },
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
  });

  await notifyAdminsForEvent({
    type: 'CANCELLED_ORDER',
    title: 'Order Cancelled by Customer',
    message: `Order ${cancelledOrder.orderNumber} was cancelled at ${order.status} stage`,
    entityId: cancelledOrder.id,
  });

  return cancelledOrder;
};

export const requestOrderReturn = async (userId, orderId, reason) => {
  if (!reason || reason.trim() === '') {
    throw new AppError('Return reason is required', 400);
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { returnRequest: true },
  });

  if (!order || order.userId !== userId) {
    throw new AppError('Order not found', 404);
  }

  if (order.status !== 'DELIVERED' || !order.deliveredAt) {
    throw new AppError('Only delivered orders can be requested for return', 400);
  }

  if (order.returnRequest) {
    throw new AppError('A return request already exists for this order', 400);
  }

  const timeSinceDelivery = Date.now() - new Date(order.deliveredAt).getTime();
  if (timeSinceDelivery > THREE_DAYS_MS) {
    throw new AppError(
      'Return window expired. Return requests must be made within 3 days after delivery.',
      400
    );
  }

  return prisma.returnRequest.create({
    data: {
      orderId,
      userId,
      reason: reason.trim(),
      status: 'PENDING',
    },
  });
};

// ==========================================
// ADMIN ORDER SERVICES
// ==========================================

export const getAdminOrders = async (query) => {
  const {
    search,
    status,
    paymentStatus,
    paymentMethod,
    startDate,
    endDate,
    page = 1,
    limit = 15,
  } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};

  if (status && ALL_ORDER_STATUSES.includes(status)) {
    where.status = status;
  }

  if (paymentStatus && ['UNPAID', 'PAID'].includes(paymentStatus)) {
    where.paymentStatus = paymentStatus;
  }

  if (paymentMethod && ['COD', 'STRIPE'].includes(String(paymentMethod).toUpperCase())) {
    where.paymentMethod = String(paymentMethod).toUpperCase();
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  if (search) {
    const term = search.trim();
    where.OR = [
      { orderNumber: { contains: term, mode: 'insensitive' } },
      { id: { contains: term, mode: 'insensitive' } },
      { user: { name: { contains: term, mode: 'insensitive' } } },
      { user: { email: { contains: term, mode: 'insensitive' } } },
      { user: { phone: { contains: term, mode: 'insensitive' } } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        items: true,
        returnRequest: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    orders,
  };
};

export const getAdminOrderById = async (orderId) => {
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id: orderId }, { orderNumber: orderId }],
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          firstOrderFreeDeliveryUsed: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              slug: true,
              stock: true,
              images: {
                where: { isPrimary: true },
                take: 1,
                select: { url: true },
              },
            },
          },
        },
      },
      statusHistory: { orderBy: { createdAt: 'asc' } },
      returnRequest: true,
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  return order;
};

export const updateOrderStatus = async (adminId, orderId, payload) => {
  const { status: newStatus, note, paymentCollected = true } = payload;

  if (!newStatus || !ALL_ORDER_STATUSES.includes(newStatus)) {
    throw new AppError(
      `Invalid status. Must be one of: ${ALL_ORDER_STATUSES.join(', ')}`,
      400
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.status === 'CANCELLED' || order.status === 'RETURNED') {
    throw new AppError(
      `Cannot update status of an order that is already ${order.status}`,
      400
    );
  }

  if (order.status === newStatus) {
    throw new AppError(`Order is already in '${newStatus}' status`, 400);
  }

  // Stripe unpaid orders cannot be confirmed/fulfilled until payment succeeds
  if (
    order.paymentMethod === 'STRIPE' &&
    order.paymentStatus !== 'PAID' &&
    newStatus !== 'CANCELLED'
  ) {
    throw new AppError(
      'This Stripe order is unpaid. Customer must complete payment before the order can be confirmed or advanced.',
      400
    );
  }

  const updatedOrder = await prisma.$transaction(async (tx) => {
    let stockDeducted = order.stockDeducted;
    let paymentStatus = order.paymentStatus;
    let deliveredAt = order.deliveredAt;
    let cancelledAtStage = order.cancelledAtStage;

    // Atomic stock deduction when reaching CONFIRMED or subsequent fulfillment stages
    if (STOCK_DEDUCTION_STAGES.includes(newStatus) && !order.stockDeducted) {
      for (const item of order.items) {
        const result = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
            isOutOfStockManual: false,
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (result.count === 0) {
          throw new AppError(
            `Insufficient stock or product unavailable for "${item.productName}"`,
            400
          );
        }
      }
      stockDeducted = true;
    }

    // Cancellation handling: restore stock and check first-order benefit
    if (newStatus === 'CANCELLED') {
      if (order.stockDeducted) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
        stockDeducted = false;
      }

      cancelledAtStage = order.status;

      if (
        order.isFirstOrderFreeDelivery &&
        shouldPreserveFreeDeliveryOnCancel(order.status)
      ) {
        await tx.user.update({
          where: { id: order.userId },
          data: { firstOrderFreeDeliveryUsed: false },
        });
      }
    }

    // COD: mark Paid when delivered and cash is collected.
    // Stripe orders should already be PAID before fulfillment.
    if (newStatus === 'DELIVERED') {
      deliveredAt = new Date();
      if (order.paymentMethod === 'COD' && paymentCollected) {
        paymentStatus = 'PAID';
      }
    }

    return tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        stockDeducted,
        paymentStatus,
        deliveredAt,
        cancelledAtStage,
        statusHistory: {
          create: {
            status: newStatus,
            note: note || `Order status updated to ${newStatus} by Admin`,
            updatedBy: adminId,
          },
        },
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
  });

  if (newStatus === 'CANCELLED') {
    await notifyAdminsForEvent({
      type: 'CANCELLED_ORDER',
      title: 'Order Cancelled',
      message: `Order ${updatedOrder.orderNumber} has been cancelled`,
      entityId: updatedOrder.id,
    });
  }

  await notifyCustomer({
    recipientId: order.userId,
    type: 'ORDER_STATUS_UPDATE',
    title: 'Order Status Updated',
    message: `Your order ${updatedOrder.orderNumber} is now ${newStatus}`,
    entityId: updatedOrder.id,
  });

  return updatedOrder;
};

export const updateOrderPaymentStatus = async (adminId, orderId, paymentStatus) => {
  if (!paymentStatus || !['UNPAID', 'PAID'].includes(paymentStatus)) {
    throw new AppError('paymentStatus must be either UNPAID or PAID', 400);
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  return prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus,
      statusHistory: {
        create: {
          status: order.status,
          note: `Payment status updated to ${paymentStatus} by Admin`,
          updatedBy: adminId,
        },
      },
    },
  });
};

export const getAdminReturnRequests = async (query) => {
  const { status, page = 1, limit = 15 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};
  if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
    where.status = status;
  }

  const [returns, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        order: {
          select: {
            id: true,
            orderNumber: true,
            finalOrderAmount: true,
            status: true,
            deliveredAt: true,
            items: true,
          },
        },
      },
    }),
    prisma.returnRequest.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    returns,
  };
};

export const processReturnRequest = async (adminId, returnId, payload) => {
  const { status, adminNote, refundAmount } = payload;

  if (!status || !['APPROVED', 'REJECTED'].includes(status)) {
    throw new AppError('Return status must be either APPROVED or REJECTED', 400);
  }

  const returnReq = await prisma.returnRequest.findUnique({
    where: { id: returnId },
    include: { order: true },
  });

  if (!returnReq) {
    throw new AppError('Return request not found', 404);
  }

  if (returnReq.status !== 'PENDING') {
    throw new AppError(
      `Return request has already been ${returnReq.status}`,
      400
    );
  }

  // Note: Stock is NOT automatically restocked upon return; Admin updates stock manually if applicable.
  return prisma.$transaction(async (tx) => {
    const updatedReturn = await tx.returnRequest.update({
      where: { id: returnId },
      data: {
        status,
        adminNote: adminNote ? adminNote.trim() : null,
        refundAmount: refundAmount !== undefined ? Number(refundAmount) : null,
      },
    });

    if (status === 'APPROVED') {
      await tx.order.update({
        where: { id: returnReq.orderId },
        data: {
          status: 'RETURNED',
          statusHistory: {
            create: {
              status: 'RETURNED',
              note: adminNote
                ? `Return approved: ${adminNote}`
                : 'Return request approved by Admin',
              updatedBy: adminId,
            },
          },
        },
      });
    }

    return updatedReturn;
  });
};
