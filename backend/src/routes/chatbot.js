const express = require('express');
const router = express.Router();
const { chatWithBot } = require('../controllers/chatbotController');

// Chat endpoint (main conversation)
router.post('/message', chatWithBot);

// Keep these as placeholders for now (optional)
router.get('/history', (req, res) => {
  res.json({ history: [] });
});

router.post('/feedback', (req, res) => {
  res.json({ success: true });
});

module.exports = router;