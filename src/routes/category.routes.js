import express from 'express';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} from '../controllers/category.controller.js';
import { protect, adminOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public Routes (যে কেউ ক্যাটাগরি দেখতে পারবে)
router.get('/', getCategories);
router.get('/:id', getCategoryById);

// Admin Only Routes (ক্যাটাগরি তৈরি, এডিট বা ডিলিট কেবল অ্যাডমিন করতে পারবে)
router.post('/', protect, adminOnly, createCategory);
router.put('/:id', protect, adminOnly, updateCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);

// Subcategory Routes (Admin Only)
router.post('/subcategories', protect, adminOnly, createSubcategory);
router.put('/subcategories/:id', protect, adminOnly, updateSubcategory);
router.delete('/subcategories/:id', protect, adminOnly, deleteSubcategory);

export default router;