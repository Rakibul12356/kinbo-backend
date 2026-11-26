import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Define avatar upload directory
const uploadDir = path.join(process.cwd(), 'uploads', 'avatars');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate clean unique filename: avatar-<timestamp>-<random><extension>
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  },
});

// File filter for images only
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed.'
      ),
      false
    );
  }
};

// Multer upload instance
export const uploadAvatar = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter,
});

// Flexible upload middleware supporting 'avatar', 'image', or 'profileImage' field names
export const uploadAvatarMiddleware = (req, res, next) => {
  const upload = uploadAvatar.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'image', maxCount: 1 },
    { name: 'profileImage', maxCount: 1 },
  ]);

  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Image size exceeds maximum limit of 5MB',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    // Normalize uploaded file into req.file for easy controller access
    if (req.files) {
      const file =
        req.files.avatar?.[0] ||
        req.files.image?.[0] ||
        req.files.profileImage?.[0];
      if (file) {
        req.file = file;
      }
    }

    next();
  });
};


// ==========================================
// PRODUCT MULTIPLE IMAGES UPLOAD
// ==========================================

const productUploadDir = path.join(process.cwd(), 'uploads', 'products');

if (!fs.existsSync(productUploadDir)) {
  fs.mkdirSync(productUploadDir, { recursive: true });
}

const productStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, productUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `product-${uniqueSuffix}${ext}`);
  },
});

export const uploadProductImages = multer({
  storage: productStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // প্রতিটি ছবি সর্বোচ্চ 5MB
  },
  fileFilter,
});

// একসাথে সর্বোচ্চ ৫টি ছবি আপলোড সাপোর্ট ('images' ফিল্ড নামে)
export const uploadProductImagesMiddleware = (req, res, next) => {
  const upload = uploadProductImages.array('images', 5);

  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Each image size must be under 5MB',
        });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
          success: false,
          message: 'Maximum 5 product images are allowed at once',
        });
      }
      return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    next();
  });
};