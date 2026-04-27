const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const rateLimit    = require('express-rate-limit');
const path         = require('path');
require('dotenv').config();

const authRoutes         = require('./routes/authRoutes');
const scheduleRoutes     = require('./routes/scheduleRoutes');
const studentRoutes      = require('./routes/studentRoutes');
const allocationRoutes   = require('./routes/allocationRoutes');
const seatingRoutes      = require('./routes/seatingRoutes');
const reportRoutes       = require('./routes/reportRoutes');
const notificationRoutes  = require('./routes/notificationRoutes');
const coordinatorRoutes   = require('./routes/coordinatorRoutes');
const errorMiddleware     = require('./middleware/errorMiddleware');
const logger              = require('./utils/logger');

const app = express();

// ── Security ────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => callback(null, true), 
  credentials: true
}));

// ── Rate limiting ────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', limiter);

// ── Body Parsing ─────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Static uploads ────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Request logger ────────────────────────────────────────────
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// ── API Routes ────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/schedules',     scheduleRoutes);
app.use('/api/students',      studentRoutes);
app.use('/api/allocation',    allocationRoutes);
app.use('/api/seating',       seatingRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/coordinator',   coordinatorRoutes);
app.use('/api/hod',           require('./routes/hodRoutes'));
app.use('/api/admin',         require('./routes/adminRoutes'));

// ── Health Check ──────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ── 404 Handler ────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// ── Global Error Handler ──────────────────────────────────────
app.use(errorMiddleware);

module.exports = app;
