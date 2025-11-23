const logger = require('../config/logger');

/**
 * Middleware для проверки прав администратора
 */
const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required',
    });
  }

  next();
};

/**
 * Middleware для проверки прав модератора или администратора
 */
const isModerator = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (req.user.role !== 'moderator' && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Moderator or admin access required',
    });
  }

  next();
};

module.exports = { isAdmin, isModerator };

