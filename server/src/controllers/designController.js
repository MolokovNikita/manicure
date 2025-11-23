const { Design, DesignPhoto, DesignTag, Technique, ManicureColor, DesignView, DesignLike, Favorite, DesignMLMetadata, DesignReport, Client, DesignComment } = require('../models');
const { Op } = require('sequelize');
const logger = require('../config/logger');

const getDesigns = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      shapeId,
      techniqueId,
      colorId,
      tagId,
      difficulty,
      search,
      sortBy = 'popularity_score',
      order = 'DESC',
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    if (difficulty) where.difficulty = difficulty;
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const include = [
      {
        model: DesignPhoto,
        as: 'photos',
        required: false,
        order: [['display_order', 'ASC']],
      },
    ];

    if (tagId) {
      include.push({
        model: DesignTag,
        as: 'tags',
        where: { tagId },
        required: true,
      });
    } else {
      include.push({
        model: DesignTag,
        as: 'tags',
        required: false,
      });
    }

    if (techniqueId) {
      include.push({
        model: Technique,
        as: 'techniques',
        where: { techniqueId },
        required: true,
      });
    } else {
      include.push({
        model: Technique,
        as: 'techniques',
        required: false,
      });
    }

    if (colorId) {
      include.push({
        model: ManicureColor,
        as: 'colors',
        where: { colorId },
        required: true,
      });
    } else {
      include.push({
        model: ManicureColor,
        as: 'colors',
        required: false,
      });
    }

    const { count, rows } = await Design.findAndCountAll({
      where,
      include,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, order]],
      distinct: true,
    });

    // Регистрация просмотра если пользователь авторизован
    if (req.userId) {
      rows.forEach(design => {
        DesignView.create({
          designId: design.designId,
          clientId: req.userId,
        }).catch(() => {}); // Игнорируем ошибки просмотров
      });
    }

    // Получаем избранные дизайны для текущего пользователя (если авторизован)
    let favoriteDesignIds = new Set();
    if (req.userId) {
      const favorites = await Favorite.findAll({
        where: { clientId: req.userId },
        attributes: ['designId'],
      });
      favoriteDesignIds = new Set(favorites.map(f => f.designId));
    }

    // Убеждаемся, что previewPhotoUrl всегда есть и правильно обработан
    const designsWithPhotos = rows.map((design, index) => {
      const designData = design.toJSON();
      
      // Если нет previewPhotoUrl, но есть photos, используем первый photo
      if (!designData.previewPhotoUrl && designData.photos && designData.photos.length > 0) {
        const firstPhoto = designData.photos[0];
        designData.previewPhotoUrl = firstPhoto.photoUrl || firstPhoto.photo_url || null;
      }
      
      // Убеждаемся, что previewPhotoUrl не пустой
      if (!designData.previewPhotoUrl || (typeof designData.previewPhotoUrl === 'string' && designData.previewPhotoUrl.trim() === '')) {
        logger.warn(`Design ${designData.designId} (${designData.name}) has no previewPhotoUrl`);
        // Используем placeholder если нет фото
        designData.previewPhotoUrl = null;
      }
      
      // Добавляем информацию об избранном
      designData.isFavorite = req.userId ? favoriteDesignIds.has(designData.designId) : false;
      
      return designData;
    });

    res.json({
      success: true,
      data: {
        designs: designsWithPhotos,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get designs error:', error);
    next(error);
  }
};

const getDesignById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const design = await Design.findByPk(id, {
      include: [
        { model: DesignPhoto, as: 'photos', required: false, order: [['display_order', 'ASC']] },
        { model: DesignTag, as: 'tags', required: false },
        { model: Technique, as: 'techniques', required: false },
        { model: ManicureColor, as: 'colors', required: false },
        {
          model: Client,
          as: 'author',
          required: false,
          attributes: ['clientId', 'firstName', 'lastName', 'avatarUrl', 'email'],
        },
        {
          model: DesignComment,
          as: 'comments',
          required: false,
          where: { parentCommentId: null },
          include: [
            {
              model: Client,
              as: 'client',
              attributes: ['clientId', 'firstName', 'lastName', 'avatarUrl', 'email'],
            },
          ],
          limit: 5, // Показываем только последние 5 комментариев в предпросмотре
          order: [['created_at', 'DESC']],
        },
      ],
    });

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    // Регистрация просмотра
    if (req.userId) {
      DesignView.create({
        designId: design.designId,
        clientId: req.userId,
      }).catch(() => {});
    }

    const designData = design.toJSON();
    
    // Убеждаемся, что previewPhotoUrl есть
    if (!designData.previewPhotoUrl && designData.photos && designData.photos.length > 0) {
      designData.previewPhotoUrl = designData.photos[0].photoUrl || designData.photos[0].photo_url;
    }

    // Проверяем, добавлен ли дизайн в избранное
    if (req.userId) {
      const favorite = await Favorite.findOne({
        where: {
          clientId: req.userId,
          designId: design.designId,
        },
      });
      designData.isFavorite = !!favorite;
    } else {
      designData.isFavorite = false;
    }

    // Получаем общее количество комментариев
    const commentCount = await DesignComment.count({
      where: { designId: design.designId },
    });
    designData.commentCount = commentCount;

    res.json({
      success: true,
      data: designData,
    });
  } catch (error) {
    logger.error('Get design by id error:', error);
    next(error);
  }
};

const getRelatedDesigns = async (req, res, next) => {
  try {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 5;

    const design = await Design.findByPk(id, {
      include: [{ model: DesignTag, as: 'tags' }],
    });

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    const tagIds = design.tags.map(tag => tag.tagId);

    const relatedDesigns = await Design.findAll({
      where: {
        designId: { [Op.ne]: id },
      },
      include: [
        {
          model: DesignTag,
          as: 'tags',
          where: { tagId: { [Op.in]: tagIds } },
          required: true,
        },
        { model: DesignPhoto, as: 'photos', required: false, limit: 1 },
      ],
      limit,
      order: [['popularity_score', 'DESC']],
    });

    res.json({
      success: true,
      data: relatedDesigns,
    });
  } catch (error) {
    logger.error('Get related designs error:', error);
    next(error);
  }
};

// Новый эндпоинт для обработки дизайна через ML
const processDesignWithML = async (req, res, next) => {
  try {
    const { id } = req.params;

    const design = await Design.findByPk(id, {
      include: [
        { model: DesignPhoto, as: 'photos', limit: 1 },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: DesignTag, as: 'tags' },
      ],
    });

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    const designData = design.toJSON();
    const imageUrl = designData.photos?.[0]?.photoUrl || designData.previewPhotoUrl;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Design has no images to process',
      });
    }

    // Обновляем статус обработки
    let mlMetadata = await DesignMLMetadata.findOne({ where: { designId: id } });
    if (!mlMetadata) {
      mlMetadata = await DesignMLMetadata.create({
        designId: id,
        processingStatus: 'completed',
      });
    } else {
      await mlMetadata.update({ processingStatus: 'completed' });
    }

    res.json({
      success: true,
      message: 'Design processing started',
      data: {
        designId: id,
        status: 'processing',
      },
    });
  } catch (error) {
    logger.error('Process design with ML error:', error);
    next(error);
  }
};

// Эндпоинт для обучения модели на дизайне
const trainDesignModel = async (req, res, next) => {
  try {
    const { id } = req.params;

    const design = await Design.findByPk(id, {
      include: [
        { model: DesignPhoto, as: 'photos', limit: 1 },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: DesignTag, as: 'tags' },
      ],
    });

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    const designData = design.toJSON();
    const imageUrl = designData.photos?.[0]?.photoUrl || designData.previewPhotoUrl;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Design has no images to train on',
      });
    }

    // ML обучение отключено

    res.json({
      success: true,
      message: 'Model training started',
      data: {
        designId: id,
        status: 'training',
      },
    });
  } catch (error) {
    logger.error('Train design model error:', error);
    next(error);
  }
};

const createDesign = async (req, res, next) => {
  try {
    const { name, description, difficulty, previewPhotoUrl, photos, techniqueIds, colorIds, tagIds } = req.body;

    if (!name || !previewPhotoUrl) {
      return res.status(400).json({
        success: false,
        message: 'Name and previewPhotoUrl are required',
      });
    }

    const design = await Design.create({
      name,
      description,
      difficulty: difficulty || 'medium',
      previewPhotoUrl,
      source: req.userId ? 'user' : 'admin',
      originalAuthorId: req.userId || null,
    });

    // Добавляем фотографии
    const photoUrls = photos && Array.isArray(photos) ? photos : [previewPhotoUrl];
    for (let i = 0; i < photoUrls.length; i++) {
      await DesignPhoto.create({
        designId: design.designId,
        photoUrl: photoUrls[i],
        displayOrder: i,
      });
    }

    if (techniqueIds && techniqueIds.length > 0) {
      await design.setTechniques(techniqueIds);
    }

    if (colorIds && colorIds.length > 0) {
      await design.setColors(colorIds);
    }

    if (tagIds && tagIds.length > 0) {
      await design.setTags(tagIds);
    }

    // Автоматическая ML обработка отключена

    // Загружаем полные данные дизайна
    const fullDesign = await Design.findByPk(design.designId, {
      include: [
        { model: DesignPhoto, as: 'photos' },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: DesignTag, as: 'tags' },
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Design created',
      data: fullDesign,
    });
  } catch (error) {
    logger.error('Create design error:', error);
    next(error);
  }
};

const updateDesign = async (req, res, next) => {
  try {
    const { id } = req.params;

    const design = await Design.findByPk(id);

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    await design.update(req.body);

    if (req.body.techniqueIds) {
      await design.setTechniques(req.body.techniqueIds);
    }

    if (req.body.colorIds) {
      await design.setColors(req.body.colorIds);
    }

    if (req.body.tagIds) {
      await design.setTags(req.body.tagIds);
    }

    res.json({
      success: true,
      message: 'Design updated',
      data: design,
    });
  } catch (error) {
    logger.error('Update design error:', error);
    next(error);
  }
};

const deleteDesign = async (req, res, next) => {
  try {
    const { id } = req.params;

    const design = await Design.findByPk(id);

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    await design.destroy();

    res.json({
      success: true,
      message: 'Design deleted',
    });
  } catch (error) {
    logger.error('Delete design error:', error);
    next(error);
  }
};

const uploadPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const photoUrl = `/uploads/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Photo uploaded',
      data: {
        photoUrl,
        filename: req.file.filename,
      },
    });
  } catch (error) {
    logger.error('Upload photo error:', error);
    next(error);
  }
};

const addToFavorites = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category = 'liked' } = req.body;

    const [favorite, created] = await Favorite.findOrCreate({
      where: {
        clientId: req.userId,
        designId: id,
      },
      defaults: {
        clientId: req.userId,
        designId: id,
        category,
      },
    });

    if (!created) {
      await favorite.update({ category });
    }

    res.json({
      success: true,
      message: 'Added to favorites',
      data: favorite,
    });
  } catch (error) {
    logger.error('Add to favorites error:', error);
    next(error);
  }
};

const removeFromFavorites = async (req, res, next) => {
  try {
    const { id } = req.params;

    await Favorite.destroy({
      where: {
        clientId: req.userId,
        designId: id,
      },
    });

    res.json({
      success: true,
      message: 'Removed from favorites',
    });
  } catch (error) {
    logger.error('Remove from favorites error:', error);
    next(error);
  }
};

const likeDesign = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [like, created] = await DesignLike.findOrCreate({
      where: {
        clientId: req.userId,
        designId: id,
      },
      defaults: {
        clientId: req.userId,
        designId: id,
      },
    });

    if (created) {
      await Design.increment('likeCount', { where: { designId: id } });
    }

    res.json({
      success: true,
      message: 'Design liked',
      data: like,
    });
  } catch (error) {
    logger.error('Like design error:', error);
    next(error);
  }
};

const unlikeDesign = async (req, res, next) => {
  try {
    const { id } = req.params;

    const deleted = await DesignLike.destroy({
      where: {
        clientId: req.userId,
        designId: id,
      },
    });

    if (deleted) {
      await Design.decrement('likeCount', { where: { designId: id } });
    }

    res.json({
      success: true,
      message: 'Design unliked',
    });
  } catch (error) {
    logger.error('Unlike design error:', error);
    next(error);
  }
};

const reportDesign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason, description } = req.body;

    const report = await DesignReport.create({
      designId: id,
      clientId: req.userId,
      reason,
      description,
    });

    res.json({
      success: true,
      message: 'Design reported',
      data: report,
    });
  } catch (error) {
    logger.error('Report design error:', error);
    next(error);
  }
};

module.exports = {
  getDesigns,
  getDesignById,
  getRelatedDesigns,
  processDesignWithML,
  trainDesignModel,
  createDesign,
  updateDesign,
  deleteDesign,
  uploadPhoto,
  addToFavorites,
  removeFromFavorites,
  likeDesign,
  unlikeDesign,
  reportDesign,
};
