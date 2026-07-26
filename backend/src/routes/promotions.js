const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', authenticate, requireRole('admin', 'marketing_manager'), promotionController.getPromotions);
router.get('/:id', authenticate, requireRole('admin', 'marketing_manager'), promotionController.getPromotionById);
router.post('/', authenticate, requireRole('admin', 'marketing_manager'), promotionController.createPromotion);
router.patch('/:id', authenticate, requireRole('admin', 'marketing_manager'), promotionController.updatePromotion);
router.delete('/:id', authenticate, requireRole('admin', 'marketing_manager'), promotionController.deletePromotion);

module.exports = router;