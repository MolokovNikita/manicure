const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { Client } = require('../models');
const logger = require('../config/logger');

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const decoded = jwt.verify(token, config.jwt.accessSecret);
    const client = await Client.findByPk(decoded.clientId);
    
    if (!client) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    req.user = client;
    req.userId = client.clientId;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired',
      });
    }
    
    logger.error('Auth middleware error:', error);
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (token) {
      const decoded = jwt.verify(token, config.jwt.accessSecret);
      const client = await Client.findByPk(decoded.clientId);
      if (client) {
        req.user = client;
        req.userId = client.clientId;
      }
    }
    next();
  } catch (error) {
    // Игнорируем ошибки для optional auth
    next();
  }
};

module.exports = { authenticate, optionalAuth };

