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

    // Flatten pricing fields for frontend/docs compatibility
    // while keeping nested `pricing` for newer clients.
    return res.status(200).json({
      success: true,
      data: {
        ...summary,
        totalProductPrice: summary.pricing.totalProductPrice,
        discountAmount: summary.pricing.productDiscountAmount,
        productDiscountAmount: summary.pricing.productDiscountAmount,
        subtotal: summary.pricing.subtotal,
        deliveryArea: summary.pricing.deliveryArea,
        regularDeliveryCharge: summary.pricing.regularDeliveryCharge,
        deliveryDiscount: summary.pricing.deliveryDiscount,
        finalDeliveryCharge: summary.pricing.finalDeliveryCharge,
        isFirstOrderFreeDelivery: summary.pricing.isFirstOrderFreeDelivery,
        finalOrderAmount: summary.pricing.finalOrderAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};
