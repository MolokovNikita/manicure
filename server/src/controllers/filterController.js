const { DesignTag, ManicureColor, Technique } = require('../models');
const logger = require('../config/logger');

/**
 * Получить все теги
 */
const getTags = async (req, res, next) => {
  try {
    const tags = await DesignTag.findAll({
      order: [['usageCount', 'DESC'], ['name', 'ASC']],
    });

    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    logger.error('Get tags error:', error);
    next(error);
  }
};

/**
 * Получить все цвета
 */
const getColors = async (req, res, next) => {
  try {
    const colors = await ManicureColor.findAll({
      order: [['isPopular', 'DESC'], ['name', 'ASC']],
    });

    res.json({
      success: true,
      data: colors,
    });
  } catch (error) {
    logger.error('Get colors error:', error);
    next(error);
  }
};

/**
 * Получить все техники
 */
const getTechniques = async (req, res, next) => {
  try {
    const techniques = await Technique.findAll({
      order: [['popularityScore', 'DESC'], ['name', 'ASC']],
    });

    res.json({
      success: true,
      data: techniques,
    });
  } catch (error) {
    logger.error('Get techniques error:', error);
    next(error);
  }
};

module.exports = {
  getTags,
  getColors,
  getTechniques,
};

