import * as checkoutService from '../services/checkout.service.js';
import * as deliveryService from '../services/delivery.service.js';

// @desc    Get fixed delivery charge rates
// @route   GET /api/v1/checkout/delivery-rates
export const getDeliveryRates = (req, res) => {
  const rates = deliveryService.getDeliveryRates();

  return res.status(200).json({
    success: true,
    data: rates,
  });
};

// @desc    Calculate checkout summary with backend-validated delivery charges
// @route   POST /api/v1/checkout/calculate-summary
export const calculateSummary = async (req, res, next) => {
  try {
    const summary = await checkoutService.calculateCheckoutSummary(
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};
