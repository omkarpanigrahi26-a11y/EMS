const express = require('express');
const multer  = require('multer');
const router  = express.Router();
const ctrl    = require('../controllers/scheduleController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/',               ctrl.getAll);
router.get('/:id',            authenticate, ctrl.getOne);
router.post('/',              authenticate, requireRole('admin', 'coordinator'), ctrl.create);
router.put('/:id',            authenticate, requireRole('admin', 'coordinator'), ctrl.update);
router.delete('/:id',         authenticate, requireRole('admin', 'coordinator'), ctrl.remove);
router.post('/upload-csv',    authenticate, requireRole('admin', 'coordinator'), upload.single('file'), ctrl.uploadCSV);

module.exports = router;
