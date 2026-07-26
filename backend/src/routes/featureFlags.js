const express = require('express');
const router = express.Router();
const { getFeatureFlags } = require('../services/featureFlagService');

router.get('/', async (req, res) => {
  try {
    const flags = await getFeatureFlags();
    res.json(flags);
  } catch (error) {
    console.error('Get public feature flags error:', error);
    res.status(500).json({ error: 'Failed to load feature flags' });
  }
});

module.exports = router;
