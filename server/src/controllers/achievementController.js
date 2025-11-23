const { Achievement, ClientAchievement } = require('../models');
const logger = require('../config/logger');

const getAchievements = async (req, res, next) => {
  try {
    const achievements = await Achievement.findAll({
      order: [['points', 'DESC']],
    });

    res.json({
      success: true,
      data: achievements,
    });
  } catch (error) {
    logger.error('Get achievements error:', error);
    next(error);
  }
};

const getMyAchievements = async (req, res, next) => {
  try {
    const clientAchievements = await ClientAchievement.findAll({
      where: { clientId: req.userId },
      include: [{ 
        model: Achievement,
        as: 'achievement',
        required: false,
      }],
      order: [['earned_at', 'DESC']],
    });

    res.json({
      success: true,
      data: clientAchievements,
    });
  } catch (error) {
    logger.error('Get my achievements error:', error);
    next(error);
  }
};

module.exports = {
  getAchievements,
  getMyAchievements,
};

