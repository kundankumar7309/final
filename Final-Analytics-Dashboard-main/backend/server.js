const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs-extra');

dotenv.config();

const authRoutes = require('./routes/authRoutes');
const fileRoutes = require('./routes/fileRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const emailRoutes = require('./routes/emailRoutes');
const reportRoutes = require('./routes/reportRoutes'); // ✅ ADD THIS

const app = express();

// ================= CREATE UPLOAD FOLDER =================
fs.ensureDirSync(path.join(__dirname, 'uploads'));

// ================= MIDDLEWARE =================
app.use(cors({
  origin: "*", // 🔥 ngrok + any frontend allow
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ================= STATIC =================
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ================= ROOT TEST ROUTE =================
app.get('/', (req, res) => {
  res.send('🚀 API is running...');
});

// ================= API TEST ROUTE =================
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'API Working Fine 🚀'
  });
});

// ================= DATABASE =================
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected Successfully'))
.catch((err) => console.error('❌ MongoDB Connection Error:', err));

// ================= ROUTES =================
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/report', reportRoutes); // ✅ ADD THIS

// ================= ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error("🔥 ERROR:", err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// ================= 404 ROUTE =================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}` // 🔥 better debug
  });
});

// ================= SERVER =================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 http://localhost:${PORT}`);
});