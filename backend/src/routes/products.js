const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { requireFeatureEnabled } = require('../middleware/featureFlags');

router.get('/', optionalAuth, productController.getProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/best-sellers', productController.getBestSellerProducts);
router.get('/suggestions', productController.getProductSuggestions);
router.get(
  '/export',
  authenticate,
  requireRole('admin', 'catalogue_manager'),
  productController.exportProducts
);
router.post(
  '/import',
  authenticate,
  requireRole('admin', 'catalogue_manager'),
  productController.importProducts
);
router.get('/:slug', optionalAuth, productController.getProductBySlug);

router.post('/', authenticate, requireRole('admin', 'catalogue_manager'), productController.createProduct);
router.patch('/:id', authenticate, requireRole('admin', 'catalogue_manager'), productController.updateProduct);
router.patch(
  '/:id/ar-content',
  authenticate,
  requireRole('admin', 'ar_3d_developer'),
  requireFeatureEnabled('ar'),
  productController.updateProductArContent
);
router.delete('/:id', authenticate, requireRole('admin', 'catalogue_manager'), productController.deleteProduct);

module.exports = router;
