import prisma from '../config/prisma.js';

const createSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// ==========================================
// CATEGORY CONTROLLERS
// ==========================================

// @desc    Get all categories with their subcategories
// @route   GET /api/v1/categories (Public)
export const getCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        subcategories: true, 
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single category by ID or slug
// @route   GET /api/v1/categories/:id (Public)
export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findFirst({
      where: {
        OR: [{ id: id }, { slug: id }],
      },
      include: { subcategories: true },
    });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    return res.status(200).json({ success: true, data: category });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new category
// @route   POST /api/v1/categories (Admin Only)
export const createCategory = async (req, res) => {
  try {
    const { name, image, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const slug = createSlug(name);

    const existing = await prisma.category.findFirst({
      where: { OR: [{ name: name.trim() }, { slug }] },
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        slug,
        image: image || null,
        description: description || null,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update category
// @route   PUT /api/v1/categories/:id (Admin Only)
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, image, description } = req.body;

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const updateData = {};
    if (name) {
      updateData.name = name.trim();
      updateData.slug = createSlug(name);
    }
    if (image !== undefined) updateData.image = image;
    if (description !== undefined) updateData.description = description;

    const updated = await prisma.category.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete category
// @route   DELETE /api/v1/categories/:id (Admin Only)
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    await prisma.category.delete({ where: { id } });

    return res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// SUBCATEGORY CONTROLLERS
// ==========================================

// @desc    Create subcategory under a category
// @route   POST /api/v1/categories/subcategories (Admin Only)
export const createSubcategory = async (req, res) => {
  try {
    const { name, categoryId } = req.body;

    if (!name || !categoryId) {
      return res.status(400).json({
        success: false,
        message: 'Name and categoryId are required',
      });
    }

    // চেক করা প্যারেন্ট ক্যাটাগরি আছে কি না
    const parentCategory = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!parentCategory) {
      return res.status(404).json({ success: false, message: 'Parent Category not found' });
    }

    const slug = createSlug(name);

    const subcategory = await prisma.subcategory.create({
      data: {
        name: name.trim(),
        slug,
        categoryId,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Subcategory created successfully',
      data: subcategory,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        success: false,
        message: 'Subcategory with this name already exists in this category',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update subcategory
// @route   PUT /api/v1/categories/subcategories/:id (Admin Only)
export const updateSubcategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, categoryId } = req.body;

    const existing = await prisma.subcategory.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Subcategory not found' });
    }

    const updateData = {};
    if (name) {
      updateData.name = name.trim();
      updateData.slug = createSlug(name);
    }
    if (categoryId) {
      const parent = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!parent) return res.status(404).json({ success: false, message: 'New Category ID not found' });
      updateData.categoryId = categoryId;
    }

    const updated = await prisma.subcategory.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Subcategory updated successfully',
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete subcategory
// @route   DELETE /api/v1/categories/subcategories/:id (Admin Only)
export const deleteSubcategory = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.subcategory.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Subcategory not found' });
    }

    await prisma.subcategory.delete({ where: { id } });

    return res.status(200).json({ success: true, message: 'Subcategory deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};