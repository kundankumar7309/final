const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  uploadFile,
  getUserFiles,
  getFile,
  deleteFile,
  downloadFile
} = require('../controllers/fileController');

// All routes require authentication
router.use(protect);

// File upload and listing
router.post('/upload', upload.single('file'), uploadFile);
router.get('/', getUserFiles);

// Individual file operations
router.get('/:id', getFile);
router.delete('/:id', deleteFile);
router.get('/download/:id', downloadFile);

module.exports = router;