const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const analyticsController = require('../controllers/analyticsController');
const { authenticate, requireAdmin, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get(
  '/notifications',
  requireRole(
    'admin',
    'catalogue_manager',
    'finance_manager',
    'marketing_manager',
    'delivery_manager',
    'ar_3d_developer'
  ),
  adminController.getNotifications
);
router.post(
  '/notifications/read',
  requireRole(
    'admin',
    'catalogue_manager',
    'finance_manager',
    'marketing_manager',
    'delivery_manager',
    'ar_3d_developer'
  ),
  adminController.markNotificationsRead
);

router.get(
  '/delivery-zones',
  requireRole('admin', 'delivery_manager'),
  adminController.getDeliveryZones
);
router.put(
  '/delivery-zones/:id',
  requireRole('admin', 'delivery_manager'),
  adminController.updateDeliveryZone
);
router.get(
  '/ar-export',
  requireRole('admin', 'ar_3d_developer'),
  analyticsController.exportArAssets
);

router.use(requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/analytics', adminController.getAnalytics);
router.get('/settings', adminController.getSettings);
router.patch('/settings', adminController.updateSettings);
router.get('/delivery-settings', adminController.getDeliverySettings);
router.put('/delivery-settings', adminController.updateDeliverySettings);
router.get('/feature-flags', adminController.getFeatureFlags);
router.put('/feature-flags/:key', adminController.updateFeatureFlagSetting);
router.get('/sessions', adminController.getActiveSessions);
router.delete('/sessions/:id', adminController.revokeSession);
router.get('/failed-logins', adminController.getFailedLogins);
router.delete('/failed-logins/:id', adminController.clearFailedLoginAttempt);
router.delete('/failed-logins', adminController.clearFailedLogins);
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;
