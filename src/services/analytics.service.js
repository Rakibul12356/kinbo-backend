import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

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

const VALID_FILTERS = ['7d', '1m', '3m', '6m', '12m'];

const getFilterStartDate = (filter = '7d') => {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  switch (filter) {
    case '7d':
      start.setDate(start.getDate() - 6);
      break;
    case '1m':
      start.setMonth(start.getMonth() - 1);
      break;
    case '3m':
      start.setMonth(start.getMonth() - 3);
      break;
    case '6m':
      start.setMonth(start.getMonth() - 6);
      break;
    case '12m':
      start.setFullYear(start.getFullYear() - 1);
      break;
    default:
      throw new AppError(
        `Invalid filter. Must be one of: ${VALID_FILTERS.join(', ')}`,
        400
      );
  }

  return start;
};

const calculateOrderNetRevenue = (order) => {
  if (order.status !== 'DELIVERED') return 0;

  let refundTotal = 0;
  if (
    order.returnRequest?.status === 'APPROVED' &&
    order.returnRequest?.refundAmount
  ) {
    refundTotal += Number(order.returnRequest.refundAmount);
  }

  if (Array.isArray(order.supportTickets)) {
    for (const ticket of order.supportTickets) {
      if (ticket.refundIssued && ticket.refundAmount) {
        refundTotal += Number(ticket.refundAmount);
      }
    }
  }

  const net = Number(order.finalOrderAmount) - refundTotal;
  return net > 0 ? net : 0;
};

const formatDateKey = (date, useMonthlyBucket) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  if (useMonthlyBucket) {
    return `${year}-${month}`;
  }
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const buildEmptySeriesMap = (startDate, useMonthlyBucket) => {
  const map = new Map();
  const cursor = new Date(startDate);
  const today = new Date();

  if (useMonthlyBucket) {
    cursor.setDate(1);
    while (
      cursor.getFullYear() < today.getFullYear() ||
      (cursor.getFullYear() === today.getFullYear() &&
        cursor.getMonth() <= today.getMonth())
    ) {
      map.set(formatDateKey(cursor, true), 0);
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    while (cursor <= today) {
      map.set(formatDateKey(cursor, false), 0);
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return map;
};

export const getOverviewAnalytics = async () => {
  const sevenDaysAgo = getFilterStartDate('7d');

  const [
    deliveredOrders,
    totalCustomers,
    newCustomers7d,
    totalReturnRequests,
    returnRequests7d,
    recentOrders,
    recentReturnOrders,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { status: 'DELIVERED' },
      select: {
        id: true,
        finalOrderAmount: true,
        deliveredAt: true,
        createdAt: true,
        returnRequest: {
          select: { status: true, refundAmount: true },
        },
        supportTickets: {
          where: { refundIssued: true },
          select: { refundIssued: true, refundAmount: true },
        },
      },
    }),
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.user.count({
      where: { role: 'USER', createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.returnRequest.count(),
    prisma.returnRequest.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        finalOrderAmount: true,
        finalDeliveryCharge: true,
        isFirstOrderFreeDelivery: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    }),
    prisma.returnRequest.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        order: {
          select: {
            id: true,
            orderNumber: true,
            finalOrderAmount: true,
            status: true,
          },
        },
      },
    }),
  ]);

  let totalRevenue = 0;
  let revenueLast7Days = 0;
  let salesLast7Days = 0;

  for (const order of deliveredOrders) {
    const net = calculateOrderNetRevenue(order);
    totalRevenue += net;

    const refDate = order.deliveredAt || order.createdAt;
    if (refDate >= sevenDaysAgo) {
      salesLast7Days += 1;
      revenueLast7Days += net;
    }
  }

  return {
    kpis: {
      totalSales: {
        total: deliveredOrders.length,
        last7Days: salesLast7Days,
      },
      totalRevenue: {
        total: Number(totalRevenue.toFixed(2)),
        last7Days: Number(revenueLast7Days.toFixed(2)),
      },
      newCustomers: {
        total: totalCustomers,
        last7Days: newCustomers7d,
      },
      returnOrders: {
        total: totalReturnRequests,
        last7Days: returnRequests7d,
      },
    },
    recentOrders,
    recentReturnOrders,
  };
};

export const getChartAnalytics = async (filter = '7d') => {
  const startDate = getFilterStartDate(filter);
  const useMonthlyBucket = ['3m', '6m', '12m'].includes(filter);

  const [deliveredOrders, newCustomers, returnRequests] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: 'DELIVERED',
        createdAt: { gte: startDate },
      },
      select: {
        finalOrderAmount: true,
        deliveredAt: true,
        createdAt: true,
        returnRequest: { select: { status: true, refundAmount: true } },
        supportTickets: {
          where: { refundIssued: true },
          select: { refundIssued: true, refundAmount: true },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        role: 'USER',
        createdAt: { gte: startDate },
      },
      select: { createdAt: true },
    }),
    prisma.returnRequest.findMany({
      where: {
        createdAt: { gte: startDate },
      },
      select: { createdAt: true },
    }),
  ]);

  const salesMap = buildEmptySeriesMap(startDate, useMonthlyBucket);
  const revenueMap = buildEmptySeriesMap(startDate, useMonthlyBucket);
  const customersMap = buildEmptySeriesMap(startDate, useMonthlyBucket);
  const returnsMap = buildEmptySeriesMap(startDate, useMonthlyBucket);

  for (const order of deliveredOrders) {
    const key = formatDateKey(
      order.deliveredAt || order.createdAt,
      useMonthlyBucket
    );
    if (salesMap.has(key)) {
      salesMap.set(key, salesMap.get(key) + 1);
      revenueMap.set(
        key,
        Number((revenueMap.get(key) + calculateOrderNetRevenue(order)).toFixed(2))
      );
    }
  }

  for (const user of newCustomers) {
    const key = formatDateKey(user.createdAt, useMonthlyBucket);
    if (customersMap.has(key)) {
      customersMap.set(key, customersMap.get(key) + 1);
    }
  }

  for (const ret of returnRequests) {
    const key = formatDateKey(ret.createdAt, useMonthlyBucket);
    if (returnsMap.has(key)) {
      returnsMap.set(key, returnsMap.get(key) + 1);
    }
  }

  const toChartArray = (map) =>
    Array.from(map.entries()).map(([label, value]) => ({ label, value }));

  return {
    filter,
    granularity: useMonthlyBucket ? 'monthly' : 'daily',
    salesChart: toChartArray(salesMap),
    revenueChart: toChartArray(revenueMap),
    newCustomersChart: toChartArray(customersMap),
    returnOrdersChart: toChartArray(returnsMap),
  };
};

export const getReportsAnalytics = async (filter = 'all') => {
  const dateWhere =
    filter && filter !== 'all' ? { createdAt: { gte: getFilterStartDate(filter) } } : {};

  const [orders, statusGroups, openTicketsCount, ticketGroups] =
    await Promise.all([
      prisma.order.findMany({
        where: {
          ...dateWhere,
          status: 'DELIVERED',
        },
        select: {
          id: true,
          status: true,
          finalOrderAmount: true,
          shippingAddress: true,
          items: {
            select: {
              productId: true,
              productName: true,
              quantity: true,
              totalPrice: true,
            },
          },
          returnRequest: {
            select: { status: true, refundAmount: true },
          },
          supportTickets: {
            where: { refundIssued: true },
            select: { refundIssued: true, refundAmount: true },
          },
        },
      }),
      prisma.order.groupBy({
        by: ['status'],
        where: dateWhere,
        _count: { status: true },
      }),
      prisma.supportTicket.count({
        where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
      prisma.supportTicket.groupBy({
        by: ['status', 'type'],
        _count: { id: true },
      }),
    ]);

  const ordersByStatus = {};
  for (const status of ALL_ORDER_STATUSES) {
    ordersByStatus[status] = 0;
  }
  for (const group of statusGroups) {
    ordersByStatus[group.status] = group._count.status;
  }

  let totalRevenue = 0;
  let totalUnitsSold = 0;
  const productStatsMap = new Map();
  const cityStatsMap = new Map();

  for (const order of orders) {
    const netOrderRevenue = calculateOrderNetRevenue(order);
    totalRevenue += netOrderRevenue;

    // Aggregate top products
    for (const item of order.items) {
      totalUnitsSold += item.quantity;
      const prev = productStatsMap.get(item.productId) || {
        productId: item.productId,
        productName: item.productName,
        unitsSold: 0,
        revenue: 0,
      };
      prev.unitsSold += item.quantity;
      prev.revenue = Number((prev.revenue + Number(item.totalPrice)).toFixed(2));
      productStatsMap.set(item.productId, prev);
    }

    // Aggregate top cities
    const cityName =
      order.shippingAddress &&
      typeof order.shippingAddress === 'object' &&
      order.shippingAddress.city
        ? order.shippingAddress.city.trim()
        : 'Unknown';

    const cityPrev = cityStatsMap.get(cityName) || {
      city: cityName,
      orderCount: 0,
      revenue: 0,
    };
    cityPrev.orderCount += 1;
    cityPrev.revenue = Number((cityPrev.revenue + netOrderRevenue).toFixed(2));
    cityStatsMap.set(cityName, cityPrev);
  }

  const deliveredCount = orders.length;
  const averageOrderValue =
    deliveredCount > 0
      ? Number((totalRevenue / deliveredCount).toFixed(2))
      : 0;

  const topProducts = Array.from(productStatsMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 10);

  const topSalesCities = Array.from(cityStatsMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  let supportTotal = 0;
  let supportOpen = 0;
  let supportInProgress = 0;
  let supportResolved = 0;
  let complaintsTotal = 0;

  for (const grp of ticketGroups) {
    const count = grp._count.id;
    supportTotal += count;
    if (grp.status === 'OPEN') supportOpen += count;
    if (grp.status === 'IN_PROGRESS') supportInProgress += count;
    if (grp.status === 'RESOLVED') supportResolved += count;
    if (grp.type === 'COMPLAINT') complaintsTotal += count;
  }

  return {
    filter,
    kpis: {
      revenue: Number(totalRevenue.toFixed(2)),
      sales: deliveredCount,
      unitsSold: totalUnitsSold,
      averageOrderValue,
      returnsAndCancellations: {
        returnedCount: ordersByStatus.RETURNED,
        cancelledCount: ordersByStatus.CANCELLED,
        totalCount: ordersByStatus.RETURNED + ordersByStatus.CANCELLED,
      },
      openTickets: openTicketsCount,
    },
    ordersByStatus,
    topProducts,
    topSalesCities,
    supportSummary: {
      all: supportTotal,
      open: supportOpen,
      inProgress: supportInProgress,
      resolved: supportResolved,
      complaints: complaintsTotal,
    },
  };
};
