const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/me', authenticate, clientController.getProfile);
router.patch('/me', authenticate, clientController.updateProfile);
router.post('/me/avatar', authenticate, upload.single('avatar'), clientController.uploadAvatar);
router.post('/me/change-password', authenticate, clientController.changePassword);
router.post('/me/change-email', authenticate, clientController.changeEmail);
router.get('/me/settings', authenticate, clientController.getSettings);
router.patch('/me/settings', authenticate, clientController.updateSettings);
router.get('/me/favorites', authenticate, clientController.getFavorites);

// Public profile route (no authentication required)
router.get('/:userId', clientController.getPublicProfile);

module.exports = router;

