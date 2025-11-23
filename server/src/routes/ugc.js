const express = require('express');
const router = express.Router();
const ugcController = require('../controllers/ugcController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/designs', authenticate, upload.array('photos', 10), ugcController.submitDesign);
router.get('/designs', authenticate, ugcController.getSubmissions);
router.get('/designs/:id', authenticate, ugcController.getSubmissionById);
router.post('/designs/:id/approve', authenticate, ugcController.approveSubmission);

module.exports = router;

