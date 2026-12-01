import * as categoryService from '../services/category.service.js';

// @desc    Get all categories with their subcategories
// @route   GET /api/v1/categories
export const getCategories = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories();

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single category by ID or slug
// @route   GET /api/v1/categories/:id
export const getCategoryById = async (req, res, next) => {
  try {
    const category = await categoryService.getCategoryByIdOrSlug(req.params.id);

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new category
// @route   POST /api/v1/categories
export const createCategory = async (req, res, next) => {
  try {
    const category = await categoryService.createCategory(req.body);

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category
// @route   PUT /api/v1/categories/:id
export const updateCategory = async (req, res, next) => {
  try {
    const updated = await categoryService.updateCategory(req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category
// @route   DELETE /api/v1/categories/:id
export const deleteCategory = async (req, res, next) => {
  try {
    await categoryService.deleteCategory(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create subcategory under a category
// @route   POST /api/v1/categories/subcategories
export const createSubcategory = async (req, res, next) => {
  try {
    const subcategory = await categoryService.createSubcategory(req.body);

    return res.status(201).json({
      success: true,
      message: 'Subcategory created successfully',
      data: subcategory,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update subcategory
// @route   PUT /api/v1/categories/subcategories/:id
export const updateSubcategory = async (req, res, next) => {
  try {
    const updated = await categoryService.updateSubcategory(req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Subcategory updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete subcategory
// @route   DELETE /api/v1/categories/subcategories/:id
export const deleteSubcategory = async (req, res, next) => {
  try {
    await categoryService.deleteSubcategory(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Subcategory deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
