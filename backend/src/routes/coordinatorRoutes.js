const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const ctrl     = require('../controllers/coordinatorController');
const roomCtrl = require('../controllers/roomController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) cb(null, true);
    else cb(new Error('Only CSV files are allowed'), false);
  }
});

const coord = requireRole('admin', 'coordinator');

// ── GET Data (Phase 1 Viewing) ────────────────────────────────
router.get('/students',  authenticate, coord, ctrl.getStudents);
router.get('/faculty',   authenticate, coord, ctrl.getFaculty);
router.get('/exams',     authenticate, coord, ctrl.getExams);

// ── Dashboard ──────────────────────────────────────────────────
router.get('/stats', authenticate, coord, ctrl.getStats);

// ── Rooms ──────────────────────────────────────────────────────
router.get('/rooms',         authenticate, coord, roomCtrl.getAllRooms);
router.post('/rooms',        authenticate, coord, roomCtrl.addRoom);
router.post('/rooms/ingest', authenticate, coord, upload.single('file'), roomCtrl.ingestCSV);

// ── Module 1: Data Ingestion ───────────────────────────────────
router.post('/ingest/students', authenticate, coord, upload.single('file'), ctrl.ingestStudentsCSV);
router.post('/ingest/faculty',  authenticate, coord, upload.single('file'), ctrl.ingestFacultyCSV);
router.post('/ingest/exams',    authenticate, coord, upload.single('file'), ctrl.ingestExamsCSV);
router.post('/ingest/reset',    authenticate, coord, ctrl.resetIngestedData);

router.post('/students', authenticate, coord, ctrl.addStudent);
router.post('/faculty',  authenticate, coord, ctrl.addFaculty);
router.post('/exams',    authenticate, coord, ctrl.addExam);


// ── Module 2: Preference Window & Board ────────────────────────
router.get( '/preference-window',          authenticate, ctrl.getPreferenceWindow);
router.post('/preference-window/toggle',   authenticate, coord, ctrl.togglePreferenceWindow);
router.get( '/faculty-preferences',        authenticate, coord, ctrl.getFacultyPreferences);
router.post('/faculty-preferences/remind', authenticate, coord, ctrl.sendPreferenceReminder);

// Preference Approval Board (coordinator reviews faculty submissions)
router.get( '/preferences/board',          authenticate, coord, ctrl.getPendingPreferences);
router.post('/preferences/approve-all',    authenticate, coord, ctrl.approveAllPreferences);
router.post('/preferences/:prefId/approve',authenticate, coord, ctrl.approvePreference);
router.post('/preferences/:prefId/reject', authenticate, coord, ctrl.rejectPreference);

// ── Module 3: Allocation Engines ───────────────────────────────
router.get( '/allocation/summary',         authenticate, coord, ctrl.getAllocationSummary);
router.post('/allocation/run',             authenticate, coord, ctrl.runSmartAllocation);
router.post('/allocation/run-multi-pass',  authenticate, coord, ctrl.runMultiPassAllocation);
router.post('/allocation/run-sequence',    authenticate, coord, ctrl.runSequenceAllocation);  // NEW: v2 engine
router.post('/allocation/publish/:examId', authenticate, coord, ctrl.publishAllocation);
router.post('/allocation/swap-faculty',    authenticate, coord, ctrl.swapFacultyDnD);
router.post('/allocation/move-student',    authenticate, coord, ctrl.moveStudentDnD);

// ── Module 4: Exceptions & Makeup ─────────────────────────────
router.post('/absent/flag',    authenticate, coord, ctrl.flagAbsent);
router.get( '/absent/:examId', authenticate, coord, ctrl.getAbsentStudents);
router.get( '/absent',         authenticate, coord, ctrl.getAbsentStudents);
router.post('/makeup/create',  authenticate, coord, ctrl.createMakeupExam);
router.get( '/makeup/list',    authenticate, coord, ctrl.listMakeupExams);

// ── Student Seat Lookup (public — no auth required) ────────────
router.get('/student-seat/:rollNumber', ctrl.getStudentSeatInfo);

module.exports = router;
