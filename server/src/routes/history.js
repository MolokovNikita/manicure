const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', authenticate, historyController.getHistory);
router.post('/', authenticate, historyController.createHistory);
router.post('/upload-photo', authenticate, upload.single('photo'), historyController.uploadHistoryPhoto);
router.get('/:id', authenticate, historyController.getHistoryById);
router.patch('/:id', authenticate, historyController.updateHistory);
router.delete('/:id', authenticate, historyController.deleteHistory);

module.exports = router;
