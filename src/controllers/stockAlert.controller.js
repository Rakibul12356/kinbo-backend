import * as stockAlertService from '../services/stockAlert.service.js';

// @desc    Get customer notified products list
// @route   GET /api/v1/notified-products
export const getNotifiedProducts = async (req, res, next) => {
  try {
    const alerts = await stockAlertService.getNotifiedProducts(req.user.id);

    return res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Subscribe to back-in-stock notification
// @route   POST /api/v1/notified-products/:productId
export const subscribeToStockAlert = async (req, res, next) => {
  try {
    const alert = await stockAlertService.subscribeToStockAlert(
      req.user.id,
      req.params.productId
    );

    return res.status(201).json({
      success: true,
      message: 'You will be notified when this product is back in stock',
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product from notified products list
// @route   DELETE /api/v1/notified-products/:productId
export const unsubscribeFromStockAlert = async (req, res, next) => {
  try {
    await stockAlertService.unsubscribeFromStockAlert(
      req.user.id,
      req.params.productId
    );

    return res.status(200).json({
      success: true,
      message: 'Product removed from your notified list',
    });
  } catch (error) {
    next(error);
  }
};
