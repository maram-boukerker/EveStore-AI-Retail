const { isFeatureEnabled } = require('../services/featureFlagService');

const requireFeatureEnabled = (key) => async (req, res, next) => {
  try {
    const enabled = await isFeatureEnabled(key);

    if (!enabled) {
      return res.status(403).json({
        error: `The ${key} feature is currently disabled.`,
        feature: key,
      });
    }

    return next();
  } catch (error) {
    console.error(`Feature flag check failed for "${key}":`, error);
    return res.status(500).json({ error: 'Unable to validate platform feature availability.' });
  }
};

module.exports = {
  requireFeatureEnabled,
};
