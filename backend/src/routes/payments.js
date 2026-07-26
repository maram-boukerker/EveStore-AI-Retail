const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/chargily/initiate', authenticate, paymentController.initiateChargilyPayment);
router.post('/chargily/sync', authenticate, paymentController.syncChargilyPayment);
router.post('/chargily/webhook', paymentController.chargilyWebhook);

module.exports = router;
