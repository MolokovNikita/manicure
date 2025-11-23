const bcrypt = require('bcrypt');
const { Client, ProfileSetting, Favorite, Design, DesignPhoto, ClientAchievement, Achievement } = require('../models');
const logger = require('../config/logger');

const getProfile = async (req, res, next) => {
  try {
    const client = await Client.findByPk(req.userId, {
      attributes: { exclude: ['passwordHash'] },
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client not found',
      });
    }

    res.json({
      success: true,
      data: client,
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const client = await Client.findByPk(req.userId);
    
    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client not found',
      });
    }

    const { firstName, lastName, phone, bio, preferredColorTemperature, avatarUrl } = req.body;
    
    await client.update({
      firstName: firstName || client.firstName,
      lastName: lastName !== undefined ? lastName : client.lastName,
      phone: phone || client.phone,
      bio: bio !== undefined ? bio : client.bio,
      preferredColorTemperature: preferredColorTemperature || client.preferredColorTemperature,
      avatarUrl: avatarUrl || client.avatarUrl,
    });

    res.json({
      success: true,
      message: 'Profile updated',
      data: client,
    });
  } catch (error) {
    logger.error('Update profile error:', error);
    next(error);
  }
};

const getSettings = async (req, res, next) => {
  try {
    const settings = await ProfileSetting.findOne({
      where: { clientId: req.userId },
    });

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'Settings not found',
      });
    }

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    logger.error('Get settings error:', error);
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settings = await ProfileSetting.findOne({
      where: { clientId: req.userId },
    });

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'Settings not found',
      });
    }

    await settings.update(req.body);

    res.json({
      success: true,
      message: 'Settings updated',
      data: settings,
    });
  } catch (error) {
    logger.error('Update settings error:', error);
    next(error);
  }
};

const getFavorites = async (req, res, next) => {
  try {
    const favorites = await Favorite.findAll({
      where: { clientId: req.userId },
      include: [
        {
          model: Design,
          as: 'design',
          include: [
            {
              model: DesignPhoto,
              as: 'photos',
              required: false,
              order: [['display_order', 'ASC']],
            },
          ],
        },
      ],
      order: [['added_at', 'DESC']],
    });

    // Форматируем данные для фронтенда
    const formattedFavorites = favorites.map((fav) => {
      const design = fav.design;
      if (!design) return null;

      // Получаем previewPhotoUrl
      let previewPhotoUrl = design.previewPhotoUrl;
      if (!previewPhotoUrl && design.photos && design.photos.length > 0) {
        previewPhotoUrl = design.photos[0].photoUrl;
      }

      return {
        favoriteId: fav.favoriteId,
        designId: design.designId,
        name: design.name,
        description: design.description,
        difficulty: design.difficulty,
        previewPhotoUrl,
        category: fav.category,
        addedAt: fav.addedAt,
        photos: design.photos || [],
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: formattedFavorites,
      count: formattedFavorites.length,
    });
  } catch (error) {
    logger.error('Get favorites error:', error);
    next(error);
  }
};

const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Avatar file is required',
      });
    }

    const client = await Client.findByPk(req.userId);
    
    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client not found',
      });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    
    await client.update({ avatarUrl });

    res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: {
        avatarUrl,
      },
    });
  } catch (error) {
    logger.error('Upload avatar error:', error);
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long',
      });
    }

    const client = await Client.findByPk(req.userId);
    
    if (!client || !client.passwordHash) {
      return res.status(404).json({
        success: false,
        message: 'Client not found',
      });
    }

    // Проверяем текущий пароль
    const isValidPassword = await bcrypt.compare(currentPassword, client.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Хешируем новый пароль
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    
    await client.update({ passwordHash: newPasswordHash });

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    logger.error('Change password error:', error);
    next(error);
  }
};

const changeEmail = async (req, res, next) => {
  try {
    const { newEmail, password } = req.body;

    if (!newEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'New email and password are required',
      });
    }

    // Проверка формата email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
    }

    const client = await Client.findByPk(req.userId);
    
    if (!client || !client.passwordHash) {
      return res.status(404).json({
        success: false,
        message: 'Client not found',
      });
    }

    // Проверяем пароль
    const isValidPassword = await bcrypt.compare(password, client.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Password is incorrect',
      });
    }

    // Проверяем, не занят ли новый email
    const existingClient = await Client.findOne({ where: { email: newEmail } });
    if (existingClient && existingClient.clientId !== req.userId) {
      return res.status(400).json({
        success: false,
        message: 'Email already in use',
      });
    }

    await client.update({ email: newEmail });

    res.json({
      success: true,
      message: 'Email changed successfully',
      data: {
        email: newEmail,
      },
    });
  } catch (error) {
    logger.error('Change email error:', error);
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
  changeEmail,
  getSettings,
  updateSettings,
  getFavorites,
};

/**
 * Получить публичный профиль пользователя
 */
const getPublicProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const client = await Client.findByPk(userId, {
      attributes: {
        exclude: ['passwordHash', 'email', 'phone', 'dateOfBirth'],
      },
      include: [
        {
          model: Achievement,
          as: 'achievements',
          through: {
            attributes: ['earnedAt', 'progressValue', 'isDisplayed'],
          },
          where: {
            '$achievements.ClientAchievement.isDisplayed$': true,
          },
          required: false,
        },
      ],
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Получаем статистику
    const favoritesCount = await Favorite.count({
      where: { clientId: userId },
    });

    const authoredDesignsCount = await Design.count({
      where: { originalAuthorId: userId },
    });

    const historyCount = await require('../models').ManicureHistory.count({
      where: { clientId: userId },
    });

    // Получаем избранные дизайны (публичные)
    const favorites = await Favorite.findAll({
      where: { clientId: userId },
      include: [
        {
          model: Design,
          as: 'design',
          include: [
            {
              model: DesignPhoto,
              as: 'photos',
              required: false,
              limit: 1,
            },
          ],
          required: false,
        },
      ],
      limit: 20,
      order: [['addedAt', 'DESC']],
    });

    const formattedFavorites = favorites
      .filter(fav => fav.design)
      .map((fav) => {
        const design = fav.design;
        let previewPhotoUrl = design.previewPhotoUrl;
        if (!previewPhotoUrl && design.photos && design.photos.length > 0) {
          previewPhotoUrl = design.photos[0].photoUrl;
        }

        return {
          favoriteId: fav.favoriteId,
          designId: design.designId,
          name: design.name,
          description: design.description,
          difficulty: design.difficulty,
          previewPhotoUrl,
          category: fav.category,
          addedAt: fav.addedAt,
        };
      });

    // Получаем созданные дизайны
    const authoredDesigns = await Design.findAll({
      where: { originalAuthorId: userId },
      include: [
        {
          model: DesignPhoto,
          as: 'photos',
          required: false,
          limit: 1,
        },
      ],
      limit: 20,
      order: [['createdAt', 'DESC']],
    });

    const formattedAuthoredDesigns = authoredDesigns.map((design) => {
      let previewPhotoUrl = design.previewPhotoUrl;
      if (!previewPhotoUrl && design.photos && design.photos.length > 0) {
        previewPhotoUrl = design.photos[0].photoUrl;
      }

      return {
        designId: design.designId,
        name: design.name,
        description: design.description,
        difficulty: design.difficulty,
        previewPhotoUrl,
        viewCount: design.viewCount,
        likeCount: design.likeCount,
        createdAt: design.createdAt,
      };
    });

    res.json({
      success: true,
      data: {
        client: {
          clientId: client.clientId,
          firstName: client.firstName,
          lastName: client.lastName,
          avatarUrl: client.avatarUrl,
          bio: client.bio,
          reputationScore: client.reputationScore,
          totalDesignsAdded: client.totalDesignsAdded,
          isVerified: client.isVerified,
          registrationDate: client.registrationDate,
          preferredColorTemperature: client.preferredColorTemperature,
        },
        statistics: {
          favoritesCount,
          authoredDesignsCount,
          historyCount,
          achievementsCount: client.achievements?.length || 0,
        },
        favorites: formattedFavorites,
        authoredDesigns: formattedAuthoredDesigns,
        achievements: client.achievements || [],
      },
    });
  } catch (error) {
    logger.error('Get public profile error:', error);
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
  changePassword,
  changeEmail,
  uploadAvatar,
  getFavorites,
  getPublicProfile,
};

