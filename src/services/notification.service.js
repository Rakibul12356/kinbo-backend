import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const NOTIFICATION_SETTING_MAP = {
  NEW_ORDER: 'notifyNewOrder',
  CANCELLED_ORDER: 'notifyCancelledOrder',
  NEW_SUPPORT_TICKET: 'notifySupportComplaint',
  NEW_COMPLAINT: 'notifySupportComplaint',
  NEW_REVIEW: 'notifyReview',
};

export const getMyNotifications = async (userId, query) => {
  const { isRead, page = 1, limit = 20 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = { recipientId: userId };
  if (isRead !== undefined) {
    where.isRead = isRead === 'true';
  }

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: { recipientId: userId, isRead: false },
    }),
  ]);

  return {
    unreadCount,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    notifications,
  };
};

export const markNotificationAsRead = async (userId, notificationId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification || notification.recipientId !== userId) {
    throw new AppError('Notification not found', 404);
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
};

export const markAllNotificationsAsRead = async (userId) => {
  await prisma.notification.updateMany({
    where: { recipientId: userId, isRead: false },
    data: { isRead: true },
  });
};

export const deleteNotification = async (userId, notificationId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification || notification.recipientId !== userId) {
    throw new AppError('Notification not found', 404);
  }

  await prisma.notification.delete({ where: { id: notificationId } });
};

// ==========================================
// ADMIN NOTIFICATION SETTINGS
// ==========================================

export const getAdminNotificationSettings = async (adminId) => {
  let settings = await prisma.adminNotificationSetting.findUnique({
    where: { adminId },
  });

  if (!settings) {
    settings = await prisma.adminNotificationSetting.create({
      data: { adminId },
    });
  }

  return settings;
};

export const updateAdminNotificationSettings = async (adminId, payload) => {
  const {
    notifyNewOrder,
    notifyCancelledOrder,
    notifySupportComplaint,
    notifyReview,
  } = payload;

  const updateData = {};
  if (notifyNewOrder !== undefined) updateData.notifyNewOrder = Boolean(notifyNewOrder);
  if (notifyCancelledOrder !== undefined) {
    updateData.notifyCancelledOrder = Boolean(notifyCancelledOrder);
  }
  if (notifySupportComplaint !== undefined) {
    updateData.notifySupportComplaint = Boolean(notifySupportComplaint);
  }
  if (notifyReview !== undefined) updateData.notifyReview = Boolean(notifyReview);

  return prisma.adminNotificationSetting.upsert({
    where: { adminId },
    update: updateData,
    create: {
      adminId,
      ...updateData,
    },
  });
};

// ==========================================
// EVENT NOTIFICATION DISPATCHERS
// ==========================================

export const notifyAdminsForEvent = async ({ type, title, message, entityId }) => {
  try {
    const settingField = NOTIFICATION_SETTING_MAP[type];

    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        isActive: true,
      },
      select: {
        id: true,
        notificationSettings: true,
      },
    });

    const eligibleAdminIds = admins
      .filter((admin) => {
        if (!settingField) return true;
        if (!admin.notificationSettings) return true;
        return admin.notificationSettings[settingField] === true;
      })
      .map((admin) => admin.id);

    if (eligibleAdminIds.length === 0) return;

    await prisma.notification.createMany({
      data: eligibleAdminIds.map((adminId) => ({
        recipientId: adminId,
        type,
        title,
        message,
        entityId: entityId || null,
      })),
    });
  } catch (error) {
    console.error('Failed to dispatch admin notification:', error.message);
  }
};

export const notifyCustomer = async ({
  recipientId,
  type,
  title,
  message,
  entityId,
}) => {
  try {
    if (!recipientId) return;

    await prisma.notification.create({
      data: {
        recipientId,
        type,
        title,
        message,
        entityId: entityId || null,
      },
    });
  } catch (error) {
    console.error('Failed to dispatch customer notification:', error.message);
  }
};
