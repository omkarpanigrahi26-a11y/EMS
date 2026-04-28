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
router.post('/report-exception', authenticate, requireRole('faculty'), ctrl.reportException);
router.post('/send-reminders',   authenticate, requireRole('admin', 'coordinator'), ctrl.sendReminders);
router.get('/replacements',      authenticate, requireRole('admin', 'coordinator'), ctrl.getAvailableReplacements);
router.post('/assign-replacement', authenticate, requireRole('admin', 'coordinator'), ctrl.assignReplacement);

module.exports = router;
