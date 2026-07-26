const express = require('express');
const marketingController = require('../controllers/marketingController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/personalized', authenticate, marketingController.getPersonalizedPromotion);

router.use(authenticate);
router.use(requireRole('admin', 'marketing_manager'));

router.get('/featured', marketingController.getFeaturedProducts);
router.put('/featured', marketingController.updateFeaturedProducts);
router.get('/segments', marketingController.getSegments);
router.post('/segments', marketingController.createSegment);
router.patch('/segments/:id', marketingController.updateSegment);
router.delete('/segments/:id', marketingController.deleteSegment);
router.get('/promotions/export', marketingController.exportPromotions);

module.exports = router;
