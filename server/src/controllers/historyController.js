const { ManicureHistory, Design, NailShape, Technique, ManicureColor, GalleryPhoto } = require('../models');
const logger = require('../config/logger');
const path = require('path');

const getHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows } = await ManicureHistory.findAndCountAll({
      where: { clientId: req.userId },
      include: [
        { model: Design, as: 'design' },
        { model: NailShape, as: 'shape' },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['dateDone', 'DESC']],
      distinct: true,
    });

    res.json({
      success: true,
      data: {
        history: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get history error:', error);
    next(error);
  }
};

const getHistoryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const history = await ManicureHistory.findOne({
      where: {
        historyId: id,
        clientId: req.userId,
      },
      include: [
        { model: Design, as: 'design' },
        { model: NailShape, as: 'shape' },
        { model: Technique, as: 'techniques' },
        { model: ManicureColor, as: 'colors' },
        { model: GalleryPhoto, as: 'galleryPhotos' },
      ],
    });

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'History entry not found',
      });
    }

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    logger.error('Get history by id error:', error);
    next(error);
  }
};

const createHistory = async (req, res, next) => {
  try {
    const { designId, shapeId, dateDone, durationDays, rating, notes, mainPhotoUrl, techniqueIds, colorIds } = req.body;

    const history = await ManicureHistory.create({
      clientId: req.userId,
      designId,
      shapeId,
      dateDone,
      durationDays,
      rating,
      notes,
      mainPhotoUrl,
    });

    if (techniqueIds && techniqueIds.length > 0) {
      await history.setTechniques(techniqueIds);
    }

    if (colorIds && colorIds.length > 0) {
      await history.setColors(colorIds);
    }

    res.status(201).json({
      success: true,
      message: 'History entry created',
      data: history,
    });
  } catch (error) {
    logger.error('Create history error:', error);
    next(error);
  }
};

const updateHistory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const history = await ManicureHistory.findOne({
      where: {
        historyId: id,
        clientId: req.userId,
      },
    });

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'History entry not found',
      });
    }

    await history.update(req.body);

    if (req.body.techniqueIds) {
      await history.setTechniques(req.body.techniqueIds);
    }

    if (req.body.colorIds) {
      await history.setColors(req.body.colorIds);
    }

    res.json({
      success: true,
      message: 'History entry updated',
      data: history,
    });
  } catch (error) {
    logger.error('Update history error:', error);
    next(error);
  }
};

const deleteHistory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const history = await ManicureHistory.findOne({
      where: {
        historyId: id,
        clientId: req.userId,
      },
    });

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'History entry not found',
      });
    }

    await history.destroy();

    res.json({
      success: true,
      message: 'History entry deleted',
    });
  } catch (error) {
    logger.error('Delete history error:', error);
    next(error);
  }
};

const uploadHistoryPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Photo file is required',
      });
    }

    const photoUrl = `/uploads/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Photo uploaded',
      data: { photoUrl },
    });
  } catch (error) {
    logger.error('Upload history photo error:', error);
    next(error);
  }
};

module.exports = {
  getHistory,
  getHistoryById,
  createHistory,
  updateHistory,
  deleteHistory,
  uploadHistoryPhoto,
};

