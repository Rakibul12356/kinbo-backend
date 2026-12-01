import express from 'express';
import {
  createReview,
  getPublishedProductReviews,
  getAdminReviews,
  publishReview,
  deleteReview,
} from '../controllers/review.controller.js';
import {
  protect,
  adminOnly,
  customerOnly,
} from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public Review Route
router.get('/products/:productId/reviews', getPublishedProductReviews);

// Customer Review Route
router.post('/reviews', protect, customerOnly, createReview);

// Admin Review Moderation Routes
router.get('/admin/reviews', protect, adminOnly, getAdminReviews);
router.patch('/admin/reviews/:id/publish', protect, adminOnly, publishReview);
router.delete('/admin/reviews/:id', protect, adminOnly, deleteReview);

export default router;
