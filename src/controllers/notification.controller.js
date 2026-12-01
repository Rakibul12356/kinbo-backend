import * as notificationService from '../services/notification.service.js';

// @desc    Get notifications for logged-in user or admin
// @route   GET /api/v1/notifications
export const getMyNotifications = async (req, res, next) => {
  try {
    const { unreadCount, meta, notifications } =
      await notificationService.getMyNotifications(req.user.id, req.query);

    return res.status(200).json({
      success: true,
      unreadCount,
      meta,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a single notification as read
// @route   PATCH /api/v1/notifications/:id/read
export const markNotificationAsRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markNotificationAsRead(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PATCH /api/v1/notifications/read-all
export const markAllNotificationsAsRead = async (req, res, next) => {
  try {
    await notificationService.markAllNotificationsAsRead(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a notification
// @route   DELETE /api/v1/notifications/:id
export const deleteNotification = async (req, res, next) => {
  try {
    await notificationService.deleteNotification(req.user.id, req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Admin notification preferences
// @route   GET /api/v1/admin/settings/notifications
export const getAdminNotificationSettings = async (req, res, next) => {
  try {
    const settings = await notificationService.getAdminNotificationSettings(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Admin notification preferences
// @route   PUT /api/v1/admin/settings/notifications
export const updateAdminNotificationSettings = async (req, res, next) => {
  try {
    const settings = await notificationService.updateAdminNotificationSettings(
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated successfully',
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};
