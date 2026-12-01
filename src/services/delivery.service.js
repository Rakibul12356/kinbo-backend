import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

export const DELIVERY_RATES = {
  INSIDE_DHAKA: 70,
  OUTSIDE_DHAKA: 120,
};

// Stages where cancelling an eligible first order preserves the free delivery benefit
export const PRESERVABLE_CANCELLATION_STAGES = [
  'PENDING',
  'PROCESSING',
  'CONFIRMED',
  'PACKING',
];

export const getDeliveryRates = () => {
  return [
    {
      area: 'INSIDE_DHAKA',
      label: 'Inside Dhaka',
      charge: DELIVERY_RATES.INSIDE_DHAKA,
    },
    {
      area: 'OUTSIDE_DHAKA',
      label: 'Outside Dhaka',
      charge: DELIVERY_RATES.OUTSIDE_DHAKA,
    },
  ];
};

export const calculateDeliveryCharge = async (userId, deliveryArea) => {
  if (!deliveryArea || !DELIVERY_RATES[deliveryArea]) {
    throw new AppError(
      'Valid deliveryArea is required (INSIDE_DHAKA or OUTSIDE_DHAKA)',
      400
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstOrderFreeDeliveryUsed: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const regularDeliveryCharge = DELIVERY_RATES[deliveryArea];
  const isFirstOrderFreeDelivery = !user.firstOrderFreeDeliveryUsed;
  const deliveryDiscount = isFirstOrderFreeDelivery ? regularDeliveryCharge : 0;
  const finalDeliveryCharge = regularDeliveryCharge - deliveryDiscount;

  return {
    deliveryArea,
    regularDeliveryCharge,
    deliveryDiscount,
    finalDeliveryCharge,
    isFirstOrderFreeDelivery,
  };
};

export const shouldPreserveFreeDeliveryOnCancel = (orderStatus) => {
  return PRESERVABLE_CANCELLATION_STAGES.includes(orderStatus);
};
