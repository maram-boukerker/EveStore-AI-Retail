const express = require('express');
const router = express.Router();
const collectionController = require('../controllers/collectionController');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');

router.get('/', optionalAuth, collectionController.getCollections);
router.get('/:slug', collectionController.getCollectionBySlug);

router.post('/', authenticate, requireRole('admin', 'catalogue_manager'), collectionController.createCollection);
router.put('/:id', authenticate, requireRole('admin', 'catalogue_manager'), collectionController.updateCollection);
router.patch('/:id', authenticate, requireRole('admin', 'catalogue_manager'), collectionController.updateCollection);
router.delete('/:id', authenticate, requireRole('admin', 'catalogue_manager'), collectionController.deleteCollection);

module.exports = router;
