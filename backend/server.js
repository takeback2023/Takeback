// ─── Load environment variables first ────────────────────────────────────────
require('dotenv').config();

const express = require('express');
const cors    = require('cors');

const connectDB = require('./src/config/db');

// ─── Route imports ────────────────────────────────────────────────────────────
const authRoutes    = require('./src/routes/authRoutes');
const cupRoutes     = require('./src/routes/cupRoutes');
const borrowRoutes  = require('./src/routes/borrowRoutes');
const adminRoutes   = require('./src/routes/adminRoutes');
const userRoutes    = require('./src/routes/userRoutes');
const partnerRoutes = require('./src/routes/partnerRoutes');

const { errorResponse } = require('./src/utils/apiResponse');

// ─── Connect to MongoDB ───────────────────────────────────────────────────────
connectDB();

// ─── App setup ────────────────────────────────────────────────────────────────
const app = express();

// ─── Global middleware ────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/cups',     cupRoutes);
app.use('/api',          borrowRoutes);   // covers /api/borrow and /api/return-request
app.use('/api/admin',    adminRoutes);
app.use('/api/user',     userRoutes);
app.use('/api/partners', partnerRoutes);

// ─── Root health-check ────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'Takeback API is running 🚀',
    timestamp: new Date().toISOString(),
  });
});

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  errorResponse(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
});

// ─── Global error handler ─────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('🔥 Unhandled error:', err.stack || err.message);
  errorResponse(res, err.message || 'Internal server error', 500);
});

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Takeback backend running on port ${PORT}`);
});
