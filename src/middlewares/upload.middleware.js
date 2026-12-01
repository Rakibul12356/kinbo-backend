import multer from 'multer';
import { uploadBufferToCloudinary } from '../utils/cloudinaryUpload.js';

const memoryStorage = multer.memoryStorage();

const imageFileFilter = (req, file, cb) => {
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

const resumeFileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error('Invalid resume format. Only PDF, DOC, and DOCX files are allowed.'),
      false
    );
  }
};

const handleMulterError = (err, res) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size exceeds maximum limit of 5MB',
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Maximum 5 product images are allowed at once',
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }

  return res.status(400).json({
    success: false,
    message: err.message || 'Upload failed',
  });
};

const attachCloudinaryResult = (file, result) => {
  file.secure_url = result.secure_url;
  file.public_id = result.public_id;
  file.cloudinary = result;
};

export const uploadAvatar = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter,
});

export const uploadAvatarMiddleware = (req, res, next) => {
  const upload = uploadAvatar.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'image', maxCount: 1 },
    { name: 'profileImage', maxCount: 1 },
  ]);

  upload(req, res, async (err) => {
    if (err) return handleMulterError(err, res);

    try {
      if (req.files) {
        const file =
          req.files.avatar?.[0] ||
          req.files.image?.[0] ||
          req.files.profileImage?.[0];

        if (file) {
          const result = await uploadBufferToCloudinary(
            file,
            'kinbo/avatars',
            'image'
          );
          attachCloudinaryResult(file, result);
          req.file = file;
        }
      }
      return next();
    } catch (error) {
      return next(error);
    }
  });
};

export const uploadProductImages = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter,
});

export const uploadProductImagesMiddleware = (req, res, next) => {
  const upload = uploadProductImages.array('images', 5);

  upload(req, res, async (err) => {
    if (err) return handleMulterError(err, res);

    try {
      if (req.files?.length) {
        for (const file of req.files) {
          const result = await uploadBufferToCloudinary(
            file,
            'kinbo/products',
            'image'
          );
          attachCloudinaryResult(file, result);
        }
      }
      return next();
    } catch (error) {
      return next(error);
    }
  });
};

export const uploadResume = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: resumeFileFilter,
});

export const uploadResumeMiddleware = (req, res, next) => {
  const upload = uploadResume.single('resume');

  upload(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Resume size exceeds maximum limit of 5MB',
        });
      }
      return handleMulterError(err, res);
    }

    try {
      if (req.file) {
        const result = await uploadBufferToCloudinary(
          req.file,
          'kinbo/resumes',
          'raw'
        );
        attachCloudinaryResult(req.file, result);
      }
      return next();
    } catch (error) {
      return next(error);
    }
  });
};
