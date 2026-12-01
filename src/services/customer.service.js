import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const calculateCustomerStats = (orders) => {
  const totalOrders = orders.length;
  let totalSpent = 0;
  let deliveredOrdersCount = 0;
  let cancelledOrdersCount = 0;
  let returnedOrdersCount = 0;

  for (const order of orders) {
    if (order.status === 'DELIVERED') {
      deliveredOrdersCount += 1;
      const refund = order.returnRequest?.status === 'APPROVED' && order.returnRequest?.refundAmount
        ? Number(order.returnRequest.refundAmount)
        : 0;
      totalSpent += Number(order.finalOrderAmount) - refund;
    } else if (order.status === 'CANCELLED') {
      cancelledOrdersCount += 1;
    } else if (order.status === 'RETURNED') {
      returnedOrdersCount += 1;
    }
  }

  const lastOrderDate = orders.length > 0 ? orders[0].createdAt : null;

  return {
    totalOrders,
    deliveredOrdersCount,
    cancelledOrdersCount,
    returnedOrdersCount,
    totalSpent: Number(totalSpent.toFixed(2)),
    lastOrderDate,
  };
};

export const getAllCustomers = async (query) => {
  const {
    search,
    city,
    freeDeliveryUsed,
    sort = 'newest',
    page = 1,
    limit = 15,
  } = query;

  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {
    role: 'USER',
  };

  if (freeDeliveryUsed !== undefined) {
    where.firstOrderFreeDeliveryUsed = freeDeliveryUsed === 'true';
  }

  if (city) {
    where.addresses = {
      some: {
        city: { contains: city.trim(), mode: 'insensitive' },
      },
    };
  }

  if (search) {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      {
        addresses: {
          some: {
            city: { contains: term, mode: 'insensitive' },
          },
        },
      },
    ];
  }

  let orderBy = { createdAt: 'desc' };
  if (sort === 'oldest') orderBy = { createdAt: 'asc' };
  if (sort === 'name_asc') orderBy = { name: 'asc' };
  if (sort === 'name_desc') orderBy = { name: 'desc' };

  const [customers, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        gender: true,
        firstOrderFreeDeliveryUsed: true,
        createdAt: true,
        addresses: {
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
          select: {
            city: true,
            deliveryArea: true,
            isDefault: true,
          },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            status: true,
            finalOrderAmount: true,
            createdAt: true,
            returnRequest: {
              select: {
                status: true,
                refundAmount: true,
              },
            },
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const formattedCustomers = customers.map((customer) => {
    const stats = calculateCustomerStats(customer.orders);
    const primaryCity = customer.addresses[0]?.city || null;

    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      avatar: customer.avatar,
      gender: customer.gender,
      city: primaryCity,
      firstOrderFreeDeliveryUsed: customer.firstOrderFreeDeliveryUsed,
      totalOrders: stats.totalOrders,
      totalSpent: stats.totalSpent,
      lastOrderDate: stats.lastOrderDate,
      createdAt: customer.createdAt,
    };
  });

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    customers: formattedCustomers,
  };
};

export const getCustomerDetails = async (customerId) => {
  const customer = await prisma.user.findFirst({
    where: {
      id: customerId,
      role: 'USER',
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatar: true,
      gender: true,
      dateOfBirth: true,
      firstOrderFreeDeliveryUsed: true,
      createdAt: true,
      updatedAt: true,
      addresses: {
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      },
      orders: {
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            select: {
              id: true,
              productId: true,
              productName: true,
              quantity: true,
              unitPrice: true,
              discountPercent: true,
              finalUnitPrice: true,
              totalPrice: true,
            },
          },
          returnRequest: true,
        },
      },
      supportTickets: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  const stats = calculateCustomerStats(customer.orders);

  const freeDeliveryOrders = customer.orders
    .filter((o) => o.isFirstOrderFreeDelivery)
    .map((o) => ({
      orderId: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      deliveryArea: o.deliveryArea,
      deliveryDiscount: o.deliveryDiscount,
      cancelledAtStage: o.cancelledAtStage,
      createdAt: o.createdAt,
    }));

  // Collect unique previous delivery locations from past orders
  const locationMap = new Map();
  for (const order of customer.orders) {
    const addr = order.shippingAddress;
    if (addr && typeof addr === 'object') {
      const key = `${addr.streetAddress || ''}|${addr.city || ''}|${addr.deliveryArea || order.deliveryArea}`;
      if (!locationMap.has(key)) {
        locationMap.set(key, {
          streetAddress: addr.streetAddress || null,
          city: addr.city || null,
          deliveryArea: addr.deliveryArea || order.deliveryArea,
          lastUsedAt: order.createdAt,
        });
      }
    }
  }

  return {
    profile: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      avatar: customer.avatar,
      gender: customer.gender,
      dateOfBirth: customer.dateOfBirth,
      createdAt: customer.createdAt,
    },
    stats,
    freeDeliveryUsage: {
      isUsed: customer.firstOrderFreeDeliveryUsed,
      orders: freeDeliveryOrders,
    },
    savedAddresses: customer.addresses,
    previousDeliveryLocations: Array.from(locationMap.values()),
    orderHistory: customer.orders,
    supportTickets: customer.supportTickets,
  };
};
