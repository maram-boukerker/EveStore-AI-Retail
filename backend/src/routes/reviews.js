const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');

router.get('/', optionalAuth, reviewController.getReviews);
router.get('/product/:productId', reviewController.getProductReviews);
router.get('/:id', reviewController.getReviewById);

router.post('/', authenticate, reviewController.createReview);
router.patch('/:id', authenticate, reviewController.updateReview);
router.delete('/:id', authenticate, requireRole('admin'), reviewController.deleteReview);

router.patch('/:id/moderate', authenticate, requireRole('admin'), reviewController.moderateReview);
router.post('/:id/helpful', reviewController.markHelpful);

module.exports = router;
