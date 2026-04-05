const File = require('../models/File');
const { computeSummary } = require('../services/analyticsService');
const XLSX = require('xlsx');

// @desc    Get file analytics (summary)
// @route   GET /api/analytics/:fileId
// @access  Private
const getFileAnalytics = async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.fileId,
      user: req.user.id,
      isDeleted: false
    });

    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    res.json({ success: true, summary: file.summary, status: file.status });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching analytics' });
  }
};

// @desc    Re-generate analytics for a file
// @route   POST /api/analytics/generate/:fileId
// @access  Private
const generateAnalytics = async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.fileId, user: req.user.id });
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const workbook = XLSX.readFile(file.filePath);
    const sheet    = workbook.Sheets[workbook.SheetNames[0]];
    const data     = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    const summary = computeSummary(data);
    await File.findByIdAndUpdate(file._id, { summary, status: 'completed' });

    res.json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error generating analytics' });
  }
};

module.exports = { getFileAnalytics, generateAnalytics };
