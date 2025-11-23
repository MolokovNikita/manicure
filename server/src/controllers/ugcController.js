const { UserSubmittedDesign, UserDesignPhoto, UserDesignMetadata, Design } = require('../models');
const logger = require('../config/logger');

const submitDesign = async (req, res, next) => {
  try {
    const { name, description, difficulty, shapeId, techniqueIds, colorIds, tagIds, materialIds } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one photo is required',
      });
    }

    const submission = await UserSubmittedDesign.create({
      clientId: req.userId,
      name,
      description,
      difficulty: difficulty || 'medium',
      status: 'pending',
    });

    // Загрузка фотографий
    const photos = req.files.map((file, index) => ({
      submissionId: submission.submissionId,
      photoUrl: `/uploads/${file.filename}`,
      isPrimary: index === 0,
      fileSizeKb: Math.round(file.size / 1024),
    }));

    await UserDesignPhoto.bulkCreate(photos);

    // Создание метаданных
    await UserDesignMetadata.create({
      submissionId: submission.submissionId,
      shapeId,
      techniqueIds: techniqueIds || [],
      colorIds: colorIds || [],
      tagIds: tagIds || [],
      materialIds: materialIds || [],
    });

    res.status(201).json({
      success: true,
      message: 'Design submitted for moderation',
      data: submission,
    });
  } catch (error) {
    logger.error('Submit design error:', error);
    next(error);
  }
};

const getSubmissions = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = { clientId: req.userId };
    if (status) where.status = status;

    const submissions = await UserSubmittedDesign.findAll({
      where,
      include: [
        { model: UserDesignPhoto, as: 'photos' },
        { model: UserDesignMetadata, as: 'metadata' },
      ],
      order: [['submittedAt', 'DESC']],
    });

    res.json({
      success: true,
      data: submissions,
    });
  } catch (error) {
    logger.error('Get submissions error:', error);
    next(error);
  }
};

const getSubmissionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const submission = await UserSubmittedDesign.findOne({
      where: {
        submissionId: id,
        clientId: req.userId,
      },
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

    res.json({
      success: true,
      data: submission,
    });
  } catch (error) {
    logger.error('Get submission by id error:', error);
    next(error);
  }
};

const approveSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    // TODO: Проверка прав администратора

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

    // Создание дизайна из submission
    const design = await Design.create({
      name: submission.name,
      description: submission.description,
      difficulty: submission.difficulty,
      previewPhotoUrl: submission.photos[0]?.photoUrl || '',
      source: 'user',
      originalAuthorId: submission.clientId,
    });

    // Обновление submission
    await submission.update({
      status: 'approved',
      approvedDesignId: design.designId,
      reviewedAt: new Date(),
      reviewedBy: req.userId,
    });

    res.json({
      success: true,
      message: 'Submission approved',
      data: { design, submission },
    });
  } catch (error) {
    logger.error('Approve submission error:', error);
    next(error);
  }
};

module.exports = {
  submitDesign,
  getSubmissions,
  getSubmissionById,
  approveSubmission,
};

