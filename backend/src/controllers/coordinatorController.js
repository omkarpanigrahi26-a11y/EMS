const db = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const {
  parseStudentsCSV,
  parseFacultyCSV,
  parseExamsCSV
} = require('../utils/csvParser');
const smartAlloc = require('../services/smartAllocationService');
const multiPassAlloc = require('../services/multiPassAllocationService');
const seqAlloc = require('../services/sequenceAllocationService');
const emailService = require('../services/emailService');

// ── Helper ──────────────────────────────────────────────────────
const getConfig = async (key, fallback = null) => {
  const cfg = await db.SystemConfig.findByPk(key);
  return cfg ? cfg.value : fallback;
};

const setConfig = async (key, value, userId) => {
  await db.SystemConfig.upsert({ key, value: String(value), updated_by: userId });
};

// ═══════════════════════════════════════════════════════════════
// MODULE 0 — Dashboard Stats
// ═══════════════════════════════════════════════════════════════
const getStats = async (req, res, next) => {
  try {
    const [
      totalExams, unallocated, totalStudents, totalFaculty,
      prefWindowRaw, prefCount, absentCount, makeupCount
    ] = await Promise.all([
      db.Exam.count({ where: { status: 'scheduled' } }),
      db.Exam.count({ where: { status: 'scheduled', allocation_published: false } }),
      db.Student.count(),
      db.User.count({ where: { role: 'faculty', is_active: true } }),
      getConfig('preference_window_open', 'false'),
      db.Preference.count(),
      db.AbsentRecord.count({ where: { is_valid: true } }),
      db.MakeupExam.count({ where: { status: 'pending' } })
    ]);

    res.json({
      success: true,
      stats: {
        totalExams, unallocated, totalStudents, totalFaculty,
        preferenceWindowOpen: prefWindowRaw === 'true',
        prefResponseCount: prefCount,
        absentCount, makeupCount
      }
    });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 1 — Data Ingestion: CSV Upload
// ═══════════════════════════════════════════════════════════════
const ingestStudentsCSV = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No CSV file uploaded' });

    const { valid, errors } = await parseStudentsCSV(req.file.buffer);

    if (valid.length === 0) {
      return res.json({ success: false, inserted: 0, errors });
    }

    // Check existing roll numbers in DB
    const existingRolls = await db.Student.findAll({
      attributes: ['roll_number'],
      where: { roll_number: { [Op.in]: valid.map(s => s.roll_number) } }
    });
    const existingSet = new Set(existingRolls.map(s => s.roll_number));

    const toInsert  = valid.filter(s => !existingSet.has(s.roll_number));
    const skipped   = valid.filter(s => existingSet.has(s.roll_number)).map(s => s.roll_number);
    const inserted  = toInsert.map(s => ({ ...s, id: uuidv4() }));

    if (inserted.length > 0) {
      await db.Student.bulkCreate(inserted);
    }

    await db.ActivityLog.create({
      user_id:  req.user.id, action: 'CSV_INGEST_STUDENTS', entity: 'students',
      metadata: { inserted: inserted.length, skipped: skipped.length, errors: errors.length }
    });

    res.json({ success: true, inserted: inserted.length, skipped, errors });
  } catch (err) { next(err); }
};

const ingestFacultyCSV = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No CSV file uploaded' });

    const { valid, errors } = await parseFacultyCSV(req.file.buffer);
    if (valid.length === 0) return res.json({ success: false, inserted: 0, errors });

    const existingEmails = await db.User.findAll({
      attributes: ['email'],
      where: { email: { [Op.in]: valid.map(f => f.email) } }
    });
    const existingSet = new Set(existingEmails.map(u => u.email));

    const toInsert = valid.filter(f => !existingSet.has(f.email));
    const skipped  = valid.filter(f => existingSet.has(f.email)).map(f => f.email);

    const DEFAULT_PASSWORD = 'Welcome@EMS1';
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    const inserted = toInsert.map(f => ({ ...f, id: uuidv4(), password_hash: hash }));

    if (inserted.length > 0) {
      await db.User.bulkCreate(inserted);
    }

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'CSV_INGEST_FACULTY', entity: 'users',
      metadata: { inserted: inserted.length, skipped: skipped.length }
    });

    res.json({
      success:  true,
      inserted: inserted.length,
      skipped,
      errors,
      defaultPassword: DEFAULT_PASSWORD
    });
  } catch (err) { next(err); }
};

const ingestExamsCSV = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No CSV file uploaded' });

    const { valid, errors } = await parseExamsCSV(req.file.buffer);
    if (valid.length === 0) return res.json({ success: false, inserted: 0, errors });

    let inserted = 0;
    const insertErrors = [...errors];

    for (const row of valid) {
      // Ensure subject exists
      let subject = await db.Subject.findOne({ where: { code: row.subject_code } });
      if (!subject) {
        subject = await db.Subject.create({
          id:         uuidv4(),
          code:       row.subject_code,
          name:       row.subject_name,
          department: row.department || null,
          year:       row.year || null,
          semester:   row.semester || null
        });
      }

      // Check duplicate exam (same subject + date)
      const exists = await db.Exam.findOne({
        where: { subject_id: subject.id, date: row.date }
      });
      if (exists) {
        insertErrors.push(`Exam for '${row.subject_code}' on ${row.date} already exists — skipped`);
        continue;
      }

      await db.Exam.create({
        id:          uuidv4(),
        subject_id:  subject.id,
        date:        row.date,
        start_time:  row.start_time,
        end_time:    row.end_time,
        department:  row.department || null,
        year:        row.year || null,
        semester:    row.semester || null,
        created_by:  req.user.id
      });
      inserted++;
    }

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'CSV_INGEST_EXAMS', entity: 'exams',
      metadata: { inserted, errors: insertErrors.length }
    });

    res.json({ success: true, inserted, errors: insertErrors });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 1.5 — Data Ingestion: Manual Add
// ═══════════════════════════════════════════════════════════════
const addStudent = async (req, res, next) => {
  try {
    const { name, roll_number, email, department, year, semester, subject_code } = req.body;
    
    const existing = await db.Student.findOne({ where: { roll_number } });
    if (existing) return res.status(400).json({ success: false, message: 'Roll number already exists' });

    // Ensure subject exists to satisfy foreign key constraint
    if (subject_code) {
      const [subject] = await db.Subject.findOrCreate({
        where: { code: subject_code },
        defaults: {
          id: uuidv4(),
          code: subject_code,
          name: `Subject ${subject_code}`, // Fallback name
          department: department || null,
          year: year || null,
          semester: semester || null
        }
      });
    }

    const student = await db.Student.create({
      id: uuidv4(),
      name, roll_number, email, department, year, semester, subject_code
    });

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'MANUAL_ADD_STUDENT', entity: 'students',
      metadata: { roll_number }
    });

    res.status(201).json({ success: true, student });
  } catch (err) { next(err); }
};

const addFaculty = async (req, res, next) => {
  try {
    const { name, email, department, designation } = req.body;

    const existing = await db.User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ success: false, message: 'Email already exists' });

    const DEFAULT_PASSWORD = 'Welcome@EMS1';
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

    const faculty = await db.User.create({
      id: uuidv4(),
      name, email, department, designation, role: 'faculty',
      password_hash: hash
    });

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'MANUAL_ADD_FACULTY', entity: 'users',
      metadata: { email }
    });

    res.status(201).json({ success: true, faculty, defaultPassword: DEFAULT_PASSWORD });
  } catch (err) { next(err); }
};

const addExam = async (req, res, next) => {
  try {
    const { subject_code, subject_name, date, start_time, end_time, department, year, semester } = req.body;

    let subject = await db.Subject.findOne({ where: { code: subject_code } });
    if (!subject) {
      subject = await db.Subject.create({
        id: uuidv4(),
        code: subject_code, name: subject_name, department: department || null, year: year || null, semester: semester || null
      });
    }

    const exists = await db.Exam.findOne({ where: { subject_id: subject.id, date } });
    if (exists) return res.status(400).json({ success: false, message: `Exam for ${subject_code} on ${date} already exists.` });

    const exam = await db.Exam.create({
      id: uuidv4(),
      subject_id: subject.id, date, start_time, end_time, department: department || null, year: year || null, semester: semester || null,
      created_by: req.user.id
    });

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'MANUAL_ADD_EXAM', entity: 'exams',
      metadata: { subject_code, date }
    });

    res.status(201).json({ success: true, exam });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 2 — Preference Window State
// ═══════════════════════════════════════════════════════════════
const getPreferenceWindow = async (req, res, next) => {
  try {
    const value = await getConfig('preference_window_open', 'false');
    const exams = value === 'true'
      ? await db.Exam.findAll({
          where: { status: 'scheduled' },
          include: [
            { model: db.Subject, as: 'subject' },
            { model: db.Preference, as: 'preferences' }
          ],
          order: [['date', 'ASC'], ['start_time', 'ASC']]
        })
      : [];

    res.json({
      success: true,
      isOpen:  value === 'true',
      exams:   exams.map(e => ({
        ...e.toJSON(),
        preferenceCount: e.preferences?.length || 0
      }))
    });
  } catch (err) { next(err); }
};

const togglePreferenceWindow = async (req, res, next) => {
  try {
    const { open } = req.body;
    await setConfig('preference_window_open', open ? 'true' : 'false', req.user.id);
    await db.ActivityLog.create({
      user_id:  req.user.id, action: open ? 'PREF_WINDOW_OPEN' : 'PREF_WINDOW_CLOSE',
      entity:   'system_config', metadata: {}
    });
    res.json({ success: true, isOpen: !!open });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 3 — Smart Auto-Allocation
// ═══════════════════════════════════════════════════════════════
const runSmartAllocation = async (req, res, next) => {
  try {
    const { examId, dryRun } = req.body;
    let result;
    if (examId) {
      result = await smartAlloc.runSmartAllocationForExam(examId, req.user.id, !!dryRun);
    } else {
      result = await smartAlloc.runBulkSmartAllocation(req.user.id, !!dryRun);
    }
    res.json({ success: true, result });
  } catch (err) { next(err); }
};

const publishAllocation = async (req, res, next) => {
  try {
    const { examId } = req.params;
    await db.Exam.update({ allocation_published: true }, { where: { id: examId } });
    await db.ActivityLog.create({
      user_id: req.user.id, action: 'PUBLISH_ALLOCATION', entity: 'exams',
      metadata: { examId }
    });
    res.json({ success: true, message: 'Allocation published successfully' });
  } catch (err) { next(err); }
};

const swapFacultyDnD = async (req, res, next) => {
  try {
    const { allocationId, newFacultyId } = req.body;
    const updated = await smartAlloc.swapFaculty(allocationId, newFacultyId, req.user.id);
    res.json({ success: true, allocation: updated });
  } catch (err) { next(err); }
};

const moveStudentDnD = async (req, res, next) => {
  try {
    const { seatingId, newClassroomId, newSeatNumber } = req.body;
    const updated = await smartAlloc.moveStudent(seatingId, newClassroomId, newSeatNumber, req.user.id);
    res.json({ success: true, seating: updated });
  } catch (err) { next(err); }
};

const getAllocationSummary = async (req, res, next) => {
  try {
    const exams = await db.Exam.findAll({
      where: { status: 'scheduled' },
      include: [
        { model: db.Subject, as: 'subject' },
        {
          model: db.DutyAllocation, as: 'allocations',
          include: [
            { model: db.User,      as: 'faculty',   attributes: ['id','name','designation'] },
            { model: db.Classroom, as: 'classroom', attributes: ['id', 'raw_code', 'block', 'block_name', 'floor', 'room_number', 'capacity'] }
          ]
        },
        {
          model: db.SeatingPlan, as: 'seating',
          include: [
            { model: db.Classroom, as: 'classroom', attributes: ['id', 'raw_code', 'block', 'block_name', 'floor', 'room_number'] },
            { model: db.Student,   as: 'student',   attributes: ['id','roll_number','name'] }
          ]
        }
      ],
      order: [['date', 'ASC'], ['start_time', 'ASC']]
    });

    res.json({ success: true, exams: exams.map(e => e.toJSON()) });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 4 — Exception Handling & Makeup Exams
// ═══════════════════════════════════════════════════════════════
const flagAbsent = async (req, res, next) => {
  try {
    const { examId, studentId, reason } = req.body;
    const [record, created] = await db.AbsentRecord.upsert({
      id:         uuidv4(),
      exam_id:    examId,
      student_id: studentId,
      reason:     reason || null,
      is_valid:   true,
      flagged_by: req.user.id
    });

    res.json({ success: true, record, created });
  } catch (err) { next(err); }
};

const createMakeupExam = async (req, res, next) => {
  try {
    const { originalExamId, reason, scheduledDate, startTime, endTime } = req.body;

    const originalExam = await db.Exam.findByPk(originalExamId, {
      include: [{ model: db.Subject, as: 'subject' }]
    });
    if (!originalExam) return res.status(404).json({ success: false, message: 'Original exam not found' });

    // Find classrooms available at the scheduled time
    const conflictingRooms = await db.SeatingPlan.findAll({
      include: [{
        model: db.Exam, as: 'exam',
        where: { date: scheduledDate, start_time: startTime }
      }],
      attributes: ['classroom_id']
    });
    const busyRoomIds = new Set(conflictingRooms.map(r => r.classroom_id));

    const availableRoom = await db.Classroom.findOne({
      where: {
        is_available: true,
        id:           { [Op.notIn]: [...busyRoomIds] }
      },
      order: [['capacity', 'ASC']]
    });

    // Find available faculty at that time
    const busyFaculty = await db.DutyAllocation.findAll({
      include: [{
        model: db.Exam, as: 'exam',
        where: { date: scheduledDate, start_time: startTime }
      }],
      attributes: ['faculty_id']
    });
    const busyFacultyIds = new Set(busyFaculty.map(d => d.faculty_id));

    const availableFaculty = await db.User.findOne({
      where: {
        role:      'faculty',
        is_active: true,
        id:        { [Op.notIn]: [...busyFacultyIds] }
      }
    });

    // Clone the exam
    const newExamId = uuidv4();
    const newExam = await db.Exam.create({
      id:          newExamId,
      subject_id:  originalExam.subject_id,
      date:        scheduledDate || originalExam.date,
      start_time:  startTime    || originalExam.start_time,
      end_time:    endTime      || originalExam.end_time,
      department:  originalExam.department,
      year:        originalExam.year,
      semester:    originalExam.semester,
      status:      'scheduled',
      is_makeup:   true,
      parent_exam_id: originalExamId,
      created_by:  req.user.id
    });

    // Create makeup exam record
    const makeupRecord = await db.MakeupExam.create({
      id:              uuidv4(),
      original_exam_id: originalExamId,
      new_exam_id:      newExamId,
      reason:           reason || null,
      status:           'scheduled',
      created_by:       req.user.id
    });

    // Immediately allocate room + faculty (bypass preference window)
    if (availableRoom && availableFaculty) {
      await db.DutyAllocation.create({
        id:           uuidv4(),
        exam_id:      newExamId,
        faculty_id:   availableFaculty.id,
        classroom_id: availableRoom.id,
        role:         'invigilator',
        is_manual:    true
      });
    }

    // Link absent records to makeup exam
    await db.AbsentRecord.update(
      { makeup_exam_id: makeupRecord.id },
      { where: { exam_id: originalExamId, is_valid: true, makeup_exam_id: null } }
    );

    await db.ActivityLog.create({
      user_id:  req.user.id, action: 'CREATE_MAKEUP_EXAM', entity: 'makeup_exams',
      metadata: { originalExamId, newExamId, makeupId: makeupRecord.id }
    });

    res.status(201).json({
      success:      true,
      makeupExam:   makeupRecord.toJSON(),
      newExam:      newExam.toJSON(),
      roomAssigned: availableRoom?.room_number || null,
      facultyAssigned: availableFaculty?.name || null
    });
  } catch (err) { next(err); }
};

const listMakeupExams = async (req, res, next) => {
  try {
    const makeups = await db.MakeupExam.findAll({
      include: [
        { model: db.Exam, as: 'originalExam', include: [{ model: db.Subject, as: 'subject' }] },
        { model: db.Exam, as: 'newExam' }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, makeups: makeups.map(m => m.toJSON()) });
  } catch (err) { next(err); }
};

const getAbsentStudents = async (req, res, next) => {
  try {
    const { examId } = req.params;
    const records = await db.AbsentRecord.findAll({
      where:   examId ? { exam_id: examId } : {},
      include: [
        { model: db.Student,    as: 'student', attributes: ['id','roll_number','name', 'email'] },
        { model: db.Exam,       as: 'exam',    include: [{ model: db.Subject, as: 'subject' }] },
        { model: db.MakeupExam, as: 'makeupExam' }
      ]
    });
    res.json({ success: true, records: records.map(r => r.toJSON()) });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 5 — Preference Review Board
// ═══════════════════════════════════════════════════════════════
const getFacultyPreferences = async (req, res, next) => {
  try {
    // 1. Submitted Preferences
    const submittedRaw = await db.Preference.findAll({
      include: [
        { model: db.User, as: 'faculty', attributes: ['id', 'name', 'designation', 'duty_count'] },
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }], attributes: ['id', 'date', 'start_time', 'end_time'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    const submitted = submittedRaw.map(p => ({
      id: p.id,
      faculty_id: p.faculty_id,
      faculty_name: p.faculty?.name || 'Unknown',
      designation: p.faculty?.designation || 'Faculty',
      duty_count: p.faculty?.duty_count || 0,
      exam: p.exam?.subject?.name || 'N/A',
      date: p.exam?.date,
      time: p.exam ? `${p.exam.start_time} - ${p.exam.end_time}` : '',
      priority: p.priority,
      status: p.status,
      note: p.note,
      submittedAt: p.createdAt
    }));

    // 2. Missing Submissions
    const allFaculty = await db.User.findAll({
      where: { role: 'faculty', is_active: true },
      attributes: ['id', 'name', 'email', 'designation']
    });

    const submittedFacultyIds = new Set(submittedRaw.map(p => p.faculty_id));
    const pending = allFaculty.filter(f => !submittedFacultyIds.has(f.id));

    res.json({ success: true, submitted, pending });
  } catch (err) { next(err); }
};

const sendPreferenceReminder = async (req, res, next) => {
  try {
    const { facultyId } = req.body;
    const faculty = await db.User.findByPk(facultyId);
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found' });

    const subject = `[Action Required] Submit Exam Duty Preferences`;
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;">
        <p>Dear <strong>${faculty.name}</strong>,</p>
        <p>Please log in to the Exam Management System and submit your duty preferences.</p>
        <p>The preference window is currently open, but will be closing soon prior to the allocation process.</p>
        <p>Thank you.</p>
      </div>
    `;

    await emailService.sendCustomEmail(faculty.email, subject, html);
    
    await db.ActivityLog.create({
      user_id: req.user.id, action: 'SEND_PREFERENCE_REMINDER', entity: 'users', metadata: { facultyId }
    });

    res.json({ success: true, message: `Reminder sent to ${faculty.name}` });
  } catch (err) { next(err); }
};

const resetIngestedData = async (req, res, next) => {
  try {
    // We will clear out tables that are populated via CSV.
    // Order matters due to foreign keys. Let's just DESTROY all.
    await db.ActivityLog.destroy({ where: {} });
    await db.AbsentRecord.destroy({ where: {} });
    await db.SeatingPlan.destroy({ where: {} });
    await db.DutyAllocation.destroy({ where: {} });
    await db.Preference.destroy({ where: {} });
    await db.Exam.destroy({ where: {} });
    await db.Student.destroy({ where: {} });
    await db.Classroom.destroy({ where: {} });
    // For users, we only delete faculty to preserve admin/coordinator accounts
    await db.User.destroy({ where: { role: 'faculty' } });

    res.json({ success: true, message: 'All CSV ingested data has been wiped clean.' });
  } catch (err) { next(err); }
};

const getStudents = async (req, res, next) => {
  try {
    const students = await db.Student.findAll({ order: [['roll_number', 'ASC']] });
    res.json({ success: true, students });
  } catch (err) { next(err); }
};

const getFaculty = async (req, res, next) => {
  try {
    const faculty = await db.User.findAll({ where: { role: 'faculty' }, order: [['name', 'ASC']] });
    res.json({ success: true, faculty });
  } catch (err) { next(err); }
};

const getExams = async (req, res, next) => {
  try {
    const exams = await db.Exam.findAll({ include: [{ model: db.Subject, as: 'subject' }], order: [['date', 'ASC']] });
    res.json({ success: true, exams });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 5.5 — Multi-Pass Auto-Allotment Engine
// ═══════════════════════════════════════════════════════════════
const runMultiPassAllocation = async (req, res, next) => {
  try {
    const { examId, dryRun } = req.body;
    let result;
    if (examId) {
      result = await multiPassAlloc.runMultiPassAllocation(examId, req.user.id, !!dryRun);
    } else {
      result = await multiPassAlloc.runBulkMultiPassAllocation(req.user.id, !!dryRun);
    }
    res.json({ success: true, result });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 5.6 — Preference Approval Loop (Coordinator Review)
// ═══════════════════════════════════════════════════════════════

const getPendingPreferences = async (req, res, next) => {
  try {
    const prefs = await db.Preference.findAll({
      include: [
        { model: db.User, as: 'faculty', attributes: ['id','name','email','designation','standard_duty_count','buffer_duties'] },
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json({
      success: true,
      preferences: prefs.map(p => ({
        id:          p.id,
        status:      p.status,
        reason:      p.reason,
        note:        p.note,
        faculty:     p.faculty,
        exam: { id: p.exam?.id, date: p.exam?.date, start_time: p.exam?.start_time, subject: p.exam?.subject },
        submittedAt: p.createdAt
      }))
    });
  } catch (err) { next(err); }
};

const approvePreference = async (req, res, next) => {
  try {
    const { prefId } = req.params;
    const pref = await db.Preference.findByPk(prefId);
    if (!pref) return res.status(404).json({ success: false, message: 'Preference not found' });
    await pref.update({ status: 'Approved', reviewed_by: req.user.id });
    await db.ActivityLog.create({ user_id: req.user.id, action: 'APPROVE_PREFERENCE', entity: 'preferences', metadata: { prefId } });
    res.json({ success: true, preference: pref });
  } catch (err) { next(err); }
};

const rejectPreference = async (req, res, next) => {
  try {
    const { prefId } = req.params;
    const pref = await db.Preference.findByPk(prefId);
    if (!pref) return res.status(404).json({ success: false, message: 'Preference not found' });
    await pref.update({ status: 'Rejected', reviewed_by: req.user.id });
    await db.ActivityLog.create({ user_id: req.user.id, action: 'REJECT_PREFERENCE', entity: 'preferences', metadata: { prefId } });
    res.json({ success: true, preference: pref });
  } catch (err) { next(err); }
};

const approveAllPreferences = async (req, res, next) => {
  try {
    const [count] = await db.Preference.update(
      { status: 'Approved', reviewed_by: req.user.id },
      { where: { status: 'Pending' } }
    );
    await db.ActivityLog.create({ 
      user_id: req.user.id, 
      action: 'APPROVE_ALL_PREFERENCES', 
      entity: 'preferences', 
      metadata: { count } 
    });
    res.json({ success: true, message: `Successfully approved ${count} preferences.` });
  } catch (err) { next(err); }
};

// ═══════════════════════════════════════════════════════════════
// MODULE 5.7 — Sequence-Driven Allocation Engine (v2)
// ═══════════════════════════════════════════════════════════════

const runSequenceAllocation = async (req, res, next) => {
  try {
    const { examId, dryRun } = req.body;
    const result = examId
      ? await seqAlloc.runSequenceAllocation(examId, req.user.id, !!dryRun)
      : await seqAlloc.runBulkSequenceAllocation(req.user.id, !!dryRun);
    res.json({ success: true, result });
  } catch (err) { next(err); }
};

// Student seat lookup (public-facing roll number search)
const getStudentSeatInfo = async (req, res, next) => {
  try {
    const { rollNumber } = req.params;
    const student = await db.Student.findOne({ where: { roll_number: rollNumber } });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const seats = await db.SeatingPlan.findAll({
      where: { student_id: student.id },
      include: [
        { model: db.Classroom, as: 'classroom', attributes: ['raw_code','block_name','floor'] },
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] }
      ]
    });

    res.json({
      success: true,
      student: { name: student.name, roll_number: student.roll_number, subject_code: student.subject_code },
      seats: seats.map(s => ({
        room_code:   s.classroom?.raw_code,
        block_name:  s.classroom?.block_name,
        seat_number: s.seat_number,
        exam: { date: s.exam?.date, start_time: s.exam?.start_time, end_time: s.exam?.end_time, subject: s.exam?.subject }
      }))
    });
  } catch (err) { next(err); }
};

module.exports = {
  getStats,
  ingestStudentsCSV,
  ingestFacultyCSV,
  ingestExamsCSV,
  resetIngestedData,
  addStudent,
  addFaculty,
  addExam,
  getStudents,
  getFaculty,
  getExams,
  getPreferenceWindow,
  togglePreferenceWindow,
  runSmartAllocation,
  publishAllocation,
  swapFacultyDnD,
  moveStudentDnD,
  getAllocationSummary,
  flagAbsent,
  createMakeupExam,
  listMakeupExams,
  getAbsentStudents,
  getFacultyPreferences,
  sendPreferenceReminder,
  runMultiPassAllocation,
  getPendingPreferences,
  approvePreference,
  rejectPreference,
  approveAllPreferences,
  runSequenceAllocation,
  getStudentSeatInfo
};
