const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/allocationController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

router.post('/run',              authenticate, requireRole('admin', 'coordinator'), ctrl.runAuto);
router.get('/',                  authenticate, requireRole('admin', 'coordinator'), ctrl.getAll);
router.get('/workload',          authenticate, ctrl.getWorkload);
router.get('/faculty/me',       authenticate, ctrl.getMyAllocations);
router.get('/exam/:examId',      authenticate, ctrl.getByExam);
router.get('/faculty/:facultyId',authenticate, ctrl.getByFaculty);
router.post('/manual',           authenticate, requireRole('admin', 'coordinator'), ctrl.manualAssign);
router.delete('/:id',            authenticate, requireRole('admin', 'coordinator'), ctrl.remove);

module.exports = router;
