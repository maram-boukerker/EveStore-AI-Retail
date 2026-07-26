const fs = require('fs');
const path = require('path');
const { uploadImage, cloudinary } = require('../utils/cloudinary');
const { PrismaClient } = require('@prisma/client');
const config = require('../config');

const prisma = new PrismaClient();
const publicDirectory = path.resolve(__dirname, '../../public');
const uploadsDirectory = path.join(publicDirectory, 'uploads');
const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

fs.mkdirSync(uploadsDirectory, { recursive: true });

const buildAbsoluteUrl = (_req, relativePath) => {
  const origin = String(config.backendPublicUrl || '').replace(/\/+$/, '');
  return `${origin}${relativePath}`;
};

const saveUploadedFile = (req) => {
  if (!req.file) {
    return null;
  }

  return buildAbsoluteUrl(req, `/uploads/${req.file.filename}`);
};

const removeLocalUpload = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== 'string') {
    return;
  }

  try {
    const parsedUrl = imageUrl.startsWith('http') ? new URL(imageUrl) : null;
    const pathname = parsedUrl?.pathname || imageUrl;

    if (!pathname.startsWith('/uploads/')) {
      return;
    }

    const filePath = path.join(publicDirectory, pathname.replace(/^\/+/, ''));

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.warn('Failed to remove local upload:', error.message);
  }
};

const uploadAvatar = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image data is required' });
    }

    let avatarUrl = image;

    if (image.startsWith('data:')) {
      if (hasCloudinaryConfig) {
        try {
          avatarUrl = await uploadImage(image, 'evestore/avatars');
        } catch (error) {
          console.warn('Falling back to inline avatar storage because image upload failed.');
          avatarUrl = image;
        }
      } else {
        avatarUrl = image;
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
    });

    res.json({
      id: user.id,
      avatar: user.avatar,
    });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ error: 'Failed to upload avatar' });
  }
};

const uploadImageFile = async (req, res) => {
  try {
    const fileUrl = saveUploadedFile(req);

    if (fileUrl) {
      return res.json({ url: fileUrl });
    }

    return res.status(400).json({ error: 'Image file is required' });
  } catch (error) {
    console.error('Generic image upload error:', error);
    return res.status(500).json({ error: 'Failed to upload image' });
  }
};

const uploadProductImage = async (req, res) => {
  try {
    const fileUrl = saveUploadedFile(req);

    if (fileUrl) {
      return res.json({ url: fileUrl });
    }

    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image file is required' });
    }

    let imageUrl = image;

    if (image.startsWith('data:')) {
      imageUrl = await uploadImage(image, 'evestore/products', [
        { width: 800, height: 800, crop: 'fill' },
        { quality: 'auto', fetch_format: 'auto' },
      ]);
    }

    res.json({ url: imageUrl });
  } catch (error) {
    console.error('Product image upload error:', error);
    res.status(500).json({ error: 'Failed to upload product image' });
  }
};

const deleteProductImage = async (req, res) => {
  try {
    const { publicId, imageUrl } = req.body;

    if (imageUrl) {
      removeLocalUpload(imageUrl);
      return res.json({ success: true });
    }

    if (!publicId) {
      return res.status(400).json({ error: 'Public ID or image URL is required' });
    }

    await cloudinary.uploader.destroy(publicId);
    res.json({ success: true });
  } catch (error) {
    console.error('Product image delete error:', error);
    res.status(500).json({ error: 'Failed to delete product image' });
  }
};

const uploadCategoryImage = async (req, res) => {
  try {
    const fileUrl = saveUploadedFile(req);

    if (fileUrl) {
      return res.json({ url: fileUrl });
    }

    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image file is required' });
    }

    let imageUrl = image;

    if (image.startsWith('data:')) {
      imageUrl = await uploadImage(image, 'evestore/categories', [
        { width: 600, height: 600, crop: 'fill' },
        { quality: 'auto', fetch_format: 'auto' },
      ]);
    }

    res.json({ url: imageUrl });
  } catch (error) {
    console.error('Category image upload error:', error);
    res.status(500).json({ error: 'Failed to upload category image' });
  }
};

const deleteCategoryImage = async (req, res) => {
  try {
    const { publicId, imageUrl } = req.body;

    if (imageUrl) {
      removeLocalUpload(imageUrl);
      return res.json({ success: true });
    }

    if (!publicId) {
      return res.status(400).json({ error: 'Public ID or image URL is required' });
    }

    await cloudinary.uploader.destroy(publicId);
    res.json({ success: true });
  } catch (error) {
    console.error('Category image delete error:', error);
    res.status(500).json({ error: 'Failed to delete category image' });
  }
};

const uploadCollectionImage = async (req, res) => {
  try {
    const fileUrl = saveUploadedFile(req);

    if (fileUrl) {
      return res.json({ url: fileUrl });
    }

    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image file is required' });
    }

    let imageUrl = image;

    if (image.startsWith('data:')) {
      imageUrl = await uploadImage(image, 'evestore/collections', [
        { width: 1200, height: 600, crop: 'fill' },
        { quality: 'auto', fetch_format: 'auto' },
      ]);
    }

    res.json({ url: imageUrl });
  } catch (error) {
    console.error('Collection image upload error:', error);
    res.status(500).json({ error: 'Failed to upload collection image' });
  }
};

const deleteCollectionImage = async (req, res) => {
  try {
    const { publicId, imageUrl } = req.body;

    if (imageUrl) {
      removeLocalUpload(imageUrl);
      return res.json({ success: true });
    }

    if (!publicId) {
      return res.status(400).json({ error: 'Public ID or image URL is required' });
    }

    await cloudinary.uploader.destroy(publicId);
    res.json({ success: true });
  } catch (error) {
    console.error('Collection image delete error:', error);
    res.status(500).json({ error: 'Failed to delete collection image' });
  }
};

const upload3DModel = async (req, res) => {
  try {
    const fileUrl = saveUploadedFile(req);

    if (fileUrl) {
      return res.json({
        url: fileUrl,
        filename: req.file?.filename || null,
      });
    }

    const { model } = req.body;

    if (typeof model === 'string' && model.trim() && !model.startsWith('data:')) {
      return res.json({
        url: model.trim(),
        filename: null,
      });
    }

    return res.status(400).json({ error: '3D model file is required' });
  } catch (error) {
    console.error('3D Model upload error:', error);
    res.status(500).json({ error: 'Failed to upload 3D model' });
  }
};

module.exports = {
  uploadAvatar,
  uploadImageFile,
  uploadProductImage,
  deleteProductImage,
  uploadCategoryImage,
  deleteCategoryImage,
  uploadCollectionImage,
  deleteCollectionImage,
  upload3DModel,
};
