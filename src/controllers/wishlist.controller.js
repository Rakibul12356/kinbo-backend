import * as wishlistService from '../services/wishlist.service.js';

// @desc    Get customer wishlist
// @route   GET /api/v1/wishlist
export const getWishlist = async (req, res, next) => {
  try {
    const items = await wishlistService.getWishlist(req.user.id);

    return res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to wishlist
// @route   POST /api/v1/wishlist/:productId
export const addToWishlist = async (req, res, next) => {
  try {
    const item = await wishlistService.addToWishlist(
      req.user.id,
      req.params.productId
    );

    return res.status(201).json({
      success: true,
      message: 'Product added to wishlist',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/v1/wishlist/:productId
export const removeFromWishlist = async (req, res, next) => {
  try {
    await wishlistService.removeFromWishlist(req.user.id, req.params.productId);

    return res.status(200).json({
      success: true,
      message: 'Product removed from wishlist',
    });
  } catch (error) {
    next(error);
  }
};
