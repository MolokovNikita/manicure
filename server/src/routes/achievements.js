const express = require('express');
const router = express.Router();
const achievementController = require('../controllers/achievementController');
const { authenticate, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, achievementController.getAchievements);
router.get('/me', authenticate, achievementController.getMyAchievements);

module.exports = router;

