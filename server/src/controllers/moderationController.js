const {
  UserSubmittedDesign,
  UserDesignPhoto,
  UserDesignMetadata,
  Design,
  DesignPhoto,
  DesignTechniquesMap,
  DesignColor,
  DesignMaterial,
  DesignTagsMap,
  Client,
  Technique,
  ManicureColor,
  Material,
  DesignTag,
  NailShape,
} = require('../models');
const logger = require('../config/logger');

/**
 * Получить все дизайны на модерации
 */
const getSubmissionsForModeration = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (status) {
      where.status = status;
    }

    const { count, rows } = await UserSubmittedDesign.findAndCountAll({
      where,
      include: [
        { model: Client, as: 'client', attributes: ['clientId', 'firstName', 'lastName', 'email'] },
        { model: UserDesignPhoto, as: 'photos' },
        { model: UserDesignMetadata, as: 'metadata' },
        { model: Client, as: 'reviewer', attributes: ['clientId', 'firstName', 'lastName'] },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['submittedAt', 'DESC']],
      distinct: true,
    });

    res.json({
      success: true,
      data: {
        submissions: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get submissions for moderation error:', error);
    next(error);
  }
};

/**
 * Получить дизайн на модерации по ID
 */
const getSubmissionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const submission = await UserSubmittedDesign.findByPk(id, {
      include: [
        { model: Client, as: 'client', attributes: ['clientId', 'firstName', 'lastName', 'email', 'avatarUrl'] },
        { model: UserDesignPhoto, as: 'photos' },
        { model: UserDesignMetadata, as: 'metadata' },
        { model: Client, as: 'reviewer', attributes: ['clientId', 'firstName', 'lastName'] },
        { model: Design, as: 'approvedDesign' },
      ],
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    res.json({
      success: true,
      data: submission,
    });
  } catch (error) {
    logger.error('Get submission by id error:', error);
    next(error);
  }
};

/**
 * Одобрить дизайн и создать его в каталоге
 */
const approveSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { moderationNotes } = req.body;

    const submission = await UserSubmittedDesign.findByPk(id, {
      include: [
        { model: UserDesignPhoto, as: 'photos' },
        { model: UserDesignMetadata, as: 'metadata' },
      ],
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    if (submission.status === 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Submission already approved',
      });
    }

    // Создаем дизайн в каталоге
    const design = await Design.create({
      name: submission.name,
      description: submission.description,
      difficulty: submission.difficulty,
      previewPhotoUrl: submission.photos[0]?.photoUrl || '',
      source: 'user',
      originalAuthorId: submission.clientId,
    });

    // Копируем фотографии
    if (submission.photos && submission.photos.length > 0) {
      const designPhotos = submission.photos.map((photo, index) => ({
        designId: design.designId,
        photoUrl: photo.photoUrl,
        displayOrder: index,
      }));
      await DesignPhoto.bulkCreate(designPhotos);
    }

    // Добавляем связи с техниками, цветами, материалами и тегами
    if (submission.metadata) {
      if (submission.metadata.techniqueIds && submission.metadata.techniqueIds.length > 0) {
        const techniqueMaps = submission.metadata.techniqueIds.map((techId) => ({
          designId: design.designId,
          techniqueId: techId,
        }));
        await DesignTechniquesMap.bulkCreate(techniqueMaps);
      }

      if (submission.metadata.colorIds && submission.metadata.colorIds.length > 0) {
        const colorMaps = submission.metadata.colorIds.map((colorId) => ({
          designId: design.designId,
          colorId: colorId,
        }));
        await DesignColor.bulkCreate(colorMaps);
      }

      if (submission.metadata.materialIds && submission.metadata.materialIds.length > 0) {
        const materialMaps = submission.metadata.materialIds.map((materialId) => ({
          designId: design.designId,
          materialId: materialId,
        }));
        await DesignMaterial.bulkCreate(materialMaps);
      }

      if (submission.metadata.tagIds && submission.metadata.tagIds.length > 0) {
        const tagMaps = submission.metadata.tagIds.map((tagId) => ({
          designId: design.designId,
          tagId: tagId,
        }));
        await DesignTagsMap.bulkCreate(tagMaps);
      }
    }

    // Обновляем submission
    await submission.update({
      status: 'approved',
      approvedDesignId: design.designId,
      reviewedAt: new Date(),
      reviewedBy: req.userId,
      moderationNotes: moderationNotes || submission.moderationNotes,
    });

    // Увеличиваем счетчик добавленных дизайнов у пользователя
    await Client.increment('totalDesignsAdded', {
      where: { clientId: submission.clientId },
    });

    res.json({
      success: true,
      message: 'Submission approved and design created',
      data: { design, submission },
    });
  } catch (error) {
    logger.error('Approve submission error:', error);
    next(error);
  }
};

/**
 * Отклонить дизайн
 */
const rejectSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { moderationNotes } = req.body;

    if (!moderationNotes) {
      return res.status(400).json({
        success: false,
        message: 'Moderation notes are required for rejection',
      });
    }

    const submission = await UserSubmittedDesign.findByPk(id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    if (submission.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Submission already rejected',
      });
    }

    await submission.update({
      status: 'rejected',
      reviewedAt: new Date(),
      reviewedBy: req.userId,
      moderationNotes,
    });

    res.json({
      success: true,
      message: 'Submission rejected',
      data: submission,
    });
  } catch (error) {
    logger.error('Reject submission error:', error);
    next(error);
  }
};

/**
 * Пометить дизайн как требующий внимания
 */
const flagSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { moderationNotes } = req.body;

    const submission = await UserSubmittedDesign.findByPk(id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    await submission.update({
      status: 'flagged',
      reviewedAt: new Date(),
      reviewedBy: req.userId,
      moderationNotes: moderationNotes || submission.moderationNotes,
    });

    res.json({
      success: true,
      message: 'Submission flagged',
      data: submission,
    });
  } catch (error) {
    logger.error('Flag submission error:', error);
    next(error);
  }
};

/**
 * Получить дизайн для редактирования
 */
const getDesignForEdit = async (req, res, next) => {
  try {
    const { id } = req.params;

    const design = await Design.findByPk(id, {
      include: [
        { model: DesignPhoto, as: 'photos', order: [['displayOrder', 'ASC']] },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: Material, as: 'materials' },
        { model: DesignTag, as: 'tags' },
        { model: Client, as: 'author', attributes: ['clientId', 'firstName', 'lastName', 'email'] },
      ],
    });

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    res.json({
      success: true,
      data: design,
    });
  } catch (error) {
    logger.error('Get design for edit error:', error);
    next(error);
  }
};

/**
 * Редактировать дизайн (только админ/модератор)
 */
const updateDesign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      difficulty,
      isFeatured,
      previewPhotoUrl,
      techniqueIds,
      colorIds,
      tagIds,
      materialIds,
      photos,
    } = req.body;

    const design = await Design.findByPk(id, {
      include: [
        { model: DesignPhoto, as: 'photos' },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: Material, as: 'materials' },
        { model: DesignTag, as: 'tags' },
      ],
    });

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    // Обновляем базовые поля
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (difficulty !== undefined) updateData.difficulty = difficulty;
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured;
    if (previewPhotoUrl !== undefined) updateData.previewPhotoUrl = previewPhotoUrl;

    await design.update(updateData);

    // Обновляем фотографии
    if (photos !== undefined) {
      // Удаляем старые фотографии
      await DesignPhoto.destroy({ where: { designId: design.designId } });

      // Добавляем новые фотографии
      if (Array.isArray(photos) && photos.length > 0) {
        const designPhotos = photos.map((photo, index) => ({
          designId: design.designId,
          photoUrl: typeof photo === 'string' ? photo : photo.photoUrl,
          displayOrder: typeof photo === 'object' ? photo.displayOrder || index : index,
          description: typeof photo === 'object' ? photo.description : null,
        }));
        await DesignPhoto.bulkCreate(designPhotos);

        // Если previewPhotoUrl не указан, используем первую фотографию
        if (!previewPhotoUrl && photos.length > 0) {
          await design.update({
            previewPhotoUrl: typeof photos[0] === 'string' ? photos[0] : photos[0].photoUrl,
          });
        }
      }
    }

    // Обновляем техники
    if (techniqueIds !== undefined) {
      await design.setTechniques(techniqueIds || []);
    }

    // Обновляем цвета
    if (colorIds !== undefined) {
      await design.setColors(colorIds || []);
    }

    // Обновляем теги
    if (tagIds !== undefined) {
      await design.setTags(tagIds || []);
    }

    // Обновляем материалы
    if (materialIds !== undefined) {
      await design.setMaterials(materialIds || []);
    }

    // Загружаем обновленный дизайн со всеми связями
    const updatedDesign = await Design.findByPk(design.designId, {
      include: [
        { model: DesignPhoto, as: 'photos', order: [['displayOrder', 'ASC']] },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: Material, as: 'materials' },
        { model: DesignTag, as: 'tags' },
        { model: Client, as: 'author', attributes: ['clientId', 'firstName', 'lastName'] },
      ],
    });

    res.json({
      success: true,
      message: 'Design updated successfully',
      data: updatedDesign,
    });
  } catch (error) {
    logger.error('Update design error:', error);
    next(error);
  }
};

/**
 * Удалить дизайн (только админ)
 */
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

/**
 * Получить статистику модерации
 */
const getModerationStats = async (req, res, next) => {
  try {
    const stats = {
      pending: await UserSubmittedDesign.count({ where: { status: 'pending' } }),
      approved: await UserSubmittedDesign.count({ where: { status: 'approved' } }),
      rejected: await UserSubmittedDesign.count({ where: { status: 'rejected' } }),
      flagged: await UserSubmittedDesign.count({ where: { status: 'flagged' } }),
      total: await UserSubmittedDesign.count(),
    };

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Get moderation stats error:', error);
    next(error);
  }
};

module.exports = {
  getSubmissionsForModeration,
  getSubmissionById,
  approveSubmission,
  rejectSubmission,
  flagSubmission,
  getDesignForEdit,
  updateDesign,
  deleteDesign,
  getModerationStats,
};
