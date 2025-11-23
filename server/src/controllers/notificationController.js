const { Notification } = require('../models');
const { Op } = require('sequelize');
const logger = require('../config/logger');

const getNotifications = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const where = { clientId: req.userId };
    if (type) where.type = type;
    if (status) where.status = status;

    const { count, rows } = await Notification.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
    });

    res.json({
      success: true,
      data: {
        notifications: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get notifications error:', error);
    next(error);
  }
};

const updateNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const notification = await Notification.findOne({
      where: {
        notificationId: id,
        clientId: req.userId,
      },
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    await notification.update({
      status: status || notification.status,
      readAt: status === 'read' ? new Date() : notification.readAt,
    });

    res.json({
      success: true,
      message: 'Notification updated',
      data: notification,
    });
  } catch (error) {
    logger.error('Update notification error:', error);
    next(error);
  }
};

module.exports = {
  getNotifications,
  updateNotification,
};

