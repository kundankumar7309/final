const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  sendReport,
  shareFile
} = require('../controllers/emailController');

router.use(protect);

router.post('/send-report', sendReport);
router.post('/share-file', shareFile);

module.exports = router;