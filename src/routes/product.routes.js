import express from 'express';
import {
  getPublicProducts,
  getPublicProductById,
  getAdminProducts,
  createProduct,
  updateProduct,
  toggleOutOfStock,
  deleteProduct,
} from '../controllers/product.controller.js';
import { protect, adminOnly } from '../middlewares/auth.middleware.js';
import { uploadProductImagesMiddleware } from '../middlewares/upload.middleware.js';

const router = express.Router();

// Public Product Routes (Guest ও Customer-দের জন্য)
router.get('/products', getPublicProducts);
router.get('/products/:idOrSlug', getPublicProductById);

// Admin Product Management Routes
router.get('/admin/products', protect, adminOnly, getAdminProducts);
router.post('/admin/products', protect, adminOnly, uploadProductImagesMiddleware, createProduct);
router.put('/admin/products/:id', protect, adminOnly, uploadProductImagesMiddleware, updateProduct);
router.patch('/admin/products/:id/out-of-stock', protect, adminOnly, toggleOutOfStock);
router.delete('/admin/products/:id', protect, adminOnly, deleteProduct);

export default router;