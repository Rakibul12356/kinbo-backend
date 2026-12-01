import prisma from '../config/prisma.js';
import stripe from '../config/stripe.js';
import { AppError } from '../utils/AppError.js';

const toStripeAmount = (amount) => Math.round(Number(amount) * 100);

const buildRedirectUrl = (template, orderId) => {
  const fallbackBase = process.env.CLIENT_URL || 'https://kinbofrontend.vercel.app';
  const raw =
    template ||
    `${fallbackBase}/payment/success?orderId={ORDER_ID}&session_id={CHECKOUT_SESSION_ID}`;

  return raw.replaceAll('{ORDER_ID}', orderId);
};

const buildCancelUrl = (template, orderId) => {
  const fallbackBase = process.env.CLIENT_URL || 'https://kinbofrontend.vercel.app';
  const raw = template || `${fallbackBase}/payment/cancel?orderId={ORDER_ID}`;
  return raw.replaceAll('{ORDER_ID}', orderId);
};

export const createCheckoutSessionForOrder = async (order) => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new AppError('Stripe is not configured on the server', 500);
  }

  if (order.paymentMethod !== 'STRIPE') {
    throw new AppError('Checkout session is only available for STRIPE orders', 400);
  }

  if (order.paymentStatus === 'PAID') {
    throw new AppError('Order is already paid', 400);
  }

  if (order.status === 'CANCELLED' || order.status === 'RETURNED') {
    throw new AppError(`Cannot pay for an order that is ${order.status}`, 400);
  }

  const successUrl = buildRedirectUrl(process.env.STRIPE_SUCCESS_URL, order.id);
  const cancelUrl = buildCancelUrl(process.env.STRIPE_CANCEL_URL, order.id);

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    allowed_payment_method_types: ['card'],
    customer_email: order.shippingAddress?.email || undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'bdt',
          unit_amount: toStripeAmount(order.finalOrderAmount),
          product_data: {
            name: `Kinbo Order ${order.orderNumber}`,
            description: `Payment for order ${order.orderNumber}`,
          },
        },
      },
    ],
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  const updatedOrder = await prisma.order.update({
    where: { id: order.id },
    data: {
      stripeCheckoutSessionId: session.id,
    },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });

  return {
    order: updatedOrder,
    checkoutUrl: session.url,
    sessionId: session.id,
  };
};

export const markOrderPaidFromStripe = async ({
  orderId,
  sessionId,
  paymentIntentId,
}) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.paymentStatus === 'PAID') {
    return order;
  }

  return prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus: 'PAID',
      paidAt: new Date(),
      stripeCheckoutSessionId: sessionId || order.stripeCheckoutSessionId,
      stripePaymentIntentId: paymentIntentId || order.stripePaymentIntentId,
      statusHistory: {
        create: {
          status: order.status,
          note: 'Stripe payment completed. Order is ready for admin confirmation.',
          updatedBy: order.userId,
        },
      },
    },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });
};

export const confirmCheckoutSessionForCustomer = async (userId, orderId, sessionId) => {
  if (!sessionId) {
    throw new AppError('sessionId is required', 400);
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });

  if (!order || order.userId !== userId) {
    throw new AppError('Order not found', 404);
  }

  if (order.paymentMethod !== 'STRIPE') {
    throw new AppError('This order is not a Stripe payment order', 400);
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.metadata?.orderId && session.metadata.orderId !== orderId) {
    throw new AppError('Checkout session does not belong to this order', 400);
  }

  if (
    order.stripeCheckoutSessionId &&
    order.stripeCheckoutSessionId !== sessionId
  ) {
    throw new AppError('Checkout session mismatch for this order', 400);
  }

  if (session.payment_status !== 'paid') {
    throw new AppError(
      `Payment not completed yet. Current Stripe status: ${session.payment_status}`,
      400
    );
  }

  const paymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id || null;

  return markOrderPaidFromStripe({
    orderId,
    sessionId: session.id,
    paymentIntentId,
  });
};

export const handleStripeWebhookEvent = async (event) => {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const orderId = session.metadata?.orderId;

      if (!orderId) {
        console.warn('Stripe webhook missing orderId metadata', session.id);
        return { handled: false, reason: 'missing_order_id' };
      }

      if (session.payment_status !== 'paid') {
        return { handled: false, reason: 'not_paid' };
      }

      const paymentIntentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id || null;

      const order = await markOrderPaidFromStripe({
        orderId,
        sessionId: session.id,
        paymentIntentId,
      });

      return { handled: true, orderId: order.id, orderNumber: order.orderNumber };
    }

    default:
      return { handled: false, reason: 'ignored_event', type: event.type };
  }
};

export const constructStripeEvent = (rawBody, signature) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new AppError(
      'STRIPE_WEBHOOK_SECRET is not configured. Set it after creating a Stripe webhook endpoint.',
      500
    );
  }

  if (!signature) {
    throw new AppError('Missing Stripe-Signature header', 400);
  }

  try {
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    throw new AppError(`Webhook signature verification failed: ${error.message}`, 400);
  }
};
