const express = require('express');
const router = express.Router();
const wishlistController = require('../controllers/wishlistController');
const { authenticate, optionalAuth } = require('../middleware/auth');

router.get('/', authenticate, wishlistController.getWishlist);
router.post('/', authenticate, wishlistController.addToWishlist);
router.delete('/:productId', authenticate, wishlistController.removeFromWishlist);
router.get('/check/:productId', authenticate, wishlistController.checkWishlist);
router.get('/shared/:token', wishlistController.getSharedWishlist);

module.exports = router;