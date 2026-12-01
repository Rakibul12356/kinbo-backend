import express from 'express';
import {
  getAllCustomers,
  getCustomerDetails,
} from '../controllers/customer.controller.js';
import { protect, adminOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All customer management routes are strictly Admin-only
router.use(protect, adminOnly);

router.get('/', getAllCustomers);
router.get('/:id', getCustomerDetails);

export default router;
