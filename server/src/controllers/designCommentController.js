const { DesignComment, Design, Client, Notification } = require('../models');
const logger = require('../config/logger');

/**
 * Получить комментарии к дизайну
 */
const getDesignComments = async (req, res, next) => {
  try {
    const { designId } = req.params;
    const { page = 1, limit = 20, parentId = null } = req.query;
    const offset = (page - 1) * limit;

    const where = { designId };
    if (parentId === null || parentId === 'null') {
      where.parentCommentId = null; // Только корневые комментарии
    } else if (parentId) {
      where.parentCommentId = parentId;
    }

    const { count, rows } = await DesignComment.findAndCountAll({
      where,
      include: [
        {
          model: Client,
          as: 'client',
          attributes: ['clientId', 'firstName', 'lastName', 'avatarUrl', 'email'],
        },
        {
          model: DesignComment,
          as: 'replies',
          include: [
            {
              model: Client,
              as: 'client',
              attributes: ['clientId', 'firstName', 'lastName', 'avatarUrl', 'email'],
            },
          ],
          limit: 5, // Ограничиваем количество ответов для предпросмотра
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
      distinct: true,
    });

    res.json({
      success: true,
      data: {
        comments: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get design comments error:', error);
    next(error);
  }
};

/**
 * Создать комментарий к дизайну
 */
const createDesignComment = async (req, res, next) => {
  try {
    const { designId } = req.params;
    const { content, parentCommentId } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required',
      });
    }

    // Проверяем, существует ли дизайн
    const design = await Design.findByPk(designId);
    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found',
      });
    }

    // Если это ответ на комментарий, проверяем существование родительского комментария
    let parentComment = null;
    let repliedToComment = null; // Комментарий, на который отвечаем (может быть ответом)
    let rootCommentId = parentCommentId; // Для ответов на ответы используем корневой комментарий
    
    if (parentCommentId) {
      repliedToComment = await DesignComment.findOne({
        where: {
          commentId: parentCommentId,
          designId,
        },
        include: [
          {
            model: Client,
            as: 'client',
            attributes: ['clientId', 'firstName', 'lastName'],
          },
        ],
      });

      if (!repliedToComment) {
        return res.status(404).json({
          success: false,
          message: 'Parent comment not found',
        });
      }

      // Если родительский комментарий сам является ответом, используем его родителя как корневой
      if (repliedToComment.parentCommentId) {
        rootCommentId = repliedToComment.parentCommentId;
        // Получаем корневой комментарий для уведомления
        const rootComment = await DesignComment.findByPk(rootCommentId, {
          include: [
            {
              model: Client,
              as: 'client',
              attributes: ['clientId', 'firstName', 'lastName'],
            },
          ],
        });
        if (rootComment) {
          parentComment = rootComment; // Используем корневой для уведомления
        }
      } else {
        // Если это прямой ответ на корневой комментарий
        parentComment = repliedToComment;
      }
    }

    // Создаем комментарий, используя корневой комментарий как родителя
    const comment = await DesignComment.create({
      designId,
      clientId: req.userId,
      content: content.trim(),
      parentCommentId: rootCommentId || null, // Всегда используем корневой комментарий
    });

    // Загружаем полные данные комментария с информацией о клиенте
    const fullComment = await DesignComment.findByPk(comment.commentId, {
      include: [
        {
          model: Client,
          as: 'client',
          attributes: ['clientId', 'firstName', 'lastName', 'avatarUrl', 'email'],
        },
      ],
    });

    // Отправляем уведомления (если это ответ на комментарий)
    if (parentCommentId && parentComment) {
      try {
        logger.info('Preparing to send notifications', {
          parentCommentId,
          rootCommentId,
          hasParentComment: !!parentComment,
          hasRepliedToComment: !!repliedToComment,
          parentCommentClientId: parentComment?.clientId,
          userId: req.userId,
        });

        const author = await Client.findByPk(req.userId, {
          attributes: ['clientId', 'firstName', 'lastName'],
        });

        const authorName = author 
          ? `${author.firstName || ''} ${author.lastName || ''}`.trim() || 'Пользователь'
          : 'Пользователь';

        const createNotification = async (targetClientId, title, message) => {
          if (targetClientId === req.userId) {
            logger.info('Skipping notification to self', { targetClientId, userId: req.userId });
            return; // Не отправляем уведомление самому себе
          }
          
          try {
            logger.info('Creating notification', { 
              targetClientId, 
              type: 'comment_reply',
              title,
              designId 
            });
            
            const notification = await Notification.create({
              clientId: targetClientId,
              type: 'comment_reply',
              title,
              message,
              status: 'unread',
              relatedDesignId: designId,
              actionUrl: `/designs/${designId}`,
            });
            
            logger.info('Notification created successfully', { 
              notificationId: notification.notificationId,
              targetClientId 
            });
          } catch (enumError) {
            // Если тип еще не добавлен в БД, используем 'system'
            if (enumError.message && enumError.message.includes('invalid input value for enum')) {
              logger.warn('comment_reply notification type not available, using system type', { error: enumError.message });
              try {
                const notification = await Notification.create({
                  clientId: targetClientId,
                  type: 'system',
                  title,
                  message,
                  status: 'unread',
                  relatedDesignId: designId,
                  actionUrl: `/designs/${designId}`,
                });
                logger.info('Notification created with system type', { 
                  notificationId: notification.notificationId,
                  targetClientId 
                });
              } catch (systemError) {
                logger.error('Failed to create notification with system type', { 
                  error: systemError.message,
                  targetClientId 
                });
              }
            } else {
              logger.error('Error creating notification', { 
                error: enumError.message,
                targetClientId 
              });
              throw enumError;
            }
          }
        };

        // Уведомление автору корневого комментария
        if (parentComment && parentComment.clientId !== req.userId) {
          logger.info('Sending notification to root comment author', {
            rootCommentId,
            parentCommentId: parentComment.clientId,
            userId: req.userId,
            designId,
          });
          await createNotification(
            parentComment.clientId,
            'Новый ответ на ваш комментарий',
            `${authorName} ответил на ваш комментарий к дизайну "${design.name}"`
          );
        } else {
          logger.warn('Skipping notification to root comment author', {
            hasParentComment: !!parentComment,
            parentCommentClientId: parentComment?.clientId,
            userId: req.userId,
          });
        }

        // Уведомление автору ответа, на который ответили (если это ответ на ответ)
        if (repliedToComment && repliedToComment.parentCommentId && 
            repliedToComment.clientId !== req.userId && 
            repliedToComment.clientId !== parentComment?.clientId) {
          logger.info('Sending notification to reply author', {
            repliedToCommentId: repliedToComment.commentId,
            repliedToCommentClientId: repliedToComment.clientId,
            userId: req.userId,
            designId,
          });
          await createNotification(
            repliedToComment.clientId,
            'Ответ на ваш ответ',
            `${authorName} ответил на ваш ответ к дизайну "${design.name}"`
          );
        }
      } catch (notifError) {
        logger.error('Error creating notification for comment reply:', notifError);
        // Не прерываем выполнение, если уведомление не создалось
      }
    }

    res.status(201).json({
      success: true,
      message: 'Comment created',
      data: fullComment,
    });
  } catch (error) {
    logger.error('Create design comment error:', error);
    next(error);
  }
};

/**
 * Обновить комментарий
 */
const updateDesignComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required',
      });
    }

    const comment = await DesignComment.findOne({
      where: {
        commentId,
        clientId: req.userId,
      },
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found or you do not have permission to edit it',
      });
    }

    await comment.update({
      content: content.trim(),
    });

    // Загружаем обновленные данные
    const updatedComment = await DesignComment.findByPk(comment.commentId, {
      include: [
        {
          model: Client,
          as: 'client',
          attributes: ['clientId', 'firstName', 'lastName', 'avatarUrl', 'email'],
        },
      ],
    });

    res.json({
      success: true,
      message: 'Comment updated',
      data: updatedComment,
    });
  } catch (error) {
    logger.error('Update design comment error:', error);
    next(error);
  }
};

/**
 * Удалить комментарий
 */
const deleteDesignComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;

    const comment = await DesignComment.findOne({
      where: {
        commentId,
        clientId: req.userId,
      },
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found or you do not have permission to delete it',
      });
    }

    // Проверяем, есть ли ответы на комментарий
    const repliesCount = await DesignComment.count({
      where: {
        parentCommentId: commentId,
      },
    });

    if (repliesCount > 0) {
      // Если есть ответы, просто помечаем как удаленный (заменяем контент)
      await comment.update({
        content: '[Комментарий удален]',
      });

      res.json({
        success: true,
        message: 'Comment marked as deleted',
        data: comment,
      });
    } else {
      // Если ответов нет, удаляем полностью
      await comment.destroy();

      res.json({
        success: true,
        message: 'Comment deleted',
      });
    }
  } catch (error) {
    logger.error('Delete design comment error:', error);
    next(error);
  }
};

module.exports = {
  getDesignComments,
  createDesignComment,
  updateDesignComment,
  deleteDesignComment,
};

