import express from 'express';
import {
  register,
  login,
  getProfile,
  updateProfile,
} from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { uploadAvatarMiddleware } from '../middlewares/upload.middleware.js';

const router = express.Router();

// Authentication
router.post('/register', register);
router.post('/login', login);

// User Profile
router.get('/profile', protect, getProfile);
router.put('/profile', protect, uploadAvatarMiddleware, updateProfile);
router.patch('/profile', protect, uploadAvatarMiddleware, updateProfile);

export default router;
