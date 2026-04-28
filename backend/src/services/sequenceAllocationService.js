/**
 * ═══════════════════════════════════════════════════════════════════════
 * SEQUENCE-DRIVEN SMART ALLOCATION ENGINE v3
 * Smart Exam Management System — Backend Service
 *
 * ALGORITHM OVERVIEW
 * ──────────────────
 * Phase 1  →  CSV-Sequence Student Seating
 *             Sort students by csv_sequence within their subject group.
 *             Sort rooms by csv_sequence (exact upload order).
 *             Fill rooms to standard capacity.
 *             If students remain: 2-per-bench override on used rooms.
 *
 * Phase 2  →  Per-Room Invigilator Calculation
 *             ≤35 students  → 1 Primary Invigilator per room
 *             >35 students  → 2 Primary Invigilators per room (hard cap)
 *             Relievers     → Math.floor(totalPrimary / 6)
 *
 * Phase 3  →  Per-Room Faculty Assignment with Hierarchy + Buffer
 *   Pass 1 (Standard Quota)
 *     ─ Check approved preferences first (bypass quota check)
 *     ─ Sort: Associate Professor → Assistant Professor → Professor
 *     ─ Assign only if standard_duty_count < QUOTA[designation]
 *     ─ Each assigned duty row carries a specific classroom_id
 *   Pass 2 (Emergency Buffer)
 *     ─ Fires when Pass 1 cannot fill all slots
 *     ─ Re-sort remaining pool by buffer_duties DESC (most reserve first)
 *     ─ Assign from buffer; DECREMENT buffer_duties (not standard_duty_count)
 *     ─ Flag is_buffer_assignment = true on the duty row
 * ═══════════════════════════════════════════════════════════════════════
 */

const db     = require('../models');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

// ─────────────────────────────────────────────────────────────────────────────
// HIERARCHY CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Maximum standard duties per allocation cycle per designation.
 * Associate Professors carry the heaviest load; Professors the lightest.
 */
const QUOTA = {
  assistant: 6,
  associate: 4,
  professor: 2,
};

/**
 * Sort weights for Pool 1 (Primary Invigilators).
 * Assistants fill first because they are the main workhorses.
 */
const PRIMARY_SORT_WEIGHT = { assistant: 1, associate: 2, professor: 3 };

/**
 * Sort weights for Pool 2 (Relievers).
 * Associates prioritized for relievers as it benefits from experience.
 */
const RELIEVER_SORT_WEIGHT = { associate: 1, assistant: 2, professor: 3 };

/** Human-readable designation labels returned to the UI */
const DESIG_LABEL = {
  associate: 'Associate Professor',
  assistant: 'Assistant Professor',
  professor: 'Professor',
};


// ─────────────────────────────────────────────────────────────────────────────
// PHASE 1  —  CSV-SEQUENCE STUDENT SEATING
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Seats students into rooms in the exact order they appeared in the
 * uploaded CSV files (guaranteed by csv_sequence columns).
 *
 * Returns:
 *  - seatingRows    DB rows ready for SeatingPlan.bulkCreate()
 *  - roomSummaries  Per-room metadata used by Phase 2 & 3
 *  - densityOverride true if the 2-per-bench fallback was triggered
 *  - overrideRooms  List of room codes that hit override capacity
 */
const runStudentSeating = async (examId, exam) => {
  // ── Fetch students for this exam's subject, strictly sorted by CSV order ──
  const students = await db.Student.findAll({
    where: { subject_code: exam.subject.code },
    order: [
      ['csv_sequence', 'ASC'],  // PRIMARY sort: upload row order
      ['roll_number',  'ASC'],  // TIE-BREAK: alphabetical roll number
    ],
  });

  if (students.length === 0) {
    logger.warn(`[Phase1] No students for subject ${exam.subject.code}`);
    return { seatingRows: [], roomSummaries: [], densityOverride: false, overrideRooms: [] };
  }

  // ── Fetch available rooms, strictly sorted by CSV upload sequence ──────────
  // csv_sequence was captured at ingest time and reflects the coordinator's
  // deliberate room ordering (e.g. N-block → S-block → J-block).
  const rooms = await db.Classroom.findAll({
    where: { is_available: true },
    order: [
      ['csv_sequence', 'ASC'],  // PRIMARY sort: coordinator upload order
      ['raw_code',     'ASC'],  // TIE-BREAK: alphabetical room code
    ],
  });

  if (rooms.length === 0) throw new Error('No classrooms available — ingest room CSV first');

  // ── SEATING PASS 1: Fill rooms at standard capacity ───────────────────────
  let studentIdx = 0;
  const roomAllocations = [];  // [{ room, seats: [{ student, seatLabel }] }]

  for (const room of rooms) {
    // Stop early if all students have been placed
    if (studentIdx >= students.length) break;

    const seats = [];
    let seatNum = 1;

    // Fill this room up to its registered capacity
    while (seatNum <= room.capacity && studentIdx < students.length) {
      const student = students[studentIdx++];
      // Seat label format: "N-510-001" — room code + zero-padded seat number
      const seatLabel = `${room.raw_code}-${String(seatNum).padStart(3, '0')}`;
      seats.push({ student, seatLabel });
      seatNum++;
    }

    if (seats.length > 0) {
      roomAllocations.push({ room, seats });
    }
  }

  // ── SEATING PASS 2: 2-per-bench density override ──────────────────────────
  // Triggered when all rooms are full but students still remain.
  // We loop BACK through already-used rooms and add one extra student per
  // existing seat slot (bench-sharing). Seat label gets a "B" prefix to
  // visually distinguish override seats on the printed plan.
  let densityOverride = false;
  const overrideRooms = [];

  if (studentIdx < students.length) {
    densityOverride = true;
    const remaining = students.length - studentIdx;
    logger.warn(`[Phase1] ${remaining} students unplaced after standard fill → 2-per-bench override`);

    for (const alloc of roomAllocations) {
      if (studentIdx >= students.length) break;

      const { room, seats } = alloc;
      const extraSlots = room.capacity; // one extra per existing seat = double occupancy

      let extraAdded = 0;
      for (let slot = 1; slot <= extraSlots && studentIdx < students.length; slot++) {
        const student  = students[studentIdx++];
        const seatLabel = `${room.raw_code}-B${String(slot).padStart(3, '0')}`;
        seats.push({ student, seatLabel });
        extraAdded++;
      }

      if (extraAdded > 0) overrideRooms.push(room.raw_code);
    }
  }

  // ── Build DB rows and per-room summaries ──────────────────────────────────
  const seatingRows  = [];
  const roomSummaries = [];

  for (const { room, seats } of roomAllocations) {
    // One SeatingPlan row per student
    for (const { student, seatLabel } of seats) {
      seatingRows.push({
        exam_id:      examId,
        classroom_id: room.id,
        student_id:   student.id,
        seat_number:  seatLabel,
      });
    }

    // Summary used by Phase 2 to calculate invigilator need
    roomSummaries.push({
      room_id:         room.id,
      room_code:       room.raw_code,           // e.g. "N-510"
      block_name:      room.block_name,
      capacity:        room.capacity,
      assigned_count:  seats.length,            // actual students placed
      is_density_room: overrideRooms.includes(room.raw_code),
    });
  }

  return { seatingRows, roomSummaries, densityOverride, overrideRooms };
};


// ─────────────────────────────────────────────────────────────────────────────
// PHASE 2  —  PER-ROOM INVIGILATOR NEED CALCULATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * For each populated room, calculates how many Primary Invigilators are needed.
 *   Rule: ≤35 students → 1 invigilator | >35 students → 2 (hard cap, never 3+)
 *
 * Reliever formula: Math.floor(totalPrimary / 6)
 *   e.g. 12 rooms with 1 invigilator each = 12 total → 2 Relievers
 *        6 rooms with 2 invigilators each = 12 total → 2 Relievers
 *
 * Returns roomNeeds (array) and aggregate totals.
 */
const calculateInvigilatorNeeds = (roomSummaries) => {
  let totalPrimaryNeeded = 0;

  // Annotate each room with its invigilator requirement
  const roomNeeds = roomSummaries.map(r => {
    // ≤35 → 1;  >35 → 2  (hard cap — never assign 3+)
    const needed = r.assigned_count > 35 ? 2 : 1;
    totalPrimaryNeeded += needed;
    return { ...r, invigilators_needed: needed };
  });

  // 1 Reliever per 6 Primary Invigilators (floating duty, not room-bound)
  const relieversNeeded = Math.ceil(totalPrimaryNeeded / 6);

  logger.info(`[Phase2] Rooms: ${roomSummaries.length} | Primary needed: ${totalPrimaryNeeded} | Relievers: ${relieversNeeded}`);

  return { roomNeeds, totalPrimaryNeeded, relieversNeeded };
};


// ─────────────────────────────────────────────────────────────────────────────
// PHASE 3  —  HIERARCHY & QUOTA FACULTY ASSIGNMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Assigns faculty to each room individually, so every DutyAllocation row
 * carries a specific classroom_id (not just exam_id).
 *
 * Two-pass strategy:
 *   Pass 1 — Standard quota pool (standard_duty_count < QUOTA[designation])
 *   Pass 2 — Emergency buffer pool (buffer_duties > 0, decremented on use)
 */
const runFacultyAssignment = async (
  examId, exam, roomNeeds, totalPrimaryNeeded, relieversNeeded, coordinatorId
) => {

  // ── Pre-flight: build exclusion sets ─────────────────────────────────────

  // Faculty already linked to this exam (avoid duplicates)
  const existingRows = await db.DutyAllocation.findAll({
    where: { exam_id: examId }, attributes: ['faculty_id'],
  });
  const alreadyOnExam = new Set(existingRows.map(r => r.faculty_id));

  // Faculty busy at the same date+time slot (different exam, same window)
  const busyRows = await db.DutyAllocation.findAll({
    include: [{
      model: db.Exam, as: 'exam',
      where: { date: exam.date, start_time: exam.start_time },
      attributes: [],
    }],
    attributes: ['faculty_id'], raw: true,
  });
  const busyAtSlot = new Set(busyRows.map(r => r.faculty_id));

  // Approved preferences for this exam — these bypass the quota check
  const approvedRows = await db.Preference.findAll({
    where: { exam_id: examId, status: 'Approved' },
    attributes: ['faculty_id'],
  });
  const approvedPrefSet = new Set(approvedRows.map(r => r.faculty_id));

  // ── Load all active faculty with counters ─────────────────────────────────
  const allFaculty = await db.User.findAll({
    where:      { role: 'faculty', is_active: true },
    attributes: ['id', 'name', 'email', 'designation', 'duty_count', 'standard_duty_count', 'buffer_duties', 'buffer_credits'],
  });

  // Eligible = active + not already on this exam + not busy at this slot
  const eligible = allFaculty.filter(f =>
    !alreadyOnExam.has(f.id) && !busyAtSlot.has(f.id)
  );

  // ── Sort-pool factory ─────────────────────────────────────────────────────
  const buildPool = (weightMap) =>
    [...eligible].sort((a, b) => {
      // Approved preference: push to front
      const prefA = approvedPrefSet.has(a.id) ? 0 : 1;
      const prefB = approvedPrefSet.has(b.id) ? 0 : 1;
      if (prefA !== prefB) return prefA - prefB;

      // Designation hierarchy weight
      const wA = weightMap[a.designation] ?? 99;
      const wB = weightMap[b.designation] ?? 99;
      if (wA !== wB) return wA - wB;

      // Fairness tie-break
      return (a.standard_duty_count || 0) - (b.standard_duty_count || 0);
    });

  const poolPrimary  = buildPool(PRIMARY_SORT_WEIGHT);
  const poolReliever = buildPool(RELIEVER_SORT_WEIGHT);

  const dutyRows   = [];       
  const pickedIds  = new Set(alreadyOnExam); 

  let primaryAssigned  = 0;
  let relieversAssigned = 0;
  let bufferUsed        = 0;

  // ── PASS 1 PICKER: Assigns under standard quota ───────────────────────────
  const pickPass1 = (pool, roleType, classroomId = null) => {
    for (const f of pool) {
      if (pickedIds.has(f.id)) continue;

      const baseQuota   = QUOTA[f.designation] ?? 6;
      const effectiveQuota = Math.max(0, baseQuota - (f.buffer_credits || 0));
      const isApproved  = approvedPrefSet.has(f.id);

      if (isApproved || (f.standard_duty_count || 0) < effectiveQuota) {
        pickedIds.add(f.id);

        // Build the DutyAllocation row with the specific room attached
        dutyRows.push({
          id:                   uuidv4(),
          exam_id:              examId,
          faculty_id:           f.id,
          classroom_id:         classroomId,          // ← room-specific assignment
          role:                 'invigilator',
          role_type:            roleType,
          is_buffer_assignment: false,               // Pass 1 = standard quota
          is_manual:            false,
          status:               'assigned',
        });

        // Approved preferences do NOT count against standard quota
        if (!isApproved) {
          f.standard_duty_count = (f.standard_duty_count || 0) + 1;
        }
        f.duty_count = (f.duty_count || 0) + 1;
        return f;
      }
    }
    return null; // All eligible faculty are at quota
  };

  // ── PASS 2 PICKER: Assigns from emergency buffer pool ────────────────────
  /**
   * Used when Pass 1 exhausts all standard quotas.
   * Re-sorts by buffer_duties DESC — whoever has the most reserve goes first.
   * CRITICAL: decrements buffer_duties, NOT standard_duty_count.
   *
   * @param {Object[]} pool - Same sorted pool (will be filtered internally)
   * @param {string}   roleType
   * @param {string|null} classroomId
   * @returns {Object|null}
   */
  const pickPass2 = (pool, roleType, classroomId = null) => {
    // Filter to those with buffer remaining, then sort by most buffer first
    const candidates = pool
      .filter(f => !pickedIds.has(f.id) && (f.buffer_duties || 0) > 0)
      .sort((a, b) => (b.buffer_duties || 0) - (a.buffer_duties || 0));

    if (candidates.length === 0) return null;

    const f = candidates[0];
    pickedIds.add(f.id);

    dutyRows.push({
      id:                   uuidv4(),
      exam_id:              examId,
      faculty_id:           f.id,
      classroom_id:         classroomId,
      role:                 'invigilator',
      role_type:            roleType,
      is_buffer_assignment: true,           // ← Pass 2 flag
      is_manual:            false,
      status:               'assigned',
    });

    // CRUCIAL: decrement buffer, NOT standard_duty_count
    f.buffer_duties = (f.buffer_duties || 0) - 1;
    f.duty_count    = (f.duty_count || 0) + 1;
    return f;
  };

  // ══════════════════════════════════════════════════════════════════════════
  // PASS 1  —  PER-ROOM PRIMARY INVIGILATOR ASSIGNMENT
  // Iterate through rooms in csv_sequence order and assign invigilators
  // ══════════════════════════════════════════════════════════════════════════
  const roomAssignmentLog = []; // For the UI response — room-by-room breakdown

  for (const room of roomNeeds) {
    const roomEntry = {
      room_code:          room.room_code,
      room_id:            room.room_id,
      block_name:         room.block_name,
      student_count:      room.assigned_count,
      invigilators_needed: room.invigilators_needed,
      is_density_room:    room.is_density_room,
      assigned:           [],
    };

    // Assign the required number of invigilators for this specific room
    for (let slot = 0; slot < room.invigilators_needed; slot++) {
      const picked = pickPass1(poolPrimary, 'Primary Invigilator', room.room_id);
      if (picked) {
        primaryAssigned++;
        roomEntry.assigned.push({
          faculty_id:   picked.id,
          name:         picked.name,
          designation:  DESIG_LABEL[picked.designation] || picked.designation,
          role_type:    'Primary Invigilator',
          from_buffer:  false,
          is_preference_approved: approvedPrefSet.has(picked.id),
        });
      }
      // If null: slot stays empty — Pass 2 will fill it in the next loop
    }

    roomAssignmentLog.push(roomEntry);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // PASS 1  —  RELIEVER ASSIGNMENT
  // Relievers are NOT room-bound; classroom_id = null
  // ══════════════════════════════════════════════════════════════════════════
  const relieverLog = [];

  for (let i = 0; i < relieversNeeded; i++) {
    const picked = pickPass1(poolReliever, 'Reliever', null);
    if (picked) {
      relieversAssigned++;
      relieverLog.push({
        faculty_id:  picked.id,
        name:        picked.name,
        designation: DESIG_LABEL[picked.designation] || picked.designation,
        role_type:   'Reliever',
        from_buffer: false,
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // PASS 2  —  EMERGENCY BUFFER FILL
  // Fires only when Pass 1 could not fill all slots (quota exhaustion).
  // ══════════════════════════════════════════════════════════════════════════
  const primaryShortfall   = totalPrimaryNeeded   - primaryAssigned;
  const relieversShortfall = relieversNeeded - relieversAssigned;

  if (primaryShortfall > 0 || relieversShortfall > 0) {
    logger.warn(`[Pass2] Buffer triggered — ${primaryShortfall} primary + ${relieversShortfall} reliever slots unfilled`);

    // Fill remaining primary slots from buffer
    let bufferRoomIdx = 0;
    for (let i = 0; i < primaryShortfall; i++) {
      // Find the first room that still needs an invigilator
      while (
        bufferRoomIdx < roomNeeds.length &&
        roomAssignmentLog[bufferRoomIdx].assigned.length >= roomNeeds[bufferRoomIdx].invigilators_needed
      ) bufferRoomIdx++;

      const targetRoom = roomNeeds[bufferRoomIdx];
      const picked = pickPass2(poolPrimary, 'Primary Invigilator', targetRoom?.room_id ?? null);
      if (picked) {
        primaryAssigned++;
        bufferUsed++;
        roomAssignmentLog[bufferRoomIdx]?.assigned.push({
          faculty_id:  picked.id,
          name:        picked.name,
          designation: DESIG_LABEL[picked.designation] || picked.designation,
          role_type:   'Primary Invigilator',
          from_buffer: true,   // ← buffer flag for the UI badge
        });
      }
    }

    // Fill remaining reliever slots from buffer
    for (let i = 0; i < relieversShortfall; i++) {
      const picked = pickPass2(poolReliever, 'Reliever', null);
      if (picked) {
        relieversAssigned++;
        bufferUsed++;
        relieverLog.push({
          faculty_id:  picked.id,
          name:        picked.name,
          designation: DESIG_LABEL[picked.designation] || picked.designation,
          role_type:   'Reliever',
          from_buffer: true,
        });
      }
    }
  }

  // ── PERSIST: bulkCreate all DutyAllocation rows ──────────────────────────
  if (dutyRows.length > 0) {
    await db.DutyAllocation.bulkCreate(dutyRows, {
      updateOnDuplicate: ['role_type', 'classroom_id', 'is_buffer_assignment', 'status'],
    });

    // Update faculty counters in the DB
    for (const duty of dutyRows) {
      const f = allFaculty.find(x => x.id === duty.faculty_id);
      if (!f) continue;

      if (duty.is_buffer_assignment) {
        // Pass 2: only buffer_duties was decremented
        await db.User.update(
          { buffer_duties: f.buffer_duties, duty_count: f.duty_count },
          { where: { id: f.id } }
        );
      } else {
        // Pass 1: standard_duty_count was incremented
        await db.User.update(
          { standard_duty_count: f.standard_duty_count, duty_count: f.duty_count },
          { where: { id: f.id } }
        );
      }
    }
  }

  return {
    roomAssignmentLog,
    relieverLog,
    summary: {
      totalPrimaryNeeded,   primaryAssigned,
      relieversNeeded,      relieversAssigned,
      bufferUsed,
      totalDuties: dutyRows.length,
    },
  };
};


// ─────────────────────────────────────────────────────────────────────────────
// MASTER SLOT RUNNER — handles multiple exams in the same time slot
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Runs seating and allocation for all exams in a specific date/time slot.
 * This prevents room double-booking and allows mixed-subject rooms.
 */
const runSlotAllocation = async (slotExams, coordinatorId, dryRun = false) => {
  const slotResults = [];
  const allSeatingRows = [];
  const allDutyRows = [];

  // 1. Gather all students across all exams in this slot
  const examStudentMap = new Map(); // examId -> students[]
  let allStudents = [];

  for (const exam of slotExams) {
    const students = await db.Student.findAll({
      where: { subject_code: exam.subject.code },
      order: [['csv_sequence', 'ASC'], ['roll_number', 'ASC']],
    });
    examStudentMap.set(exam.id, students);
    allStudents = allStudents.concat(students.map(s => ({ ...s.toJSON(), exam_id: exam.id })));
  }

  if (allStudents.length === 0) return [];

  // 2. Fetch available rooms
  const rooms = await db.Classroom.findAll({
    where: { is_available: true },
    order: [['csv_sequence', 'ASC'], ['raw_code', 'ASC']],
  });

  // 3. SEATING PASS 1 (Standard)
  let studentIdx = 0;
  const roomAllocations = []; // [{ room, seats: [{ student, seatLabel, exam_id }] }]

  for (const room of rooms) {
    if (studentIdx >= allStudents.length) break;
    const seats = [];
    let seatNum = 1;
    while (seatNum <= room.capacity && studentIdx < allStudents.length) {
      const student = allStudents[studentIdx++];
      const seatLabel = `${room.raw_code}-${String(seatNum).padStart(3, '0')}`;
      seats.push({ student, seatLabel, exam_id: student.exam_id });
      seatNum++;
    }
    if (seats.length > 0) roomAllocations.push({ room, seats });
  }

  // 4. SEATING PASS 2 (Density Override)
  let densityOverride = false;
  const overrideRooms = [];
  if (studentIdx < allStudents.length) {
    densityOverride = true;
    for (const alloc of roomAllocations) {
      if (studentIdx >= allStudents.length) break;
      const { room, seats } = alloc;
      for (let slot = 1; slot <= room.capacity && studentIdx < allStudents.length; slot++) {
        const student = allStudents[studentIdx++];
        const seatLabel = `${room.raw_code}-B${String(slot).padStart(3, '0')}`;
        seats.push({ student, seatLabel, exam_id: student.exam_id });
      }
      overrideRooms.push(room.raw_code);
    }
  }

  // 5. Build Room Summaries for Invigilation
  const roomSummaries = roomAllocations.map(alloc => ({
    room_id: alloc.room.id,
    room_code: alloc.room.raw_code,
    block_name: alloc.room.block_name,
    assigned_count: alloc.seats.length,
    is_density_room: overrideRooms.includes(alloc.room.raw_code),
    invigilators_needed: alloc.seats.length > 35 ? 2 : 1,
  }));

  const totalPrimaryNeeded = roomSummaries.reduce((sum, r) => sum + r.invigilators_needed, 0);
  const relieversNeeded = Math.ceil(totalPrimaryNeeded / 6);

  // 6. Faculty Assignment (using the logic from runFacultyAssignment but unified for the slot)
  // We'll call runFacultyAssignment but it needs to return data for ALL exams in the slot.
  // Actually, I'll adapt runFacultyAssignment to handle multiple examIds.
  
  // Clean up existing data for these exams
  const examIds = slotExams.map(e => e.id);
  if (!dryRun) {
    await db.SeatingPlan.destroy({ where: { exam_id: examIds } });
    await db.DutyAllocation.destroy({ where: { exam_id: examIds } });
  }

  // Pick one exam to "anchor" the faculty assignment logic (the first one)
  // But wait, the faculty assignment needs to know which ROOM each faculty is in.
  // And a room might have students from MULTIPLE exams!
  // In that case, we assign the faculty to the FIRST exam present in that room.
  
  const { roomAssignmentLog, relieverLog, summary } = await runFacultyAssignmentForSlot(
    examIds, slotExams[0], roomSummaries, totalPrimaryNeeded, relieversNeeded, coordinatorId
  );

  // 7. Finalise Seating Rows
  for (const alloc of roomAllocations) {
    for (const seat of alloc.seats) {
      allSeatingRows.push({
        exam_id: seat.exam_id,
        classroom_id: alloc.room.id,
        student_id: seat.student.id,
        seat_number: seat.seatLabel,
      });
    }
  }

  if (!dryRun) {
    await db.SeatingPlan.bulkCreate(allSeatingRows);
    // Activity log for each exam
    for (const exam of slotExams) {
      await db.ActivityLog.create({
        user_id: coordinatorId,
        action: 'SLOT_ALLOCATION_V3',
        entity: 'exams',
        metadata: { examId: exam.id, slot: `${exam.date} ${exam.start_time}`, ...summary },
      });
    }
  }

  // Return formatted results for each exam
  return slotExams.map(exam => ({
    exam: exam.toJSON(),
    success: true,
    seating: { 
      count: allSeatingRows.filter(s => s.exam_id === exam.id).length, 
      densityOverride, 
      overrideRooms 
    },
    roomAssignmentLog: roomAssignmentLog.map(r => ({
      ...r,
      // Filter students in this room that belong to THIS exam
      student_count_for_exam: allSeatingRows.filter(s => s.exam_id === exam.id && s.classroom_id === r.room_id).length,
    })),
    relieverLog, // relievers are shared across the slot
    summary,
  }));
};

/**
 * Modified version of runFacultyAssignment to handle a slot-based run.
 */
const runFacultyAssignmentForSlot = async (
  examIds, anchorExam, roomNeeds, totalPrimaryNeeded, relieversNeeded, coordinatorId
) => {
  // Similar to runFacultyAssignment but uses anchorExam for date/time window
  // and assigns to the FIRST examId for simplicity (since relievers are slot-wide)
  
  // 1. Identify faculty busy at ANY SLOT on the same DAY
  const busyRows = await db.DutyAllocation.findAll({
    include: [{
      model: db.Exam, as: 'exam',
      where: { date: anchorExam.date }, // Constraint: 1 duty per DAY
      attributes: [],
    }],
    attributes: ['faculty_id'], raw: true,
  });
  const busyAtDay = new Set(busyRows.map(r => r.faculty_id));

  // 2. Identify subjects in this slot to check for teacher conflicts
  const slotSubjectIds = slotExams.map(e => e.subject_id);

  const allFaculty = await db.User.findAll({
    where: { role: 'faculty', is_active: true },
    attributes: ['id', 'name', 'email', 'designation', 'duty_count', 'standard_duty_count', 'buffer_duties', 'buffer_credits'],
    include: [{
      model: db.Subject,
      attributes: ['id'],
      through: { attributes: [] }
    }]
  });

  const eligible = allFaculty.filter(f => {
    // Check if already busy today
    if (busyAtDay.has(f.id)) return false;

    // Check for subject conflict: if faculty teaches ANY subject in this slot
    const taughtSubjectIds = f.Subjects?.map(s => s.id) || [];
    const hasConflict = taughtSubjectIds.some(sid => slotSubjectIds.includes(sid));
    if (hasConflict) return false;

    return true;
  });

  const approvedRows = await db.Preference.findAll({
    where: { exam_id: examIds, status: 'Approved' },
    attributes: ['faculty_id'],
  });
  const approvedPrefSet = new Set(approvedRows.map(r => r.faculty_id));

  const buildPool = (weightMap) => [...eligible].sort((a, b) => {
    const prefA = approvedPrefSet.has(a.id) ? 0 : 1;
    const prefB = approvedPrefSet.has(b.id) ? 0 : 1;
    if (prefA !== prefB) return prefA - prefB;
    const wA = weightMap[a.designation] ?? 99;
    const wB = weightMap[b.designation] ?? 99;
    if (wA !== wB) return wA - wB;
    return (a.standard_duty_count || 0) - (b.standard_duty_count || 0);
  });

  const poolPrimary = buildPool(PRIMARY_SORT_WEIGHT);
  const poolReliever = buildPool(RELIEVER_SORT_WEIGHT);

  const dutyRows = [];
  const pickedIds = new Set();

  let primaryAssigned = 0;
  let relieversAssigned = 0;
  let bufferUsed = 0;

  const pickPass1 = (pool, roleType, classroomId = null) => {
    for (const f of pool) {
      if (pickedIds.has(f.id)) continue;
      const baseQuota = QUOTA[f.designation] ?? 6;
      const effectiveQuota = Math.max(0, baseQuota - (f.buffer_credits || 0));
      if (approvedPrefSet.has(f.id) || (f.standard_duty_count || 0) < effectiveQuota) {
        pickedIds.add(f.id);

        if (roleType === 'Reliever') {
          // Relievers are shared across all exams in the slot
          examIds.forEach(eid => {
            dutyRows.push({
              id: uuidv4(),
              exam_id: eid,
              faculty_id: f.id,
              classroom_id: null,
              role: 'invigilator',
              role_type: 'Reliever',
              is_buffer_assignment: false,
              status: 'assigned',
            });
          });
        } else {
          // Primary Invigilators are assigned to a specific room (linked to the first exam in slot for simplicity)
          dutyRows.push({
            id: uuidv4(),
            exam_id: anchorExam.id, 
            faculty_id: f.id,
            classroom_id: classroomId,
            role: 'invigilator',
            role_type: roleType,
            is_buffer_assignment: false,
            status: 'assigned',
          });
        }

        if (!approvedPrefSet.has(f.id)) f.standard_duty_count++;
        f.duty_count++;
        return f;
      }
    }
    return null;
  };

  const pickPass2 = (pool, roleType, classroomId = null) => {
    const candidates = pool.filter(f => !pickedIds.has(f.id) && (f.buffer_duties || 0) > 0)
      .sort((a, b) => (b.buffer_duties || 0) - (a.buffer_duties || 0));
    if (candidates.length === 0) return null;
    const f = candidates[0];
    pickedIds.add(f.id);

    if (roleType === 'Reliever') {
      examIds.forEach(eid => {
        dutyRows.push({
          id: uuidv4(),
          exam_id: eid,
          faculty_id: f.id,
          classroom_id: null,
          role: 'invigilator',
          role_type: 'Reliever',
          is_buffer_assignment: true,
          status: 'assigned',
        });
      });
    } else {
      dutyRows.push({
        id: uuidv4(),
        exam_id: anchorExam.id,
        faculty_id: f.id,
        classroom_id: classroomId,
        role: 'invigilator',
        role_type: roleType,
        is_buffer_assignment: true,
        status: 'assigned',
      });
    }

    f.buffer_duties--;
    f.duty_count++;
    return f;
  };

  const roomAssignmentLog = [];
  for (const room of roomNeeds) {
    const entry = { ...room, assigned: [] };
    for (let s = 0; s < room.invigilators_needed; s++) {
      const p = pickPass1(poolPrimary, 'Primary Invigilator', room.room_id);
      if (p) {
        primaryAssigned++;
        entry.assigned.push({ faculty_id: p.id, name: p.name, designation: p.designation, role_type: 'Primary Invigilator', from_buffer: false });
      }
    }
    roomAssignmentLog.push(entry);
  }

  const relieverLog = [];
  for (let i = 0; i < relieversNeeded; i++) {
    const p = pickPass1(poolReliever, 'Reliever', null);
    if (p) {
      relieversAssigned++;
      relieverLog.push({ faculty_id: p.id, name: p.name, designation: p.designation, role_type: 'Reliever', from_buffer: false });
    }
  }

  // Pass 2 Fill
  const primaryShortfall = totalPrimaryNeeded - primaryAssigned;
  const relieversShortfall = relieversNeeded - relieversAssigned;

  if (primaryShortfall > 0 || relieversShortfall > 0) {
    let bIdx = 0;
    for (let i = 0; i < primaryShortfall; i++) {
      while (bIdx < roomNeeds.length && roomAssignmentLog[bIdx].assigned.length >= roomNeeds[bIdx].invigilators_needed) bIdx++;
      const p = pickPass2(poolPrimary, 'Primary Invigilator', roomNeeds[bIdx]?.room_id);
      if (p) {
        primaryAssigned++; bufferUsed++;
        roomAssignmentLog[bIdx]?.assigned.push({ faculty_id: p.id, name: p.name, designation: p.designation, role_type: 'Primary Invigilator', from_buffer: true });
      }
    }
    for (let i = 0; i < relieversShortfall; i++) {
      const p = pickPass2(poolReliever, 'Reliever', null);
      if (p) {
        relieversAssigned++; bufferUsed++;
        relieverLog.push({ faculty_id: p.id, name: p.name, designation: p.designation, role_type: 'Reliever', from_buffer: true });
      }
    }
  }

  if (dutyRows.length > 0) {
    await db.DutyAllocation.bulkCreate(dutyRows);
    for (const duty of dutyRows) {
      const f = allFaculty.find(x => x.id === duty.faculty_id);
      if (f) {
        await db.User.update(
          { standard_duty_count: f.standard_duty_count, buffer_duties: f.buffer_duties, duty_count: f.duty_count },
          { where: { id: f.id } }
        );
      }
    }
  }

  return { roomAssignmentLog, relieverLog, summary: { totalPrimaryNeeded, primaryAssigned, relieversNeeded, relieversAssigned, bufferUsed, totalDuties: dutyRows.length } };
};

// ─────────────────────────────────────────────────────────────────────────────
// BULK RUNNER — all unpublished scheduled exams
// ─────────────────────────────────────────────────────────────────────────────

const runBulkSequenceAllocation = async (coordinatorId, dryRun = false) => {
  const exams = await db.Exam.findAll({
    where: { status: 'scheduled', allocation_published: false },
    include: [{ model: db.Subject, as: 'subject' }],
  });

  // Group exams by slot (Date + Time)
  const slots = {};
  for (const exam of exams) {
    const key = `${exam.date}_${exam.start_time}`;
    if (!slots[key]) slots[key] = [];
    slots[key].push(exam);
  }

  let allResults = [];
  for (const key in slots) {
    try {
      const slotResults = await runSlotAllocation(slots[key], coordinatorId, dryRun);
      allResults = allResults.concat(slotResults);
    } catch (err) {
      logger.error(`[SlotAlloc] Slot ${key} failed: ${err.message}`);
      allResults.push(...slots[key].map(e => ({ examId: e.id, success: false, error: err.message })));
    }
  }
  return allResults;
};

// ─────────────────────────────────────────────────────────────────────────────
// SINGLE RUNNER — wrapper for runSlotAllocation
// ─────────────────────────────────────────────────────────────────────────────
const runSequenceAllocation = async (examId, coordinatorId, dryRun = false) => {
  const exam = await db.Exam.findByPk(examId, { include: [{ model: db.Subject, as: 'subject' }] });
  if (!exam) throw new Error('Exam not found');
  const results = await runSlotAllocation([exam], coordinatorId, dryRun);
  return results[0];
};

module.exports = { runSequenceAllocation, runBulkSequenceAllocation };
