import express from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from '../controllers/wishlist.controller.js';
import { protect, customerOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All wishlist routes require authenticated customer role
router.use(protect, customerOnly);

router.get('/', getWishlist);
router.post('/:productId', addToWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
