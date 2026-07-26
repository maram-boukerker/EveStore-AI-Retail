const express = require('express');
const router = express.Router();
const returnController = require('../controllers/returnController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', authenticate, returnController.getReturns);
router.get('/all', authenticate, requireRole('admin'), returnController.getAllReturns);
router.get('/:id', authenticate, returnController.getReturnById);
router.post('/', authenticate, returnController.createReturn);
router.patch('/:id/cancel', authenticate, returnController.cancelReturn);
router.patch('/:id/process', authenticate, requireRole('admin'), returnController.processReturn);

module.exports = router;
