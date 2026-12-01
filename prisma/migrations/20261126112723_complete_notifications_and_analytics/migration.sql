-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('NEW_ORDER', 'CANCELLED_ORDER', 'NEW_SUPPORT_TICKET', 'NEW_COMPLAINT', 'NEW_REVIEW', 'ORDER_STATUS_UPDATE', 'PRODUCT_RESTOCKED');

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "entityId" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminNotificationSetting" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "notifyNewOrder" BOOLEAN NOT NULL DEFAULT true,
    "notifyCancelledOrder" BOOLEAN NOT NULL DEFAULT true,
    "notifySupportComplaint" BOOLEAN NOT NULL DEFAULT true,
    "notifyReview" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminNotificationSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notification_recipientId_isRead_idx" ON "Notification"("recipientId", "isRead");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminNotificationSetting_adminId_key" ON "AdminNotificationSetting"("adminId");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminNotificationSetting" ADD CONSTRAINT "AdminNotificationSetting_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
