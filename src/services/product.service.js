import fs from 'fs';
import path from 'path';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { createSlug } from '../utils/slug.js';
import { deleteCloudinaryUrl } from '../utils/cloudinaryUpload.js';
import { markProductRestockedAlerts } from './stockAlert.service.js';

const calculateFinalPrice = (price, discountPercent = 0) => {
  const numPrice = Number(price);
  const numDiscount = Number(discountPercent) || 0;

  if (isNaN(numPrice) || numPrice <= 0) {
    throw new AppError('Price must be greater than 0', 400);
  }

  if (isNaN(numDiscount) || numDiscount < 0 || numDiscount > 100) {
    throw new AppError('Discount percent must be between 0 and 100', 400);
  }

  const discountAmount = (numPrice * numDiscount) / 100;
  return Number((numPrice - discountAmount).toFixed(2));
};

export const getPublicProducts = async (query) => {
  const {
    search,
    category,
    subcategory,
    brand,
    minPrice,
    maxPrice,
    isFeatured,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = query;

  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {
    isActive: true,
    deletedAt: null,
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { brand: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (category) {
    where.category = { OR: [{ id: category }, { slug: category }] };
  }
  if (subcategory) {
    where.subcategory = { OR: [{ id: subcategory }, { slug: subcategory }] };
  }
  if (brand) {
    where.brand = { equals: brand, mode: 'insensitive' };
  }
  if (isFeatured !== undefined) {
    where.isFeatured = isFeatured === 'true';
  }

  if (minPrice || maxPrice) {
    where.finalPrice = {};
    if (minPrice) where.finalPrice.gte = Number(minPrice);
    if (maxPrice) where.finalPrice.lte = Number(maxPrice);
  }

  let orderBy = { createdAt: 'desc' };
  if (sort === 'price_asc') orderBy = { finalPrice: 'asc' };
  if (sort === 'price_desc') orderBy = { finalPrice: 'desc' };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { select: { id: true, url: true, isPrimary: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const formattedProducts = products.map((product) => ({
    ...product,
    isOutOfStock: product.stock <= 0 || product.isOutOfStockManual,
  }));

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    products: formattedProducts,
  };
};

export const getPublicProductById = async (idOrSlug) => {
  const product = await prisma.product.findFirst({
    where: {
      isActive: true,
      deletedAt: null,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      images: { select: { id: true, url: true, isPrimary: true } },
      reviews: {
        where: { status: 'PUBLISHED' },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          user: { select: { id: true, name: true, avatar: true } },
        },
      },
    },
  });

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const totalReviews = product.reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            product.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(1)
        )
      : 0;

  return {
    ...product,
    averageRating,
    totalReviews,
    isOutOfStock: product.stock <= 0 || product.isOutOfStockManual,
  };
};

export const getAdminProducts = async (query) => {
  const { search, categoryId, outOfStock, isActive, includeDeleted, page = 1, limit = 15 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};
  if (includeDeleted !== 'true') {
    where.deletedAt = null;
  }
  if (isActive !== undefined) {
    where.isActive = isActive === 'true';
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { brand: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (categoryId) where.categoryId = categoryId;
  if (outOfStock === 'true') {
    where.OR = [{ stock: { lte: 0 } }, { isOutOfStockManual: true }];
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true } },
        subcategory: { select: { id: true, name: true } },
        images: true,
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    products,
  };
};

export const createProduct = async (body, files) => {
  const {
    name,
    price,
    discountPercent = 0,
    description,
    stock,
    categoryId,
    subcategoryId,
    brand,
    isFeatured,
    imageUrls,
  } = body;

  if (!name || price === undefined || !description || !categoryId || stock === undefined) {
    throw new AppError(
      'Name, price, description, stock, and categoryId are required',
      400
    );
  }

  const parsedStock = Number(stock);
  if (isNaN(parsedStock) || parsedStock < 1) {
    throw new AppError('New product must have a minimum stock of 1', 400);
  }

  const finalPrice = calculateFinalPrice(price, discountPercent);

  const categoryExists = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!categoryExists) {
    throw new AppError('Category not found', 404);
  }

  if (subcategoryId) {
    const subExists = await prisma.subcategory.findFirst({
      where: { id: subcategoryId, categoryId },
    });
    if (!subExists) {
      throw new AppError(
        'Subcategory not found or does not belong to the selected category',
        400
      );
    }
  }

  let slug = createSlug(name);
  const slugExists = await prisma.product.findUnique({ where: { slug } });
  if (slugExists) {
    slug = `${slug}-${Date.now()}`;
  }

  const imageRecords = [];
  if (files && files.length > 0) {
    files.forEach((file, idx) => {
      imageRecords.push({
        url: file.secure_url,
        isPrimary: idx === 0,
      });
    });
  } else if (imageUrls) {
    const urls = Array.isArray(imageUrls) ? imageUrls : [imageUrls];
    urls.forEach((url, idx) => {
      imageRecords.push({ url: url.trim(), isPrimary: idx === 0 });
    });
  }

  return prisma.product.create({
    data: {
      name: name.trim(),
      slug,
      description: description.trim(),
      price: Number(price),
      discountPercent: Number(discountPercent) || 0,
      finalPrice,
      stock: parsedStock,
      brand: brand ? brand.trim() : null,
      isFeatured: isFeatured === 'true' || isFeatured === true,
      categoryId,
      subcategoryId: subcategoryId || null,
      images: imageRecords.length > 0 ? { create: imageRecords } : undefined,
    },
    include: {
      category: true,
      subcategory: true,
      images: true,
    },
  });
};

export const updateProduct = async (id, body, files) => {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { images: true },
  });

  if (!existing) {
    throw new AppError('Product not found', 404);
  }

  const {
    name,
    price,
    discountPercent,
    description,
    stock,
    categoryId,
    subcategoryId,
    brand,
    isFeatured,
    isActive,
  } = body;

  const updateData = {};

  if (name !== undefined) {
    updateData.name = name.trim();
    updateData.slug = `${createSlug(name)}-${Date.now().toString().slice(-4)}`;
  }

  if (price !== undefined || discountPercent !== undefined) {
    const newPrice = price !== undefined ? Number(price) : Number(existing.price);
    const newDiscount =
      discountPercent !== undefined ? Number(discountPercent) : Number(existing.discountPercent);

    updateData.finalPrice = calculateFinalPrice(newPrice, newDiscount);
    updateData.price = newPrice;
    updateData.discountPercent = newDiscount;
  }

  if (description !== undefined) updateData.description = description.trim();
  if (brand !== undefined) updateData.brand = brand ? brand.trim() : null;
  if (isFeatured !== undefined) updateData.isFeatured = isFeatured === 'true' || isFeatured === true;
  if (isActive !== undefined) updateData.isActive = isActive === 'true' || isActive === true;

  if (stock !== undefined) {
    const parsedStock = Number(stock);
    if (isNaN(parsedStock) || parsedStock < 0) {
      throw new AppError('Stock cannot be negative', 400);
    }
    updateData.stock = parsedStock;
  }

  if (categoryId !== undefined) updateData.categoryId = categoryId;
  if (subcategoryId !== undefined) updateData.subcategoryId = subcategoryId || null;

  if (files && files.length > 0) {
    updateData.images = {
      create: files.map((file) => ({
        url: file.secure_url,
        isPrimary: existing.images.length === 0,
      })),
    };
  }

  const updatedProduct = await prisma.product.update({
    where: { id },
    data: updateData,
    include: {
      category: true,
      subcategory: true,
      images: true,
    },
  });

  if (existing.stock <= 0 && updatedProduct.stock > 0 && !updatedProduct.isOutOfStockManual) {
    await markProductRestockedAlerts(id);
  }

  return updatedProduct;
};

export const toggleProductOutOfStock = async (id, isOutOfStockManual) => {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Product not found', 404);
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      isOutOfStockManual:
        isOutOfStockManual !== undefined
          ? Boolean(isOutOfStockManual)
          : !existing.isOutOfStockManual,
    },
  });

  if (existing.isOutOfStockManual && !updated.isOutOfStockManual && updated.stock > 0) {
    await markProductRestockedAlerts(id);
  }

  return updated;
};

export const deleteProduct = async (id) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: true,
      _count: { select: { orderItems: true } },
    },
  });

  if (!product || product.deletedAt) {
    throw new AppError('Product not found', 404);
  }

  // Soft-delete products with order history so OrderItem foreign key integrity is preserved
  if (product._count.orderItems > 0) {
    await prisma.product.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
        isOutOfStockManual: true,
      },
    });
    return;
  }

  for (const img of product.images) {
    if (img.url.includes('res.cloudinary.com')) {
      await deleteCloudinaryUrl(img.url);
    } else if (img.url.startsWith('/uploads/products/')) {
      const filePath = path.join(process.cwd(), img.url.replace(/^\//, ''));
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
          if (err) console.error('Failed to delete product image:', err.message);
        });
      }
    }
  }

  await prisma.product.delete({ where: { id } });
};
