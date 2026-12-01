import * as paymentService from '../services/payment.service.js';
import * as orderService from '../services/order.service.js';

// @desc    Restart Stripe Checkout for an unpaid STRIPE order
// @route   POST /api/v1/orders/:id/pay/stripe
export const startStripeCheckout = async (req, res, next) => {
  try {
    const result = await orderService.startStripePaymentForOrder(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: 'Stripe Checkout Session created. Redirect the customer to checkoutUrl.',
      data: result.order,
      payment: result.payment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm Stripe payment after success redirect (useful before webhook is set up)
// @route   POST /api/v1/orders/:id/stripe/confirm
export const confirmStripePayment = async (req, res, next) => {
  try {
    const order = await paymentService.confirmCheckoutSessionForCustomer(
      req.user.id,
      req.params.id,
      req.body.sessionId
    );

    return res.status(200).json({
      success: true,
      message: 'Stripe payment confirmed. Order is paid and ready for admin processing.',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Stripe webhook receiver (source of truth for payment success)
// @route   POST /api/v1/payments/stripe/webhook
export const stripeWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['stripe-signature'];
    const event = paymentService.constructStripeEvent(req.body, signature);
    const result = await paymentService.handleStripeWebhookEvent(event);

    return res.status(200).json({ received: true, ...result });
  } catch (error) {
    next(error);
  }
};
