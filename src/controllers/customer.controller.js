import * as customerService from '../services/customer.service.js';

// @desc    Get all registered customers with aggregated stats, search & filters (Admin only)
// @route   GET /api/v1/admin/customers
export const getAllCustomers = async (req, res, next) => {
  try {
    const { meta, customers } = await customerService.getAllCustomers(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed customer dossier (Admin only)
// @route   GET /api/v1/admin/customers/:id
export const getCustomerDetails = async (req, res, next) => {
  try {
    const details = await customerService.getCustomerDetails(req.params.id);

    return res.status(200).json({
      success: true,
      data: details,
    });
  } catch (error) {
    next(error);
  }
};
