import express from 'express';
import {
  getProfile,
  updateProfile,
  changePassword,
} from '../controllers/user.controller.js';
import { protect, customerOnly } from '../middlewares/auth.middleware.js';
import { uploadAvatarMiddleware } from '../middlewares/upload.middleware.js';

const router = express.Router();

// User profile endpoints
router.get('/profile', protect, getProfile);
router.get('/me', protect, getProfile);

// Roadmap 2.4: PUT /api/v1/users/profile – Protected (USER): Update profile (Name, Phone, Gender, Avatar)
router.put(
  '/profile',
  protect,
  customerOnly,
  uploadAvatarMiddleware,
  updateProfile
);
router.patch(
  '/profile',
  protect,
  customerOnly,
  uploadAvatarMiddleware,
  updateProfile
);

// Roadmap 2.4: PUT /api/v1/users/change-password – Protected (USER, ADMIN): Change account password
router.put('/change-password', protect, changePassword);
router.patch('/change-password', protect, changePassword);

export default router;
