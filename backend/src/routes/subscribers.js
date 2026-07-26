const express = require('express');
const router = express.Router();
const subscriberController = require('../controllers/subscriberController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', authenticate, requireRole('admin', 'marketing_manager'), subscriberController.getSubscribers);
router.get('/:id', authenticate, requireRole('admin', 'marketing_manager'), subscriberController.getSubscriberById);
router.post('/', subscriberController.createSubscriber);
router.patch('/:id/unsubscribe', subscriberController.unsubscribe);
router.delete('/:id', authenticate, requireRole('admin', 'marketing_manager'), subscriberController.deleteSubscriber);

module.exports = router;