import * as authService from '../services/auth.service.js';

// @desc    Register a new customer
// @route   POST /api/v1/auth/register
export const register = async (req, res, next) => {
  try {
    const { user, token } = await authService.registerUser(req.body);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user or admin
// @route   POST /api/v1/auth/login
export const login = async (req, res, next) => {
  try {
    const { user, token } = await authService.loginUser(req.body);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in user profile
// @route   GET /api/v1/auth/me
export const getProfile = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile with optional avatar upload
// @route   PUT /api/v1/users/profile
export const updateProfile = async (req, res, next) => {
  try {
    const updatedUser = await authService.updateUserProfile(
      req.user.id,
      req.body,
      req.file
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change account password
// @route   PUT /api/v1/users/change-password
export const changePassword = async (req, res, next) => {
  try {
    await authService.changeUserPassword(req.user.id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};
