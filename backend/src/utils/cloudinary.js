const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const defaultTransformation = [
  { width: 400, height: 400, crop: 'fill', gravity: 'face' },
  { quality: 'auto', fetch_format: 'auto' },
];

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );

const uploadImage = async (base64Data, folder = 'evestore', customTransform = null) => {
  try {
    const transformation = customTransform || defaultTransformation;
    const result = await cloudinary.uploader.upload(base64Data, {
      folder,
      resource_type: 'auto',
      transformation,
    });
    return result.secure_url;
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw new Error('Failed to upload image');
  }
};

/** Garment images for AI providers — preserve full product framing (no face crop). */
const uploadGarmentImageFromPath = async (filePath, folder = 'evestore/ai-try-on-garments') => {
  if (!isCloudinaryConfigured()) {
    const error = new Error('Cloudinary is not configured');
    error.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw error;
  }

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: 'image',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    });
    return result.secure_url;
  } catch (error) {
    console.error('Cloudinary garment upload error:', error.message);
    throw new Error('Failed to upload garment image for AI Try-On');
  }
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadImage,
  uploadGarmentImageFromPath,
};
