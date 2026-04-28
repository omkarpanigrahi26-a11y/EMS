const express = require('express');
const router = express.Router();
const hodCtrl = require('../controllers/hodController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

// All HOD routes require HOD or Dean role
const hodOnly = requireRole('hod', 'dean', 'admin');

router.get('/stats',               authenticate, hodOnly, hodCtrl.getStats);
router.get('/review',              authenticate, hodOnly, hodCtrl.getReviewData);
router.get('/system-review',       authenticate, hodOnly, hodCtrl.getSystemReview);
router.post('/approve-master',     authenticate, hodOnly, hodCtrl.approveMasterSchedule);
router.post('/request-revision',   authenticate, hodOnly, hodCtrl.requestRevision);
router.post('/approve',            authenticate, hodOnly, hodCtrl.updateApprovalStatus);
router.get('/exceptions-oversight', authenticate, hodOnly, hodCtrl.getExceptionOversight);
router.get('/dean-summary',        authenticate, hodOnly, hodCtrl.getDeanSummary);
router.post('/review-exceptions',  authenticate, hodOnly, hodCtrl.batchReviewExceptions);
router.post('/force-override',     authenticate, hodOnly, hodCtrl.forceOverride);
router.get('/faculty-list',        authenticate, hodOnly, hodCtrl.getFacultyList);
router.get('/master-roster',       authenticate, hodOnly, hodCtrl.getMasterRoster);
router.get('/faculty-exceptions',     authenticate, hodOnly, hodCtrl.getFacultyExceptions);
router.post('/faculty-exception-action', authenticate, hodOnly, hodCtrl.handleFacultyExceptionAction);

module.exports = router;
