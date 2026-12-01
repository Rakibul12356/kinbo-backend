import express from 'express';
import {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
} from '../controllers/cart.controller.js';
import { protect, customerOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All cart routes require authenticated customer role
router.use(protect, customerOnly);

router.get('/', getCart);
router.delete('/', clearCart);
router.post('/items', addToCart);
router.put('/items/:itemId', updateCartItemQuantity);
router.delete('/items/:itemId', removeCartItem);

export default router;
