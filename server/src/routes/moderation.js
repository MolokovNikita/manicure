const express = require('express');
const router = express.Router();
const moderationController = require('../controllers/moderationController');
const { authenticate } = require('../middleware/auth');
const { isModerator, isAdmin } = require('../middleware/authorize');

// Все роуты требуют аутентификации и прав модератора/админа
router.use(authenticate);
router.use(isModerator);

// Получить статистику модерации
router.get('/stats', moderationController.getModerationStats);

// Получить все дизайны на модерации
router.get('/submissions', moderationController.getSubmissionsForModeration);

// Получить дизайн на модерации по ID
router.get('/submissions/:id', moderationController.getSubmissionById);

// Получить дизайн для редактирования
router.get('/designs/:id', moderationController.getDesignForEdit);

// Одобрить дизайн (модератор/админ)
router.post('/submissions/:id/approve', moderationController.approveSubmission);

// Отклонить дизайн (модератор/админ)
router.post('/submissions/:id/reject', moderationController.rejectSubmission);

// Пометить дизайн как требующий внимания (модератор/админ)
router.post('/submissions/:id/flag', moderationController.flagSubmission);

// Редактировать дизайн (модератор/админ)
router.patch('/designs/:id', moderationController.updateDesign);

// Удалить дизайн (только админ)
router.delete('/designs/:id', isAdmin, moderationController.deleteDesign);

module.exports = router;

