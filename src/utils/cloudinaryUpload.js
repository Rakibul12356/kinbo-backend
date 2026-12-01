import cloudinary from '../config/cloudinary.js';
import { AppError } from './AppError.js';

const ensureCloudinaryConfigured = () => {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new AppError('Cloudinary is not configured on the server', 500);
  }
};

export const uploadBufferToCloudinary = (file, folder, resourceType = 'image') => {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(`Cloudinary upload failed: ${error.message}`, 500)
          );
        }
        return resolve(result);
      }
    );

    stream.end(file.buffer);
  });
};

export const deleteCloudinaryUrl = async (url) => {
  if (!url || !url.includes('res.cloudinary.com')) return;

  try {
    // Example:
    // https://res.cloudinary.com/<cloud>/image/upload/v123/kinbo/products/abc.jpg
    const parts = url.split('/upload/');
    if (parts.length < 2) return;

    let publicPath = parts[1];
    publicPath = publicPath.replace(/^v\d+\//, '');
    const publicId = publicPath.replace(/\.[^/.]+$/, '');

    const resourceType = url.includes('/raw/upload/') ? 'raw' : 'image';
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (error) {
    console.error('Failed to delete Cloudinary asset:', error.message);
  }
};
