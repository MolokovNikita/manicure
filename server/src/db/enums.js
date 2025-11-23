// ENUM типы для Sequelize
module.exports = {
  colorTemperature: ['warm', 'cold', 'neutral'],
  difficultyLevel: ['easy', 'medium', 'hard', 'expert'],
  notificationType: ['reminder', 'new_design', 'achievement', 'system', 'moderation', 'comment_reply'],
  notificationStatus: ['unread', 'read', 'archived'],
  favoriteCategory: ['liked', 'want_to_try', 'inspiration'],
  moderationStatus: ['pending', 'approved', 'rejected', 'flagged'],
  contentSource: ['admin', 'user', 'scraped', 'imported'],
  userRole: ['user', 'moderator', 'admin'],
};

