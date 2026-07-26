const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const { authenticate, requireRole } = require('../middleware/auth');
const { requireFeatureEnabled } = require('../middleware/featureFlags');
const { imageUpload, modelUpload } = require('../middleware/upload');

router.post('/avatar', authenticate, uploadController.uploadAvatar);

router.post(
  '/',
  authenticate,
  requireRole('admin', 'catalogue_manager', 'marketing_manager'),
  imageUpload.single('image'),
  uploadController.uploadImageFile
);

router.post(
  '/product-image',
  authenticate,
  requireRole('admin', 'catalogue_manager'),
  imageUpload.single('image'),
  uploadController.uploadProductImage
);
router.delete('/product-image', authenticate, requireRole('admin', 'catalogue_manager'), uploadController.deleteProductImage);

router.post(
  '/category-image',
  authenticate,
  requireRole('admin', 'catalogue_manager'),
  imageUpload.single('image'),
  uploadController.uploadCategoryImage
);
router.delete('/category-image', authenticate, requireRole('admin', 'catalogue_manager'), uploadController.deleteCategoryImage);

router.post(
  '/collection-image',
  authenticate,
  requireRole('admin', 'catalogue_manager'),
  imageUpload.single('image'),
  uploadController.uploadCollectionImage
);
router.delete('/collection-image', authenticate, requireRole('admin', 'catalogue_manager'), uploadController.deleteCollectionImage);

router.post(
  '/3d-model',
  authenticate,
  requireRole('admin', 'ar_3d_developer'),
  requireFeatureEnabled('ar'),
  modelUpload.single('model'),
  uploadController.upload3DModel
);

module.exports = router;
