import * as addressService from '../services/address.service.js';

// @desc    Get customer saved addresses
// @route   GET /api/v1/addresses
export const getAddresses = async (req, res, next) => {
  try {
    const addresses = await addressService.getUserAddresses(req.user.id);

    return res.status(200).json({
      success: true,
      count: addresses.length,
      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add new delivery address
// @route   POST /api/v1/addresses
export const createAddress = async (req, res, next) => {
  try {
    const address = await addressService.createAddress(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      message: 'Address added successfully',
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Edit saved delivery address
// @route   PUT /api/v1/addresses/:id
export const updateAddress = async (req, res, next) => {
  try {
    const updated = await addressService.updateAddress(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Set an address as default
// @route   PATCH /api/v1/addresses/:id/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    const updated = await addressService.setDefaultAddress(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: 'Default address updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete delivery address
// @route   DELETE /api/v1/addresses/:id
export const deleteAddress = async (req, res, next) => {
  try {
    await addressService.deleteAddress(req.user.id, req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Address deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
