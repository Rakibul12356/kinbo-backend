import fs from 'fs';
import path from 'path';
import prisma from '../config/prisma';

const createSlug =(text)=>{
    return text 
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// This function is for calculate final price afeter add discount 

const calculateFinalPrice = (price,discounPercent=0)=>{
    const numPrice = Number(price);
    const numDiscount = Number(discounPercent)|

    if (numDiscount < 0 || numDiscount > 100) {

        throw new Error('Discount Percent must be between 0 and 100')

    }

    const discountAmount = (numPrice * numDiscount) / 100;
    return Number((numPrice - discountAmount).toFixed(2));
};

// @desc    Get all products (Search, Filter, Sort, Pagination)
// @route   GET /api/v1/products

export const getPublicProducts = async (req, res) => {
  try {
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
    } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);
    const where = {};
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
 // Price filtering will be based on finalPrice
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
    const formattedProducts = products.map((p) => ({
      ...p,
      isOutOfStock: p.stock <= 0 || p.isOutOfStockManual,
    }));
    return res.status(200).json({
      success: true,
      meta: {
        total,
        page: Number(page),
        limit: take,
        totalPages: Math.ceil(total / take),
      },
      data: formattedProducts,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single product details by ID or Slug (Public)
// @route   GET /api/v1/products/:idOrSlug
export const getPublicProductById = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { select: { id: true, url: true, isPrimary: true } },
      },
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({
      success: true,
      data: {
        ...product,
        isOutOfStock: product.stock <= 0 || product.isOutOfStockManual,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all products for Admin
// @route   GET /api/v1/admin/products
export const getAdminProducts = async (req, res) => {
  try {
    const { search, categoryId, outOfStock, page = 1, limit = 15 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);
    const where = {};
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
    return res.status(200).json({
      success: true,
      meta: { total, page: Number(page), limit: take, totalPages: Math.ceil(total / take) },
      data: products,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new product (Admin Only)
// @route   POST /api/v1/admin/products
export const createProduct = async (req, res) => {
  try {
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
    } = req.body;
    if (!name || price === undefined || !description || !categoryId || stock === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, price, description, stock, and categoryId are required',
      });
    }
    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Price must be greater than 0' });
    }
    const parsedStock = Number(stock);
    if (isNaN(parsedStock) || parsedStock < 1) {
      return res.status(400).json({
        success: false,
        message: 'New product must have a minimum stock of 1',
      });
    }
    //final price will calculate automaticly base on discount percent

    let finalPrice;
    try {
      finalPrice = calculateFinalPrice(parsedPrice, discountPercent);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const categoryExists = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!categoryExists) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    if (subcategoryId) {
      const subExists = await prisma.subcategory.findFirst({
        where: { id: subcategoryId, categoryId },
      });
      if (!subExists) {
        return res.status(400).json({
          success: false,
          message: 'Subcategory not found or does not belong to the selected category',
        });
      }
    }
    let slug = createSlug(name);
    const slugExists = await prisma.product.findUnique({ where: { slug } });
    if (slugExists) {
      slug = `${slug}-${Date.now()}`;
    }
    const imageRecords = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach((file, idx) => {
        imageRecords.push({
          url: `/uploads/products/${file.filename}`,
          isPrimary: idx === 0,
        });
      });
    } else if (imageUrls) {
      const urls = Array.isArray(imageUrls) ? imageUrls : [imageUrls];
      urls.forEach((url, idx) => {
        imageRecords.push({ url: url.trim(), isPrimary: idx === 0 });
      });
    }
    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        slug,
        description: description.trim(),
        price: parsedPrice,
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
    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


// @desc    Update product (Admin Only)
// @route   PUT /api/v1/admin/products/:id
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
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
    } = req.body;
    const updateData = {};
    if (name !== undefined) {
      updateData.name = name.trim();
      updateData.slug = `${createSlug(name)}-${Date.now().toString().slice(-4)}`;
    }

    // if price or discountPercent change  finalPrice will be recalculate

    if (price !== undefined || discountPercent !== undefined) {
      const newPrice = price !== undefined ? Number(price) : Number(existing.price);
      const newDiscount =
        discountPercent !== undefined ? Number(discountPercent) : Number(existing.discountPercent);
      if (isNaN(newPrice) || newPrice <= 0) {
        return res.status(400).json({ success: false, message: 'Price must be greater than 0' });
      }
      try {
        updateData.finalPrice = calculateFinalPrice(newPrice, newDiscount);
        updateData.price = newPrice;
        updateData.discountPercent = newDiscount;
      } catch (err) {
        return res.status(400).json({ success: false, message: err.message });
      }
    }
    if (description !== undefined) updateData.description = description.trim();
    if (brand !== undefined) updateData.brand = brand ? brand.trim() : null;
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured === 'true' || isFeatured === true;
    if (stock !== undefined) {
      const parsedStock = Number(stock);
      if (isNaN(parsedStock) || parsedStock < 0) {
        return res.status(400).json({ success: false, message: 'Stock cannot be negative' });
      }
      updateData.stock = parsedStock;
    }
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (subcategoryId !== undefined) updateData.subcategoryId = subcategoryId || null;
    if (req.files && req.files.length > 0) {
      updateData.images = {
        create: req.files.map((file) => ({
          url: `/uploads/products/${file.filename}`,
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
    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


// @desc    Manually toggle Out-of-Stock status (Admin Only)
// @route   PATCH /api/v1/admin/products/:id/out-of-stock
export const toggleOutOfStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { isOutOfStockManual } = req.body;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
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
    return res.status(200).json({
      success: true,
      message: `Product marked as ${updated.isOutOfStockManual ? 'Out of Stock' : 'Available'}`,
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
// @desc    Delete product & clean up images (Admin Only)
// @route   DELETE /api/v1/admin/products/:id
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    for (const img of product.images) {
      if (img.url.startsWith('/uploads/products/')) {
        const filePath = path.join(process.cwd(), img.url.replace(/^\//, ''));
        if (fs.existsSync(filePath)) {
          fs.unlink(filePath, (err) => {
            if (err) console.error('Failed to delete product image:', err.message);
          });
        }
      }
    }
    await prisma.product.delete({ where: { id } });
    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};