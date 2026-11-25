import express from 'express';
import {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
} from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { uploadAvatarMiddleware } from '../middlewares/upload.middleware.js';

const router = express.Router();

// Public Authentication
router.post('/register', register);
router.post('/login', login);

// Protected: Get logged-in user profile (Roadmap 2.4: GET /api/v1/auth/me)
router.get('/me', protect, getProfile);
router.get('/profile', protect, getProfile);

// Profile update & password change (also available under /api/v1/users)
router.put('/profile', protect, uploadAvatarMiddleware, updateProfile);
router.patch('/profile', protect, uploadAvatarMiddleware, updateProfile);
router.put('/change-password', protect, changePassword);

export default router;
