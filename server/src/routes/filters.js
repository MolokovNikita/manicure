const express = require('express');
const router = express.Router();
const filterController = require('../controllers/filterController');

router.get('/tags', filterController.getTags);
router.get('/colors', filterController.getColors);
router.get('/techniques', filterController.getTechniques);

module.exports = router;

