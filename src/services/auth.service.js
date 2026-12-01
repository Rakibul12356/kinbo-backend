import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { deleteCloudinaryUrl } from '../utils/cloudinaryUpload.js';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  avatar: true,
  gender: true,
  dateOfBirth: true,
  role: true,
  firstOrderFreeDeliveryUsed: true,
  createdAt: true,
  updatedAt: true,
};

const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET || 'kinbo_default_jwt_secret_key_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

export const registerUser = async ({ email, password, phone, name }) => {
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await prisma.user.findFirst({
    where: {
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
  });

  if (existingUser) {
    throw new AppError('User with this email already exists', 400);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? phone.trim() : null,
      name: name ? name.trim() : null,
      role: 'USER',
      firstOrderFreeDeliveryUsed: false,
    },
    select: USER_PUBLIC_SELECT,
  });

  const token = generateToken(user.id, user.role);

  return { user, token };
};

export const loginUser = async ({ email, password }) => {
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();

  const user = await prisma.user.findFirst({
    where: {
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateToken(user.id, user.role);

  const userData = {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatar: user.avatar,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    role: user.role,
    firstOrderFreeDeliveryUsed: user.firstOrderFreeDeliveryUsed,
  };

  return { user: userData, token };
};

export const updateUserProfile = async (userId, body, uploadedFile) => {
  const { name, phone, gender, dateOfBirth, dob, email, avatar } = body;

  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existingUser) {
    throw new AppError('User not found', 404);
  }

  const updateData = {};

  if (name !== undefined) updateData.name = name.trim();
  if (phone !== undefined) updateData.phone = phone.trim();

  if (gender !== undefined) {
    if (gender === null || gender === '') {
      updateData.gender = null;
    } else {
      const normalizedGender = String(gender).toUpperCase().trim();
      if (!['MALE', 'FEMALE', 'OTHER'].includes(normalizedGender)) {
        throw new AppError('Gender must be MALE, FEMALE, or OTHER', 400);
      }
      updateData.gender = normalizedGender;
    }
  }

  const birthDate = dateOfBirth !== undefined ? dateOfBirth : dob;
  if (birthDate !== undefined) {
    if (birthDate === null || birthDate === '') {
      updateData.dateOfBirth = null;
    } else {
      const parsedDate = new Date(birthDate);
      if (isNaN(parsedDate.getTime())) {
        throw new AppError(
          'Invalid dateOfBirth format. Use YYYY-MM-DD (e.g., 1998-05-15)',
          400
        );
      }
      updateData.dateOfBirth = parsedDate;
    }
  }

  if (email !== undefined && email.trim() !== '') {
    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail !== existingUser.email.toLowerCase()) {
      const emailTaken = await prisma.user.findFirst({
        where: {
          email: {
            equals: normalizedEmail,
            mode: 'insensitive',
          },
          NOT: { id: userId },
        },
      });

      if (emailTaken) {
        throw new AppError('Email address is already in use by another account', 400);
      }

      updateData.email = normalizedEmail;
    }
  }

  if (uploadedFile) {
    updateData.avatar = uploadedFile.secure_url;

    if (existingUser.avatar) {
      if (existingUser.avatar.includes('res.cloudinary.com')) {
        await deleteCloudinaryUrl(existingUser.avatar);
      } else if (existingUser.avatar.startsWith('/uploads/avatars/')) {
        const oldFilePath = path.join(
          process.cwd(),
          existingUser.avatar.replace(/^\//, '')
        );
        if (fs.existsSync(oldFilePath)) {
          fs.unlink(oldFilePath, (err) => {
            if (err) console.error('Failed to remove old avatar:', err.message);
          });
        }
      }
    }
  } else if (avatar !== undefined) {
    updateData.avatar = avatar ? avatar.trim() : null;
  }

  if (Object.keys(updateData).length === 0) {
    throw new AppError('No fields provided to update', 400);
  }

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: USER_PUBLIC_SELECT,
  });
};

export const changeUserPassword = async (
  userId,
  { currentPassword, newPassword, confirmPassword }
) => {
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required', 400);
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    throw new AppError('New password and confirm password do not match', 400);
  }

  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters long', 400);
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from current password', 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw new AppError('Incorrect current password', 400);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
};
