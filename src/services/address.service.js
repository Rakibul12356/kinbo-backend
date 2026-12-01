import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const VALID_DELIVERY_AREAS = ['INSIDE_DHAKA', 'OUTSIDE_DHAKA'];

export const getUserAddresses = async (userId) => {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
};

export const createAddress = async (userId, data) => {
  const { customerName, phone, streetAddress, city, deliveryArea, isDefault } = data;

  if (!customerName || !phone || !streetAddress || !city || !deliveryArea) {
    throw new AppError(
      'customerName, phone, streetAddress, city, and deliveryArea are required',
      400
    );
  }

  if (!VALID_DELIVERY_AREAS.includes(deliveryArea)) {
    throw new AppError(
      'deliveryArea must be either INSIDE_DHAKA or OUTSIDE_DHAKA',
      400
    );
  }

  const existingCount = await prisma.address.count({ where: { userId } });
  const shouldBeDefault = existingCount === 0 || Boolean(isDefault);

  return prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        customerName: customerName.trim(),
        phone: phone.trim(),
        streetAddress: streetAddress.trim(),
        city: city.trim(),
        deliveryArea,
        isDefault: shouldBeDefault,
      },
    });
  });
};

export const updateAddress = async (userId, addressId, data) => {
  const existing = await prisma.address.findUnique({
    where: { id: addressId },
  });

  if (!existing || existing.userId !== userId) {
    throw new AppError('Address not found', 404);
  }

  const { customerName, phone, streetAddress, city, deliveryArea, isDefault } = data;

  if (deliveryArea && !VALID_DELIVERY_AREAS.includes(deliveryArea)) {
    throw new AppError(
      'deliveryArea must be either INSIDE_DHAKA or OUTSIDE_DHAKA',
      400
    );
  }

  const updateData = {};
  if (customerName !== undefined) updateData.customerName = customerName.trim();
  if (phone !== undefined) updateData.phone = phone.trim();
  if (streetAddress !== undefined) updateData.streetAddress = streetAddress.trim();
  if (city !== undefined) updateData.city = city.trim();
  if (deliveryArea !== undefined) updateData.deliveryArea = deliveryArea;

  return prisma.$transaction(async (tx) => {
    if (isDefault === true) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, NOT: { id: addressId } },
        data: { isDefault: false },
      });
      updateData.isDefault = true;
    }

    return tx.address.update({
      where: { id: addressId },
      data: updateData,
    });
  });
};

export const setDefaultAddress = async (userId, addressId) => {
  const existing = await prisma.address.findUnique({
    where: { id: addressId },
  });

  if (!existing || existing.userId !== userId) {
    throw new AppError('Address not found', 404);
  }

  return prisma.$transaction(async (tx) => {
    await tx.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });

    return tx.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    });
  });
};

export const deleteAddress = async (userId, addressId) => {
  const existing = await prisma.address.findUnique({
    where: { id: addressId },
  });

  if (!existing || existing.userId !== userId) {
    throw new AppError('Address not found', 404);
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id: addressId } });

    if (existing.isDefault) {
      const nextAddress = await tx.address.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      if (nextAddress) {
        await tx.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
      }
    }
  });
};
