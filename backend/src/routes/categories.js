const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');

router.get('/', optionalAuth, categoryController.getCategories);
router.get('/:slug', optionalAuth, categoryController.getCategoryBySlug);

router.post('/', authenticate, requireRole('admin', 'catalogue_manager'), categoryController.createCategory);
router.put('/:id', authenticate, requireRole('admin', 'catalogue_manager'), categoryController.updateCategory);
router.patch('/:id', authenticate, requireRole('admin', 'catalogue_manager'), categoryController.updateCategory);
router.delete('/:id', authenticate, requireRole('admin', 'catalogue_manager'), categoryController.deleteCategory);

module.exports = router;
