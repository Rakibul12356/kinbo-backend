import express from 'express';
import {
  getNotifiedProducts,
  subscribeToStockAlert,
  unsubscribeFromStockAlert,
} from '../controllers/stockAlert.controller.js';
import { protect, customerOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All notified-products routes require authenticated customer role
router.use(protect, customerOnly);

router.get('/', getNotifiedProducts);
router.post('/:productId', subscribeToStockAlert);
router.delete('/:productId', unsubscribeFromStockAlert);

export default router;
