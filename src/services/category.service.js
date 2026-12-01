import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { createSlug } from '../utils/slug.js';

export const getAllCategories = async () => {
  return prisma.category.findMany({
    include: { subcategories: true },
    orderBy: { createdAt: 'desc' },
  });
};

export const getCategoryByIdOrSlug = async (idOrSlug) => {
  const category = await prisma.category.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: { subcategories: true },
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  return category;
};

export const createCategory = async ({ name, image, description }) => {
  if (!name || name.trim() === '') {
    throw new AppError('Category name is required', 400);
  }

  const trimmedName = name.trim();
  const slug = createSlug(trimmedName);

  const existing = await prisma.category.findFirst({
    where: { OR: [{ name: trimmedName }, { slug }] },
  });

  if (existing) {
    throw new AppError('Category already exists', 400);
  }

  return prisma.category.create({
    data: {
      name: trimmedName,
      slug,
      image: image || null,
      description: description || null,
    },
  });
};

export const updateCategory = async (id, { name, image, description }) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Category not found', 404);
  }

  const updateData = {};
  if (name) {
    updateData.name = name.trim();
    updateData.slug = createSlug(name);
  }
  if (image !== undefined) updateData.image = image;
  if (description !== undefined) updateData.description = description;

  return prisma.category.update({
    where: { id },
    data: updateData,
  });
};

export const deleteCategory = async (id) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Category not found', 404);
  }

  await prisma.category.delete({ where: { id } });
};

export const createSubcategory = async ({ name, categoryId }) => {
  if (!name || !categoryId) {
    throw new AppError('Name and categoryId are required', 400);
  }

  const parentCategory = await prisma.category.findUnique({
    where: { id: categoryId },
  });
  if (!parentCategory) {
    throw new AppError('Parent Category not found', 404);
  }

  const trimmedName = name.trim();
  const slug = createSlug(trimmedName);

  const duplicate = await prisma.subcategory.findFirst({
    where: {
      categoryId,
      OR: [{ name: trimmedName }, { slug }],
    },
  });

  if (duplicate) {
    throw new AppError('Subcategory with this name already exists in this category', 400);
  }

  return prisma.subcategory.create({
    data: {
      name: trimmedName,
      slug,
      categoryId,
    },
  });
};

export const updateSubcategory = async (id, { name, categoryId }) => {
  const existing = await prisma.subcategory.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Subcategory not found', 404);
  }

  const updateData = {};
  if (name) {
    updateData.name = name.trim();
    updateData.slug = createSlug(name);
  }

  if (categoryId) {
    const parent = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!parent) {
      throw new AppError('New Category ID not found', 404);
    }
    updateData.categoryId = categoryId;
  }

  return prisma.subcategory.update({
    where: { id },
    data: updateData,
  });
};

export const deleteSubcategory = async (id) => {
  const existing = await prisma.subcategory.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Subcategory not found', 404);
  }

  await prisma.subcategory.delete({ where: { id } });
};
