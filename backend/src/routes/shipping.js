const express = require('express');
const router = express.Router();
const shippingController = require('../controllers/shippingController');

router.get('/config', shippingController.getConfig);

module.exports = router;
