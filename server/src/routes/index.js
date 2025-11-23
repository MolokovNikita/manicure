const express = require('express');
const router = express.Router();

// Импорт роутов
const authRoutes = require('./auth');
const clientRoutes = require('./clients');
const designRoutes = require('./designs');
const historyRoutes = require('./history');
const ugcRoutes = require('./ugc');
const achievementRoutes = require('./achievements');
const notificationRoutes = require('./notifications');
const nailShapeRoutes = require('./nailShapes');
const moderationRoutes = require('./moderation');
const filterRoutes = require('./filters');

// Подключение роутов
router.use('/auth', authRoutes);
router.use('/clients', clientRoutes);
router.use('/designs', designRoutes);
router.use('/history', historyRoutes);
router.use('/ugc', ugcRoutes);
router.use('/achievements', achievementRoutes);
router.use('/notifications', notificationRoutes);
router.use('/nail-shapes', nailShapeRoutes);
router.use('/moderation', moderationRoutes);
router.use('/filters', filterRoutes);

module.exports = router;

