const express = require('express');
const multer  = require('multer');
const router  = express.Router();
const ctrl    = require('../controllers/studentController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Public search (no auth required)
router.get('/search', ctrl.search);

router.get('/',            authenticate, requireRole('admin', 'coordinator'), ctrl.getAll);
router.get('/stats',       authenticate, requireRole('admin', 'coordinator'), ctrl.getStats);
router.delete('/:id',      authenticate, requireRole('admin'), ctrl.remove);
router.post('/upload-csv', authenticate, requireRole('admin', 'coordinator'), upload.single('file'), ctrl.uploadCSV);

module.exports = router;
