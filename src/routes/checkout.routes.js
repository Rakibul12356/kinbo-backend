import express from 'express';
import {
  getDeliveryRates,
  calculateSummary,
} from '../controllers/checkout.controller.js';
import { protect, customerOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public route to view fixed delivery rates
router.get('/delivery-rates', getDeliveryRates);

// Customer-only server-side checkout summary calculation
router.post('/calculate-summary', protect, customerOnly, calculateSummary);

export default router;
