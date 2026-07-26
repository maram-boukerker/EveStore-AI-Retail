const express = require('express');
const router = express.Router();
const addressController = require('../controllers/addressController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, addressController.getAddresses);
router.get('/:id', authenticate, addressController.getAddressById);
router.post('/', authenticate, addressController.createAddress);
router.patch('/:id', authenticate, addressController.updateAddress);
router.delete('/:id', authenticate, addressController.deleteAddress);
router.post('/:id/set-default', authenticate, addressController.setDefaultAddress);

module.exports = router;