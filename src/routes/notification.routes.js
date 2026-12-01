import express from 'express';
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getAdminNotificationSettings,
  updateAdminNotificationSettings,
} from '../controllers/notification.controller.js';
import { protect, adminOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Protected Notification Routes (Customer & Admin)
router.get('/notifications', protect, getMyNotifications);
router.patch('/notifications/read-all', protect, markAllNotificationsAsRead);
router.patch('/notifications/:id/read', protect, markNotificationAsRead);
router.delete('/notifications/:id', protect, deleteNotification);

// Admin Notification Settings Routes
router.get(
  '/admin/settings/notifications',
  protect,
  adminOnly,
  getAdminNotificationSettings
);
router.put(
  '/admin/settings/notifications',
  protect,
  adminOnly,
  updateAdminNotificationSettings
);

export default router;
