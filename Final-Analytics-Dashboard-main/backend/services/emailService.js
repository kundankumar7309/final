const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Data Analytics Dashboard" <${process.env.EMAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      attachments: options.attachments || []
    };
    
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email send error:', error);
    throw new Error('Could not send email');
  }
};

const sendWelcomeEmail = async (user) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #4CAF50;">Welcome to Data Analytics Dashboard!</h1>
      <p>Hi ${user.name},</p>
      <p>Thank you for joining our platform. You can now:</p>
      <ul>
        <li>Upload Excel/CSV files</li>
        <li>Get instant data analytics</li>
        <li>Generate beautiful charts and reports</li>
        <li>Share insights via email</li>
      </ul>
      <a href="${process.env.FRONTEND_URL}/dashboard" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
        Get Started
      </a>
      <p style="margin-top: 20px; color: #666;">Happy Analyzing!</p>
    </div>
  `;
  
  return sendEmail({
    to: user.email,
    subject: 'Welcome to Data Analytics Dashboard',
    html
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail
};