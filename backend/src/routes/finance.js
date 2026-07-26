const express = require('express');
const financeController = require('../controllers/financeController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.use(requireRole('admin', 'finance_manager'));

router.get('/payments', financeController.getPayments);
router.patch('/payments/:id/validate', financeController.validatePayment);
router.post('/refunds', financeController.createRefund);
router.get('/reports', financeController.getReports);

module.exports = router;
