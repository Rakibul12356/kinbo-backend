import express from 'express';
import {
  createOrder,
  getMyOrders,
  getMyOrderById,
  cancelMyOrder,
  requestOrderReturn,
  getAdminOrders,
  getAdminOrderById,
  updateOrderStatus,
  updateOrderPaymentStatus,
  getAdminReturnRequests,
  processReturnRequest,
} from '../controllers/order.controller.js';
import {
  startStripeCheckout,
  confirmStripePayment,
} from '../controllers/payment.controller.js';
import {
  protect,
  adminOnly,
  customerOnly,
} from '../middlewares/auth.middleware.js';

const router = express.Router();

// Customer Order Routes
router.post('/orders', protect, customerOnly, createOrder);
router.get('/orders/my-orders', protect, customerOnly, getMyOrders);
router.get('/orders/:id', protect, customerOnly, getMyOrderById);
router.post('/orders/:id/cancel', protect, customerOnly, cancelMyOrder);
router.post('/orders/:id/return', protect, customerOnly, requestOrderReturn);
router.post('/orders/:id/pay/stripe', protect, customerOnly, startStripeCheckout);
router.post('/orders/:id/stripe/confirm', protect, customerOnly, confirmStripePayment);

// Admin Order Management Routes
router.get('/admin/orders', protect, adminOnly, getAdminOrders);
router.get('/admin/orders/:id', protect, adminOnly, getAdminOrderById);
router.patch('/admin/orders/:id/status', protect, adminOnly, updateOrderStatus);
router.patch(
  '/admin/orders/:id/payment-status',
  protect,
  adminOnly,
  updateOrderPaymentStatus
);

// Admin Return Management Routes
router.get('/admin/returns', protect, adminOnly, getAdminReturnRequests);
router.patch('/admin/returns/:id', protect, adminOnly, processReturnRequest);

export default router;
