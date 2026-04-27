const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const ctrl     = require('../controllers/coordinatorController');
const roomCtrl = require('../controllers/roomController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

// multer: memory storage (no disk writes for CSV)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

const coord = requireRole('admin', 'coordinator');

// ── Dashboard ──────────────────────────────────────────────────
router.get('/stats', authenticate, coord, ctrl.getStats);

// ── Rooms / Classrooms Engine (Room Management) ────────────────
router.get('/rooms',        authenticate, coord, roomCtrl.getAllRooms);
router.post('/rooms',       authenticate, coord, roomCtrl.addRoom);
router.post('/rooms/ingest', authenticate, coord, upload.single('file'), roomCtrl.ingestCSV);

// ── Module 1: Data Ingestion ───────────────────────────────────
router.post('/ingest/students', authenticate, coord, upload.single('file'), ctrl.ingestStudentsCSV);
router.post('/ingest/faculty',  authenticate, coord, upload.single('file'), ctrl.ingestFacultyCSV);
router.post('/ingest/exams',    authenticate, coord, upload.single('file'), ctrl.ingestExamsCSV);

// Manual Entries
router.post('/students',        authenticate, coord, ctrl.addStudent);
router.post('/faculty',         authenticate, coord, ctrl.addFaculty);
router.post('/exams',           authenticate, coord, ctrl.addExam);

// ── Module 2: Preference Window & Review ───────────────────────
router.get( '/preference-window',        authenticate, ctrl.getPreferenceWindow);
router.post('/preference-window/toggle', authenticate, coord, ctrl.togglePreferenceWindow);
router.get( '/faculty-preferences',      authenticate, coord, ctrl.getFacultyPreferences);
router.post('/faculty-preferences/remind',authenticate, coord, ctrl.sendPreferenceReminder);

// ── Module 3: Smart Allocation ─────────────────────────────────
router.get( '/allocation/summary',         authenticate, coord, ctrl.getAllocationSummary);
router.post('/allocation/run',             authenticate, coord, ctrl.runSmartAllocation);
router.post('/allocation/publish/:examId', authenticate, coord, ctrl.publishAllocation);
router.post('/allocation/swap-faculty',    authenticate, coord, ctrl.swapFacultyDnD);
router.post('/allocation/move-student',    authenticate, coord, ctrl.moveStudentDnD);

// ── Module 4: Exceptions & Makeup ─────────────────────────────
router.post('/absent/flag',              authenticate, coord, ctrl.flagAbsent);
router.get( '/absent/:examId',           authenticate, coord, ctrl.getAbsentStudents);
router.get( '/absent',                   authenticate, coord, ctrl.getAbsentStudents);
router.post('/makeup/create',            authenticate, coord, ctrl.createMakeupExam);
router.get( '/makeup/list',              authenticate, coord, ctrl.listMakeupExams);

module.exports = router;
