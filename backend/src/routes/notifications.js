const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

router.get('/stream', notificationController.getNotificationStream);

router.use(authenticate);

router.get('/preferences', notificationController.getNotificationPreferences);
router.patch('/preferences', notificationController.patchNotificationPreferences);
router.get('/', notificationController.getNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.post('/mark-all-read', notificationController.markAllAsRead);
router.patch('/:id/read', notificationController.markAsRead);

module.exports = router;
