const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/profile', authenticate, userController.getMyProfile);
router.put('/profile', authenticate, userController.updateMyProfile);
router.put('/measurements', authenticate, userController.updateMyMeasurements);
router.put('/style-preferences', authenticate, userController.updateMyStylePreferences);
router.get('/', authenticate, requireAdmin, userController.getUsers);
router.get('/role/:role', authenticate, requireAdmin, userController.getUsersByRole);
router.get('/:id', authenticate, requireAdmin, userController.getUserById);
router.patch('/:id', authenticate, requireAdmin, userController.updateUser);
router.patch('/:id/role', authenticate, requireAdmin, userController.updateUserRole);
router.delete('/:id', authenticate, requireAdmin, userController.deleteUser);

module.exports = router;
