import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { calculateDeliveryCharge } from './delivery.service.js';

export const calculateCheckoutSummary = async (userId, payload) => {
  const { addressId, deliveryArea: requestedArea, items: requestedItems } = payload;

  // 1. Determine deliveryArea from addressId or explicit selection
  let resolvedDeliveryArea = requestedArea;
  let selectedAddress = null;

  if (addressId) {
    selectedAddress = await prisma.address.findUnique({
      where: { id: addressId },
    });

    if (!selectedAddress || selectedAddress.userId !== userId) {
      throw new AppError('Delivery address not found', 404);
    }

    resolvedDeliveryArea = selectedAddress.deliveryArea;
  }

  if (!resolvedDeliveryArea) {
    throw new AppError(
      'Please provide either addressId or deliveryArea (INSIDE_DHAKA / OUTSIDE_DHAKA)',
      400
    );
  }

  // 2. Resolve items from payload or customer's active cart
  let rawItems = [];

  if (Array.isArray(requestedItems) && requestedItems.length > 0) {
    rawItems = requestedItems;
  } else {
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart || cart.items.length === 0) {
      throw new AppError('Your cart is empty and no items were provided', 400);
    }

    rawItems = cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));
  }

  // 3. Validate products, stock, and calculate server-side totals
  const productIds = rawItems.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: {
      images: {
        where: { isPrimary: true },
        take: 1,
        select: { url: true },
      },
    },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));

  let totalRegularPrice = 0;
  let subtotal = 0;
  const lineItems = [];

  for (const item of rawItems) {
    const qty = Number(item.quantity);
    if (!item.productId || isNaN(qty) || qty < 1) {
      throw new AppError('Each item must have a valid productId and quantity >= 1', 400);
    }

    const product = productMap.get(item.productId);
    if (!product || !product.isActive || product.deletedAt) {
      throw new AppError(`Product not found: ${item.productId}`, 404);
    }

    if (product.isOutOfStockManual || product.stock <= 0) {
      throw new AppError(`Product "${product.name}" is out of stock`, 400);
    }

    if (qty > product.stock) {
      throw new AppError(
        `Only ${product.stock} unit(s) available for "${product.name}"`,
        400
      );
    }

    const regularPrice = Number(product.price);
    const unitFinalPrice = Number(product.finalPrice);
    const lineRegularTotal = Number((regularPrice * qty).toFixed(2));
    const lineFinalTotal = Number((unitFinalPrice * qty).toFixed(2));

    totalRegularPrice += lineRegularTotal;
    subtotal += lineFinalTotal;

    lineItems.push({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      primaryImage: product.images[0]?.url || null,
      quantity: qty,
      price: regularPrice,
      discountPercent: product.discountPercent || 0,
      finalPrice: unitFinalPrice,
      itemTotal: lineFinalTotal,
    });
  }

  const productDiscountAmount = Number((totalRegularPrice - subtotal).toFixed(2));

  // 4. Calculate delivery charge & first-order free delivery benefit
  const delivery = await calculateDeliveryCharge(userId, resolvedDeliveryArea);

  const finalOrderAmount = Number(
    (subtotal + delivery.finalDeliveryCharge).toFixed(2)
  );

  return {
    items: lineItems,
    selectedAddress,
    paymentMethod: 'COD',
    pricing: {
      totalProductPrice: Number(totalRegularPrice.toFixed(2)),
      productDiscountAmount,
      subtotal: Number(subtotal.toFixed(2)),
      deliveryArea: delivery.deliveryArea,
      regularDeliveryCharge: delivery.regularDeliveryCharge,
      deliveryDiscount: delivery.deliveryDiscount,
      finalDeliveryCharge: delivery.finalDeliveryCharge,
      isFirstOrderFreeDelivery: delivery.isFirstOrderFreeDelivery,
      finalOrderAmount,
    },
  };
};
