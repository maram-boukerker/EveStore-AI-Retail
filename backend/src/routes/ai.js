const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { optionalAuth } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

router.post('/', optionalAuth, imageUpload.single('image'), aiController.createTryOn);

module.exports = router;
