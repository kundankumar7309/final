const { sendEmail } = require('../services/emailService');
const File = require('../models/File');
const User = require('../models/User');

// @desc    Send report via email
// @route   POST /api/email/send-report
// @access  Private
const sendReport = async (req, res) => {
  try {
    // Support both old format (fileId) and new direct format (to, subject, html)
    const { to, subject, html, fileId, recipientEmail, message } = req.body;

    let emailContent;

    if (to && html) {
      // New direct format from frontend EmailModal
      emailContent = { to, subject: subject || 'Analytics Report', html };
    } else if (fileId) {
      // Legacy format
      const file = await File.findOne({ _id: fileId, user: req.user.id });
      if (!file) return res.status(404).json({ success: false, message: 'File not found' });
      emailContent = {
        to: recipientEmail || req.user.email,
        subject: `Analytics Report: ${file.originalName}`,
        html: `<h2>Analytics Report</h2><pre>${JSON.stringify(file.summary, null, 2)}</pre>`
      };
    } else {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    await sendEmail(emailContent);
    res.json({ success: true, message: 'Report sent successfully' });
  } catch (error) {
    console.error('Send report error:', error);
    res.status(500).json({ success: false, message: 'Error sending email' });
  }
};

// @desc    Share file via email
// @route   POST /api/email/share-file
// @access  Private
const shareFile = async (req, res) => {
  try {
    const { fileId, recipientEmail, accessType } = req.body;
    
    const file = await File.findOne({
      _id: fileId,
      user: req.user.id
    });
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    const shareLink = `${process.env.FRONTEND_URL}/shared/${fileId}?access=${accessType}`;
    
    const emailContent = {
      to: recipientEmail,
      subject: `${req.user.name} shared a file with you`,
      html: `
        <h2>File Shared with You</h2>
        <p><strong>${req.user.name}</strong> has shared a file with you.</p>
        <p><strong>File:</strong> ${file.originalName}</p>
        <p><strong>Access Type:</strong> ${accessType}</p>
        <a href="${shareLink}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
          View File
        </a>
        <p>This link will expire in 7 days.</p>
      `
    };
    
    await sendEmail(emailContent);
    
    res.json({
      success: true,
      message: 'File shared successfully'
    });
  } catch (error) {
    console.error('Share file error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sharing file'
    });
  }
};

module.exports = {
  sendReport,
  shareFile
};