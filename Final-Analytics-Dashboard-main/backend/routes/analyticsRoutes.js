const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getFileAnalytics,
  generateAnalytics
} = require('../controllers/analyticsController');

router.use(protect);

router.get('/:fileId', getFileAnalytics);
router.post('/generate/:fileId', generateAnalytics);

module.exports = router;