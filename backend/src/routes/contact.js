const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.post('/', contactController.submitContact);
router.get('/mine', authenticate, contactController.getMyContacts);
router.get('/', authenticate, requireAdmin, contactController.getContacts);
router.get('/:id', authenticate, requireAdmin, contactController.getContactById);
router.patch('/:id', authenticate, requireAdmin, contactController.updateContact);
router.post('/:id/reply', authenticate, requireAdmin, contactController.replyContact);

module.exports = router;
