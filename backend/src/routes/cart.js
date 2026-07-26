const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

router.post('/validate-promo', cartController.validatePromo);
router.get('/', authenticate, cartController.getCart);
router.post('/items', authenticate, cartController.addItem);
router.patch('/items/:id', authenticate, cartController.updateItem);
router.delete('/items/:id', authenticate, cartController.removeItem);
router.delete('/', authenticate, cartController.clearCart);

module.exports = router;
