module.exports = {
  emailConfig: {
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    tls: {
      rejectUnauthorized: false
    }
  },
  
  emailTemplates: {
    welcome: (name) => ({
      subject: 'Welcome to Data Analytics Dashboard',
      html: `
        <h1>Welcome ${name}!</h1>
        <p>Thank you for joining our Data Analytics Dashboard.</p>
        <p>You can now upload Excel files and get instant analytics.</p>
        <a href="${process.env.FRONTEND_URL}/dashboard">Get Started</a>
      `
    }),
    
    report: (fileName, stats) => ({
      subject: `Analytics Report: ${fileName}`,
      html: `
        <h2>Data Analytics Report</h2>
        <p><strong>File:</strong> ${fileName}</p>
        <p><strong>Total Rows:</strong> ${stats.totalRows}</p>
        <p><strong>Total Columns:</strong> ${stats.totalColumns}</p>
        <p><strong>Generated at:</strong> ${new Date().toLocaleString()}</p>
        <h3>Summary Statistics:</h3>
        <pre>${JSON.stringify(stats.summary, null, 2)}</pre>
        <a href="${process.env.FRONTEND_URL}/analytics/${fileName}">View Full Report</a>
      `
    })
  }
};