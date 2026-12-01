import * as reviewService from '../services/review.service.js';

// @desc    Submit a review for a delivered product (Customer only)
// @route   POST /api/v1/reviews
export const createReview = async (req, res, next) => {
  try {
    const review = await reviewService.createReview(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      message: 'Review submitted and pending Admin approval',
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get published reviews for a product (Public)
// @route   GET /api/v1/products/:productId/reviews
export const getPublishedProductReviews = async (req, res, next) => {
  try {
    const { averageRating, meta, reviews } =
      await reviewService.getPublishedProductReviews(
        req.params.productId,
        req.query
      );

    return res.status(200).json({
      success: true,
      averageRating,
      meta,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reviews for Admin moderation
// @route   GET /api/v1/admin/reviews
export const getAdminReviews = async (req, res, next) => {
  try {
    const { meta, reviews } = await reviewService.getAdminReviews(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Publish a pending review (Admin only)
// @route   PATCH /api/v1/admin/reviews/:id/publish
export const publishReview = async (req, res, next) => {
  try {
    const review = await reviewService.publishReview(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Review published successfully',
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a review (Admin only)
// @route   DELETE /api/v1/admin/reviews/:id
export const deleteReview = async (req, res, next) => {
  try {
    await reviewService.deleteReview(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
