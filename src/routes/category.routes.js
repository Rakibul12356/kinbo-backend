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

// Public routes
router.get('/', getCategories);
router.get('/:id', getCategoryById);

// Admin only routes
router.post('/', protect, adminOnly, createCategory);
router.put('/:id', protect, adminOnly, updateCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);

// Subcategory routes (Admin only)
router.post('/subcategories', protect, adminOnly, createSubcategory);
router.put('/subcategories/:id', protect, adminOnly, updateSubcategory);
router.delete('/subcategories/:id', protect, adminOnly, deleteSubcategory);

export default router;
