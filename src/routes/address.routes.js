import express from 'express';
import {
  getAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from '../controllers/address.controller.js';
import { protect, customerOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All address routes require authenticated customer role
router.use(protect, customerOnly);

router.get('/', getAddresses);
router.post('/', createAddress);
router.put('/:id', updateAddress);
router.patch('/:id/default', setDefaultAddress);
router.delete('/:id', deleteAddress);

export default router;
