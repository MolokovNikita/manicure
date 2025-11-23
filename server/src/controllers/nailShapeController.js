const { NailShape } = require('../models');
const logger = require('../config/logger');

const getNailShapes = async (req, res, next) => {
  try {
    const shapes = await NailShape.findAll({
      order: [['popularityScore', 'DESC']],
    });

    res.json({
      success: true,
      data: shapes,
    });
  } catch (error) {
    logger.error('Get nail shapes error:', error);
    next(error);
  }
};

module.exports = { getNailShapes };

