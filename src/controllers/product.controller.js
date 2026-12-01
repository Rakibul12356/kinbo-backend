import * as productService from '../services/product.service.js';

// @desc    Get all products (Search, Filter, Sort, Pagination)
// @route   GET /api/v1/products
export const getPublicProducts = async (req, res, next) => {
  try {
    const { meta, products } = await productService.getPublicProducts(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product details by ID or Slug
// @route   GET /api/v1/products/:idOrSlug
export const getPublicProductById = async (req, res, next) => {
  try {
    const product = await productService.getPublicProductById(req.params.idOrSlug);

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all products for Admin
// @route   GET /api/v1/admin/products
export const getAdminProducts = async (req, res, next) => {
  try {
    const { meta, products } = await productService.getAdminProducts(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new product (Admin Only)
// @route   POST /api/v1/admin/products
export const createProduct = async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.body, req.files);

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product (Admin Only)
// @route   PUT /api/v1/admin/products/:id
export const updateProduct = async (req, res, next) => {
  try {
    const updatedProduct = await productService.updateProduct(
      req.params.id,
      req.body,
      req.files
    );

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Manually toggle Out-of-Stock status (Admin Only)
// @route   PATCH /api/v1/admin/products/:id/out-of-stock
export const toggleOutOfStock = async (req, res, next) => {
  try {
    const updated = await productService.toggleProductOutOfStock(
      req.params.id,
      req.body.isOutOfStockManual
    );

    return res.status(200).json({
      success: true,
      message: `Product marked as ${updated.isOutOfStockManual ? 'Out of Stock' : 'Available'}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product and clean up images (Admin Only)
// @route   DELETE /api/v1/admin/products/:id
export const deleteProduct = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
