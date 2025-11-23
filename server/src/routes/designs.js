const express = require('express');
const router = express.Router();
const designController = require('../controllers/designController');
const designCommentController = require('../controllers/designCommentController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', optionalAuth, designController.getDesigns);

// Comments routes (must be before /:id routes to avoid conflicts)
router.get('/:designId/comments', optionalAuth, designCommentController.getDesignComments);
router.post('/:designId/comments', authenticate, designCommentController.createDesignComment);
router.patch('/comments/:commentId', authenticate, designCommentController.updateDesignComment);
router.delete('/comments/:commentId', authenticate, designCommentController.deleteDesignComment);

router.get('/:id', optionalAuth, designController.getDesignById);
router.get('/:id/related', optionalAuth, designController.getRelatedDesigns);
router.post('/:id/favorite', authenticate, designController.addToFavorites);
router.delete('/:id/favorite', authenticate, designController.removeFromFavorites);
router.post('/:id/like', authenticate, designController.likeDesign);
router.delete('/:id/like', authenticate, designController.unlikeDesign);
router.post('/:id/reports', authenticate, designController.reportDesign);

// ML routes
router.post('/:id/process-ml', authenticate, designController.processDesignWithML);
router.post('/:id/train-model', authenticate, designController.trainDesignModel);

// Upload routes
router.post('/upload-photo', authenticate, upload.single('photo'), designController.uploadPhoto);

// Admin routes
router.post('/', authenticate, designController.createDesign);

module.exports = router;

