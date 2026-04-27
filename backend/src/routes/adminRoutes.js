const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const {
  adminCreateUser,
  revokeAccess,
  getAllUsers,
  getGlobalOverview,
  getAuditLogs,
  getSummaryDashboard
} = require('../controllers/adminController');

// All admin routes require Authentication and the 'admin' role
router.use(authenticate);
router.use(requireRole('admin'));

// User Management
router.get('/users', getAllUsers);
router.post('/users', adminCreateUser);
router.put('/users/:id/revoke', revokeAccess);

// Global Overview
router.get('/overview', getGlobalOverview);
router.get('/summary-dashboard', getSummaryDashboard);

// Security Logs
router.get('/logs', getAuditLogs);

module.exports = router;
