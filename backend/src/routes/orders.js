const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');

router.get(
  '/export',
  authenticate,
  requireRole('admin', 'delivery_manager'),
  orderController.exportOrders
);
router.get('/', authenticate, orderController.getOrders);
router.get('/:id/invoice', authenticate, orderController.downloadOrderInvoice);
router.get('/:id', authenticate, orderController.getOrderById);

router.post('/', optionalAuth, orderController.createOrder);

router.patch('/:id/status', authenticate, requireRole('admin', 'delivery_manager', 'finance_manager'), orderController.updateOrderStatus);
router.patch(
  '/:id/delivery',
  authenticate,
  requireRole('admin', 'delivery_manager'),
  orderController.updateOrderDelivery
);
router.post(
  '/:id/tracking',
  authenticate,
  requireRole('admin', 'delivery_manager'),
  orderController.updateOrderTracking
);
router.post('/:id/cancel', authenticate, orderController.cancelOrder);
router.post('/:id/refund', authenticate, requireRole('admin', 'finance_manager'), orderController.refundOrder);

module.exports = router;
