const db = require('../models');
const emailService = require('./emailService');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

const DESIGNATION_PRIORITY = { assistant: 1, associate: 2, professor: 3 };

/**
 * Run auto-allocation for all scheduled exams that don't have full coverage.
 */
const runAutoAllocation = async (adminId, dryRun = false) => {
  // 1. Fetch all scheduled exams with subject info
  const exams = await db.Exam.findAll({
    where: { status: 'scheduled' },
    include: [{ model: db.Subject, as: 'subject' }],
    order: [['date', 'ASC'], ['start_time', 'ASC']]
  });

  if (!exams || exams.length === 0) return { allocated: [], skipped: [], conflicts: [] };

  // 2. Fetch all active faculty
  const faculty = await db.User.findAll({
    where: { role: 'faculty', is_active: true }
  });

  // 3. Fetch existing duty allocations
  const existingDuties = await db.DutyAllocation.findAll({
    include: [{ model: db.Exam, as: 'exam' }]
  });

  // Build maps for fast lookups
  const dutyCountMap   = {};   // facultyId -> number of duties
  const busySlotMap    = {};   // facultyId -> Set of "date|start_time" strings

  existingDuties.forEach(d => {
    dutyCountMap[d.faculty_id]  = (dutyCountMap[d.faculty_id] || 0) + 1;
    if (!busySlotMap[d.faculty_id]) busySlotMap[d.faculty_id] = new Set();
    const exam = d.exam;
    if (exam) {
      busySlotMap[d.faculty_id].add(`${exam.date}|${exam.start_time}`);
    }
  });

  // 4. Fetch faculty–subject conflicts
  // Note: We need to handle the many-to-many relationship
  const facultyWithSubjects = await db.User.findAll({
    where: { role: 'faculty' },
    include: [{ model: db.Subject, through: 'faculty_subjects' }]
  });
  
  const teachesMap = {}; 
  facultyWithSubjects.forEach(f => {
    teachesMap[f.id] = new Set(f.Subjects?.map(s => s.id) || []);
  });

  // 5. Fetch faculty preferences
  const preferences = await db.Preference.findAll();
  const prefMap = {}; 
  preferences.forEach(p => {
    if (!prefMap[p.exam_id]) prefMap[p.exam_id] = new Set();
    prefMap[p.exam_id].add(p.faculty_id);
  });

  // 6. Sort faculty function
  const sortFaculty = (list, examId) =>
    [...list].sort((a, b) => {
      const aPref = prefMap[examId]?.has(a.id) ? 0 : 1;
      const bPref = prefMap[examId]?.has(b.id) ? 0 : 1;
      if (aPref !== bPref) return aPref - bPref;

      const aDes = DESIGNATION_PRIORITY[a.designation] ?? 99;
      const bDes = DESIGNATION_PRIORITY[b.designation] ?? 99;
      if (aDes !== bDes) return aDes - bDes;

      return (dutyCountMap[a.id] || 0) - (dutyCountMap[b.id] || 0);
    });

  // 7. Allocation Loop
  const allocated  = [];
  const skipped    = [];
  const conflicts  = [];
  const toInsert   = [];

  for (const exam of exams) {
    const slotKey = `${exam.date}|${exam.start_time}`;
    const required = exam.student_count > 0 ? Math.ceil(exam.student_count / 35) : 1;

    const alreadyAllocatedCount = existingDuties.filter(d => d.exam_id === exam.id).length;
    const needed = required - alreadyAllocatedCount;

    if (needed <= 0) {
      skipped.push({ examId: exam.id, reason: 'Already fully staffed' });
      continue;
    }

    const eligible = sortFaculty(
      faculty.filter(f => {
        const isAlreadyAssigned = existingDuties.some(d => d.exam_id === exam.id && d.faculty_id === f.id);
        if (isAlreadyAssigned) return false;
        if (teachesMap[f.id]?.has(exam.subject_id)) return false;
        if (busySlotMap[f.id]?.has(slotKey)) return false;
        return true;
      }),
      exam.id
    );

    if (eligible.length < needed) {
      conflicts.push({
        examId: exam.id,
        subjectCode: exam.subject.code,
        date: exam.date,
        required,
        available: eligible.length,
        message: `Only ${eligible.length}/${needed} faculty available`
      });
    }

    const picks = eligible.slice(0, needed);
    for (const f of picks) {
      toInsert.push({
        exam_id:    exam.id,
        faculty_id: f.id,
        role:       'invigilator',
        is_manual:  false
      });
      allocated.push({ examId: exam.id, facultyId: f.id, name: f.name });

      dutyCountMap[f.id] = (dutyCountMap[f.id] || 0) + 1;
      if (!busySlotMap[f.id]) busySlotMap[f.id] = new Set();
      busySlotMap[f.id].add(slotKey);
    }
  }

  // 8. Persist
  if (!dryRun && toInsert.length > 0) {
    await db.DutyAllocation.bulkCreate(toInsert, {
      updateOnDuplicate: ['role']
    });

    await db.ActivityLog.create({
      user_id: adminId,
      action: 'AUTO_ALLOCATION',
      entity: 'duty_allocations',
      metadata: { count: toInsert.length, conflicts: conflicts.length }
    });

    _sendAllocationEmails(toInsert, exams, faculty).catch(err =>
      logger.error('Email send failure', { error: err.message })
    );
  }

  return { allocated, skipped, conflicts, total: toInsert.length };
};

const manualAssign = async (examId, facultyId, classroomId, adminId) => {
  await db.DutyAllocation.upsert({
    exam_id:     examId,
    faculty_id:  facultyId,
    classroom_id: classroomId || null,
    role:        'invigilator',
    is_manual:   true
  });

  await db.ActivityLog.create({
    user_id: adminId,
    action: 'MANUAL_ASSIGN',
    entity: 'duty_allocations',
    metadata: { examId, facultyId }
  });
};

const removeDuty = async (allocationId, adminId) => {
  await db.DutyAllocation.destroy({ where: { id: allocationId } });

  await db.ActivityLog.create({
    user_id: adminId,
    action: 'REMOVE_DUTY',
    entity: 'duty_allocations',
    metadata: { allocationId }
  });
};

async function _sendAllocationEmails(insertedDuties, exams, faculty) {
  const examMap = Object.fromEntries(exams.map(e => [e.id, e]));
  const facultyMap = Object.fromEntries(faculty.map(f => [f.id, f]));

  for (const duty of insertedDuties) {
    const fac  = facultyMap[duty.faculty_id];
    const exam = examMap[duty.exam_id];
    if (fac && exam && fac.email) {
      await emailService.sendDutyAssignedEmail(fac.toJSON(), exam.toJSON()).catch(() => {});
    }
  }
}

module.exports = { runAutoAllocation, manualAssign, removeDuty };
