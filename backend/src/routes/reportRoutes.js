const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/reportController');
const { authenticate } = require('../middleware/authMiddleware');

router.get('/dashboard',      authenticate, ctrl.getDashboardStats);
router.get('/exam-status',    authenticate, ctrl.getExamStatus);
router.get('/export',         authenticate, ctrl.exportData);

module.exports = router;
