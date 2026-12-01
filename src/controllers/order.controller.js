import * as orderService from '../services/order.service.js';

// ==========================================
// CUSTOMER ORDER CONTROLLERS
// ==========================================

// @desc    Place a new order (COD or Stripe)
// @route   POST /api/v1/orders
export const createOrder = async (req, res, next) => {
  try {
    const result = await orderService.createOrder(req.user.id, req.body);

    const message =
      result.payment.method === 'STRIPE'
        ? 'Order created. Complete Stripe payment to confirm the order.'
        : 'Order placed successfully (Cash on Delivery)';

    return res.status(201).json({
      success: true,
      message,
      data: result.order,
      payment: result.payment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in customer orders
// @route   GET /api/v1/orders/my-orders
export const getMyOrders = async (req, res, next) => {
  try {
    const { meta, orders } = await orderService.getMyOrders(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      meta,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order details & timeline
// @route   GET /api/v1/orders/:id
export const getMyOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getCustomerOrderById(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel order by customer (before delivering)
// @route   POST /api/v1/orders/:id/cancel
export const cancelMyOrder = async (req, res, next) => {
  try {
    const order = await orderService.cancelMyOrder(
      req.user.id,
      req.params.id,
      req.body.reason
    );

    return res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request return within 3 days after delivery
// @route   POST /api/v1/orders/:id/return
export const requestOrderReturn = async (req, res, next) => {
  try {
    const returnRequest = await orderService.requestOrderReturn(
      req.user.id,
      req.params.id,
      req.body.reason
    );

    return res.status(201).json({
      success: true,
      message: 'Return request submitted and pending Admin approval',
      data: returnRequest,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN ORDER CONTROLLERS
// ==========================================

// @desc    Get all orders with search, filters, and pagination
// @route   GET /api/v1/admin/orders
export const getAdminOrders = async (req, res, next) => {
  try {
    const { meta, orders } = await orderService.getAdminOrders(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get complete order details for Admin
// @route   GET /api/v1/admin/orders/:id
export const getAdminOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getAdminOrderById(req.params.id);

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status through the 9 stages
// @route   PATCH /api/v1/admin/orders/:id/status
export const updateOrderStatus = async (req, res, next) => {
  try {
    const updatedOrder = await orderService.updateOrderStatus(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${updatedOrder.status}`,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update payment status manually (PAID / UNPAID)
// @route   PATCH /api/v1/admin/orders/:id/payment-status
export const updateOrderPaymentStatus = async (req, res, next) => {
  try {
    const updatedOrder = await orderService.updateOrderPaymentStatus(
      req.user.id,
      req.params.id,
      req.body.paymentStatus
    );

    return res.status(200).json({
      success: true,
      message: `Payment status updated to ${updatedOrder.paymentStatus}`,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all customer return requests
// @route   GET /api/v1/admin/returns
export const getAdminReturnRequests = async (req, res, next) => {
  try {
    const { meta, returns } = await orderService.getAdminReturnRequests(
      req.query
    );

    return res.status(200).json({
      success: true,
      meta,
      data: returns,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject a return request
// @route   PATCH /api/v1/admin/returns/:id
export const processReturnRequest = async (req, res, next) => {
  try {
    const result = await orderService.processReturnRequest(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: `Return request ${result.status.toLowerCase()}`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
