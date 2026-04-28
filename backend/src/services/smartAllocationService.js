const db = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');

const MAX_WEEKLY_WORKLOAD = 5; // default, overridden by SystemConfig

/**
 * Get the max weekly workload from SystemConfig, falling back to default.
 */
async function getMaxWorkload() {
  const cfg = await db.SystemConfig.findByPk('max_weekly_workload');
  return cfg ? parseInt(cfg.value) || MAX_WEEKLY_WORKLOAD : MAX_WEEKLY_WORKLOAD;
}

/**
 * Run unified smart allocation for a single exam:
 * 1. Seat students across rooms by capacity
 * 2. Assign faculty invigilators using preference-first, workload-aware logic
 */
const runSmartAllocationForExam = async (examId, coordinatorId, dryRun = false) => {
  const maxWorkload = await getMaxWorkload();

  // ── Fetch Exam ─────────────────────────────────────────────
  const exam = await db.Exam.findByPk(examId, {
    include: [{ model: db.Subject, as: 'subject' }]
  });
  if (!exam) throw new Error(`Exam ${examId} not found`);

  // ── Fetch students enrolled in this subject ─────────────────
  const students = await db.Student.findAll({
    where: { subject_code: exam.subject.code },
    order: [['roll_number', 'ASC']]
  });

  // ── Fetch available classrooms ───────────────────────────────
  const classrooms = await db.Classroom.findAll({
    where: { is_available: true },
    order: [['capacity', 'ASC']]
  });

  if (classrooms.length === 0) throw new Error('No classrooms available');

  // ── Fetch faculty preferences for this exam ──────────────────
  const preferences = await db.Preference.findAll({
    where: { exam_id: examId },
    order: [['priority', 'ASC']]
  });
  const preferredFacultyIds = new Set(preferences.map(p => p.faculty_id));

  // ── Fetch weekly duty counts (workload) ──────────────────────
  const slotKey = `${exam.date}|${exam.start_time}`;
  const allFaculty = await db.User.findAll({
    where: { role: 'faculty', is_active: true }
  });

  const dutyCountMap = {};
  const busySlotMap  = {};
  const existingDuties = await db.DutyAllocation.findAll({
    include: [{ model: db.Exam, as: 'exam' }]
  });
  existingDuties.forEach(d => {
    dutyCountMap[d.faculty_id] = (dutyCountMap[d.faculty_id] || 0) + 1;
    if (!busySlotMap[d.faculty_id]) busySlotMap[d.faculty_id] = new Set();
    if (d.exam) busySlotMap[d.faculty_id].add(`${d.exam.date}|${d.exam.start_time}`);
  });

  // ── Fetch faculty-subject conflicts (don't invigilate own subject) ─
  const facultyWithSubjects = await db.User.findAll({
    where: { role: 'faculty' },
    include: [{ model: db.Subject, through: 'faculty_subjects' }]
  });
  const teachesMap = {};
  facultyWithSubjects.forEach(f => {
    teachesMap[f.id] = new Set(f.Subjects?.map(s => s.id) || []);
  });

  // ── Student Seating ──────────────────────────────────────────
  await db.SeatingPlan.destroy({ where: { exam_id: examId } });

  const seatingRows   = [];
  const roomSummaries = [];
  const roomFacultyNeeds = [];
  let studentIdx = 0;

  for (const room of classrooms) {
    if (studentIdx >= students.length && seatingRows.length > 0) break;

    const roomStudents = [];
    let seatNum = 1;

    while (seatNum <= room.capacity && studentIdx < students.length) {
      const student = students[studentIdx++];
      const seatLabel = `${room.raw_code}-${String(seatNum).padStart(3, '0')}`;
      seatingRows.push({
        exam_id:      examId,
        classroom_id: room.id,
        student_id:   student.id,
        seat_number:  seatLabel
      });
      roomStudents.push({ ...student.toJSON(), seat: seatLabel });
      seatNum++;
    }

    if (roomStudents.length > 0) {
      // Rule: 1 invigilator for ≤35 students, 2 invigilators for >35, never more than 2.
      const facultyNeeded = roomStudents.length > 35 ? 2 : 1;
      roomSummaries.push({
        room_id:      room.id,
        room_number:  room.raw_code,
        building:     room.block_name,
        capacity:     room.capacity,
        assigned:     roomStudents.length,
        faculty_needed: facultyNeeded,
        students:     roomStudents
      });
      roomFacultyNeeds.push({ room, facultyNeeded });
    }
  }

  // ── Faculty Assignment ────────────────────────────────────────
  const totalFacultyNeeded = roomFacultyNeeds.reduce((acc, r) => acc + r.facultyNeeded, 0);

  // Filter eligible faculty
  const eligibleFaculty = allFaculty.filter(f => {
    if (busySlotMap[f.id]?.has(slotKey)) return false;               // busy at this time
    if (teachesMap[f.id]?.has(exam.subject_id)) return false;        // teaches this subject
    if ((dutyCountMap[f.id] || 0) >= maxWorkload) return false;      // exceeded workload
    if (existingDuties.some(d => d.exam_id === examId && d.faculty_id === f.id)) return false; // already assigned
    return true;
  });

  // Sort: preferred → lower workload → designation
  const DESIG_PRIORITY = { assistant: 1, associate: 2, professor: 3 };
  const sortedFaculty = [...eligibleFaculty].sort((a, b) => {
    const aPref = preferredFacultyIds.has(a.id) ? 0 : 1;
    const bPref = preferredFacultyIds.has(b.id) ? 0 : 1;
    if (aPref !== bPref) return aPref - bPref;
    const aDuties = dutyCountMap[a.id] || 0;
    const bDuties = dutyCountMap[b.id] || 0;
    if (aDuties !== bDuties) return aDuties - bDuties;
    return (DESIG_PRIORITY[a.designation] || 99) - (DESIG_PRIORITY[b.designation] || 99);
  });

  const assignedDuties = [];
  const conflicts      = [];
  let facultySlice     = 0;

  for (const { room, facultyNeeded } of roomFacultyNeeds) {
    const picks = [];
    while (picks.length < facultyNeeded && facultySlice < sortedFaculty.length) {
      picks.push(sortedFaculty[facultySlice++]);
    }
    if (picks.length < facultyNeeded) {
      conflicts.push({
        room_number: room.raw_code,
        needed:      facultyNeeded,
        assigned:    picks.length,
        message:     `Only ${picks.length}/${facultyNeeded} invigilators found`
      });
    }
    for (const f of picks) {
      assignedDuties.push({
        exam_id:      examId,
        faculty_id:   f.id,
        classroom_id: room.id,
        role:         'invigilator',
        is_manual:    false
      });
      dutyCountMap[f.id] = (dutyCountMap[f.id] || 0) + 1;
      if (!busySlotMap[f.id]) busySlotMap[f.id] = new Set();
      busySlotMap[f.id].add(slotKey);
    }
  }

  // ── Persist ───────────────────────────────────────────────────
  if (!dryRun) {
    if (seatingRows.length > 0) {
      await db.SeatingPlan.bulkCreate(seatingRows);
    }
    if (assignedDuties.length > 0) {
      await db.DutyAllocation.bulkCreate(assignedDuties, {
        updateOnDuplicate: ['classroom_id', 'role']
      });
    }
    await db.ActivityLog.create({
      user_id:  coordinatorId,
      action:   'SMART_ALLOCATION',
      entity:   'exams',
      metadata: {
        examId,
        studentsSeated:  seatingRows.length,
        facultyAssigned: assignedDuties.length,
        conflicts:       conflicts.length
      }
    });
  }

  return {
    exam:           exam.toJSON(),
    rooms:          roomSummaries,
    duties:         assignedDuties,
    conflicts,
    studentsSeated: seatingRows.length,
    facultyAssigned: assignedDuties.length,
    unassignedStudents: students.length - studentIdx
  };
};

/**
 * Run smart allocation for ALL scheduled, unpublished exams.
 */
const runBulkSmartAllocation = async (coordinatorId, dryRun = false) => {
  const exams = await db.Exam.findAll({
    where: { status: 'scheduled', allocation_published: false }
  });

  const results = [];
  for (const exam of exams) {
    try {
      const result = await runSmartAllocationForExam(exam.id, coordinatorId, dryRun);
      results.push({ examId: exam.id, success: true, ...result });
    } catch (err) {
      logger.error(`Allocation failed for exam ${exam.id}:`, err.message);
      results.push({ examId: exam.id, success: false, error: err.message });
    }
  }
  return results;
};

/**
 * Swap faculty on a DutyAllocation (drag-and-drop).
 */
const swapFaculty = async (allocationId, newFacultyId, coordinatorId) => {
  const allocation = await db.DutyAllocation.findByPk(allocationId);
  if (!allocation) throw new Error('Allocation not found');

  const oldFacultyId = allocation.faculty_id;
  await allocation.update({ faculty_id: newFacultyId, is_manual: true });

  await db.ActivityLog.create({
    user_id:  coordinatorId,
    action:   'SWAP_FACULTY',
    entity:   'duty_allocations',
    metadata: { allocationId, oldFacultyId, newFacultyId }
  });

  return allocation;
};

/**
 * Move a student's seating to a different classroom (drag-and-drop).
 */
const moveStudent = async (seatingId, newClassroomId, newSeatNumber, coordinatorId) => {
  const seat = await db.SeatingPlan.findByPk(seatingId);
  if (!seat) throw new Error('Seating record not found');

  await seat.update({ classroom_id: newClassroomId, seat_number: newSeatNumber || seat.seat_number });

  await db.ActivityLog.create({
    user_id:  coordinatorId,
    action:   'MOVE_STUDENT',
    entity:   'seating_plans',
    metadata: { seatingId, newClassroomId }
  });

  return seat;
};

/**
 * Existing simple auto allocation (kept for backward compatibility).
 */
const { runAutoAllocation, manualAssign, removeDuty } = require('./allocationServiceLegacy');

module.exports = {
  runSmartAllocationForExam,
  runBulkSmartAllocation,
  swapFaculty,
  moveStudent,
  runAutoAllocation,
  manualAssign,
  removeDuty
};
