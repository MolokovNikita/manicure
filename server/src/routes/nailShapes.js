const express = require('express');
const router = express.Router();
const nailShapeController = require('../controllers/nailShapeController');

router.get('/', nailShapeController.getNailShapes);

module.exports = router;

