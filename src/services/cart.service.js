import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const CART_INCLUDE = {
  items: {
    orderBy: { createdAt: 'asc' },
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
  },
};

const formatCartResponse = (cart) => {
  if (!cart) {
    return {
      id: null,
      items: [],
      totalItems: 0,
      subtotal: 0,
    };
  }

  let subtotal = 0;
  let totalItems = 0;

  const formattedItems = cart.items.map((item) => {
    const unitPrice = Number(item.product.finalPrice);
    const itemTotal = Number((unitPrice * item.quantity).toFixed(2));
    const isOutOfStock =
      item.product.stock <= 0 || item.product.isOutOfStockManual;
    const exceedsStock = item.quantity > item.product.stock;

    subtotal += itemTotal;
    totalItems += item.quantity;

    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      itemTotal,
      isOutOfStock,
      exceedsStock,
      product: {
        ...item.product,
        primaryImage: item.product.images[0]?.url || null,
      },
    };
  });

  return {
    id: cart.id,
    items: formattedItems,
    totalItems,
    subtotal: Number(subtotal.toFixed(2)),
  };
};

export const getCart = async (userId) => {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: CART_INCLUDE,
  });

  return formatCartResponse(cart);
};

export const addToCart = async (userId, { productId, quantity = 1 }) => {
  const parsedQty = Number(quantity);
  if (!productId || isNaN(parsedQty) || parsedQty < 1) {
    throw new AppError('Valid productId and quantity (>= 1) are required', 400);
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product || !product.isActive || product.deletedAt) {
    throw new AppError('Product not found', 404);
  }

  if (product.isOutOfStockManual || product.stock <= 0) {
    throw new AppError('This product is currently out of stock', 400);
  }

  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }

  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
  });

  const newQuantity = existingItem ? existingItem.quantity + parsedQty : parsedQty;

  if (newQuantity > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) available in stock`,
      400
    );
  }

  await prisma.cartItem.upsert({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
    update: { quantity: newQuantity },
    create: {
      cartId: cart.id,
      productId,
      quantity: newQuantity,
    },
  });

  return getCart(userId);
};

export const updateCartItemQuantity = async (userId, itemId, quantity) => {
  const parsedQty = Number(quantity);
  if (isNaN(parsedQty) || parsedQty < 1) {
    throw new AppError('Quantity must be at least 1', 400);
  }

  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: true,
      product: true,
    },
  });

  if (!cartItem || cartItem.cart.userId !== userId) {
    throw new AppError('Cart item not found', 404);
  }

  if (cartItem.product.isOutOfStockManual || cartItem.product.stock <= 0) {
    throw new AppError('This product is currently out of stock', 400);
  }

  if (parsedQty > cartItem.product.stock) {
    throw new AppError(
      `Only ${cartItem.product.stock} unit(s) available in stock`,
      400
    );
  }

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity: parsedQty },
  });

  return getCart(userId);
};

export const removeCartItem = async (userId, itemId) => {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true },
  });

  if (!cartItem || cartItem.cart.userId !== userId) {
    throw new AppError('Cart item not found', 404);
  }

  await prisma.cartItem.delete({ where: { id: itemId } });

  return getCart(userId);
};

export const clearCart = async (userId) => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  return getCart(userId);
};
