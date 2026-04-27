const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/seatingController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

router.post('/generate/:examId', authenticate, requireRole('admin', 'coordinator'), ctrl.generate);
router.get('/:examId',           authenticate, ctrl.getPlan);
router.get('/:examId/export/excel', authenticate, ctrl.exportExcel);
router.get('/:examId/export/pdf',   authenticate, ctrl.exportPDF);

module.exports = router;
