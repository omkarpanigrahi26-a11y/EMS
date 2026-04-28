/**
 * ═══════════════════════════════════════════════════════════════
 * MULTI-PASS AUTO-ALLOTMENT ENGINE
 * Smart Exam Management System
 *
 * Algorithm Overview:
 *  Step A → Calculate primary & reliever needs from active rooms
 *  Step B → Build sorted faculty pools (different order per role type)
 *  Step C → Pass 1 (Standard Quota) – assign under designation limits
 *  Step D → Pass 2 (Buffer) – emergency reserve when quota is exhausted
 * ═══════════════════════════════════════════════════════════════
 */

const db = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

// ── Designation-based standard duty maximums per cycle ──────────
const QUOTA = {
  assistant: 6,
  associate: 4,
  professor: 2,
};

// ── Pool 1 sort: Assistants first → lowest standard_duty_count ──
//    Priority: workhorses fill primary slots, seniors are sparingly used.
const PRIMARY_DESIG_ORDER = { assistant: 1, associate: 2, professor: 3 };

// ── Pool 2 sort: Associates first → then Assistants → Professors ─
//    Rationale: Relievers benefit from seniority / experience.
const RELIEVER_DESIG_ORDER = { associate: 1, assistant: 2, professor: 3 };

/**
 * Core engine: run multi-pass allocation for a single exam.
 * @param {string} examId  - UUID of the exam to allocate
 * @param {string} userId  - UUID of the coordinator triggering the run
 * @param {boolean} dryRun - If true, compute but do not write to DB
 */
const runMultiPassAllocation = async (examId, userId, dryRun = false) => {
  // ──────────────────────────────────────────────────────────────
  // PREFLIGHT: Load exam and its already-used classrooms/students
  // ──────────────────────────────────────────────────────────────
  const exam = await db.Exam.findByPk(examId, {
    include: [{ model: db.Subject, as: 'subject' }]
  });
  if (!exam) throw new Error(`Exam ${examId} not found`);

  const slotKey = `${exam.date}|${exam.start_time}`;

  // ── STEP A: Calculate Needs ───────────────────────────────────
  //
  // Active rooms = classrooms that have at least one student in the
  // SeatingPlan for this exam (written by the seating pass).
  // Each room requires exactly 1 Primary Invigilator.
  // Relievers = floor(roomCount / 6), minimum 0.
  //
  // Count students per room for this exam, then apply the 1-or-2 rule.
  // Rule: >35 students in a room → 2 invigilators; ≤35 → 1. Never more than 2.
  const studentCounts = await db.SeatingPlan.findAll({
    where: { exam_id: examId },
    attributes: [
      'classroom_id',
      [db.sequelize.fn('COUNT', db.sequelize.col('student_id')), 'student_count']
    ],
    group: ['classroom_id'],
    raw: true
  });

  const activeRoomCount = studentCounts.length;

  // Sum invigilators needed across all rooms (1 or 2 each)
  const primaryNeeded = studentCounts.reduce((sum, row) => {
    return sum + (parseInt(row.student_count) > 35 ? 2 : 1);
  }, 0);

  const relieversNeeded = Math.floor(primaryNeeded / 6); // 1 per 6 faculty

  logger.info(`[MultiPass] Exam ${examId} → Rooms: ${activeRoomCount}, Primaries: ${primaryNeeded}, Relievers: ${relieversNeeded}`);

  // Already-assigned faculty for THIS exam (avoid duplicates)
  const existingAllocations = await db.DutyAllocation.findAll({
    where: { exam_id: examId },
    attributes: ['faculty_id']
  });
  const alreadyAssignedIds = new Set(existingAllocations.map(a => a.faculty_id));

  // Faculty busy at the same date/time (busy across ALL exams in that slot)
  const busyAtSlot = await db.DutyAllocation.findAll({
    include: [{
      model: db.Exam, as: 'exam',
      where: { date: exam.date, start_time: exam.start_time }
    }],
    attributes: ['faculty_id'],
    raw: true
  });
  const busyFacultyIds = new Set(busyAtSlot.map(b => b.faculty_id));

  // ── STEP B: Build Faculty Pools ───────────────────────────────
  //
  // Load ALL active faculty with their current counters.
  // Filter out anyone already assigned or busy in this time slot.
  //
  const allFaculty = await db.User.findAll({
    where: { role: 'faculty', is_active: true },
    attributes: ['id', 'name', 'designation', 'duty_count', 'standard_duty_count', 'buffer_duties', 'buffer_credits']
  });

  const eligibleFaculty = allFaculty.filter(f =>
    !alreadyAssignedIds.has(f.id) &&
    !busyFacultyIds.has(f.id)
  );

  /**
   * Pool 1 – Primary Invigilator priority
   * Sort: Assistant → Associate → Professor, then by lowest standard_duty_count
   */
  const poolPrimary = [...eligibleFaculty].sort((a, b) => {
    const dA = PRIMARY_DESIG_ORDER[a.designation] ?? 99;
    const dB = PRIMARY_DESIG_ORDER[b.designation] ?? 99;
    if (dA !== dB) return dA - dB;
    return (a.standard_duty_count || 0) - (b.standard_duty_count || 0);
  });

  /**
   * Pool 2 – Reliever priority
   * Sort: Associate → Assistant → Professor, then by lowest standard_duty_count
   */
  const poolReliever = [...eligibleFaculty].sort((a, b) => {
    const dA = RELIEVER_DESIG_ORDER[a.designation] ?? 99;
    const dB = RELIEVER_DESIG_ORDER[b.designation] ?? 99;
    if (dA !== dB) return dA - dB;
    return (a.standard_duty_count || 0) - (b.standard_duty_count || 0);
  });

  // ── Tracking structures ───────────────────────────────────────
  const assignedDuties = [];   // Final list of DB rows to insert
  let primaryAssigned  = 0;
  let relieversAssigned = 0;
  let bufferUsed        = 0;

  // Tracks which faculty IDs we've picked in this run to avoid
  // double-assigning the same person to multiple roles.
  const pickedInThisRun = new Set(alreadyAssignedIds);

  // ── Utility: pick one faculty from a pool under standard quota ─
  const pickUnderQuota = (pool, roleType) => {
    for (let i = 0; i < pool.length; i++) {
      const f = pool[i];
      if (pickedInThisRun.has(f.id)) continue;
      const baseQuota = QUOTA[f.designation] ?? 6;
      // Reduce quota by credits earned in the previous cycle
      const effectiveQuota = Math.max(0, baseQuota - (f.buffer_credits || 0));
      
      if ((f.standard_duty_count || 0) < effectiveQuota) {
        pickedInThisRun.add(f.id);
        assignedDuties.push({
          id:                  uuidv4(),
          exam_id:             examId,
          faculty_id:          f.id,
          role:                'invigilator',
          role_type:           roleType,
          is_buffer_assignment: false,
          is_manual:           false,
          status:              'assigned'
        });
        // Mutate in-memory counter so subsequent picks see updated state
        f.standard_duty_count = (f.standard_duty_count || 0) + 1;
        f.duty_count = (f.duty_count || 0) + 1;
        return f;
      }
    }
    return null; // No one under quota available
  };

  // ── Utility: pick one faculty from a pool via buffer (Pass 2) ─
  const pickViaBuffer = (pool, roleType) => {
    // Sort remaining eligible by highest buffer_duties remaining (most slack first)
    const remaining = pool.filter(f =>
      !pickedInThisRun.has(f.id) &&
      (f.buffer_duties || 0) > 0
    ).sort((a, b) => (b.buffer_duties || 0) - (a.buffer_duties || 0));

    if (remaining.length === 0) return null;

    const f = remaining[0];
    pickedInThisRun.add(f.id);
    assignedDuties.push({
      id:                  uuidv4(),
      exam_id:             examId,
      faculty_id:          f.id,
      role:                'invigilator',
      role_type:           roleType,
      is_buffer_assignment: true,    // ← CRITICAL FLAG for Pass 2
      is_manual:           false,
      status:              'assigned'
    });
    // In Pass 2: decrement buffer, do NOT increment standard_duty_count, but increment credits
    f.buffer_duties = (f.buffer_duties || 0) - 1;
    f.buffer_credits = (f.buffer_credits || 0) + 1;
    f.duty_count    = (f.duty_count || 0) + 1;
    return f;
  };

  // ══════════════════════════════════════════════════════════════
  // STEP C: PASS 1 — Standard Quota Assignment
  // ══════════════════════════════════════════════════════════════
  logger.info(`[MultiPass][Pass1] Assigning ${primaryNeeded} primaries + ${relieversNeeded} relievers`);

  // — C1: Primary Invigilators (1 per room) ─────────────────────
  for (let i = 0; i < primaryNeeded; i++) {
    const picked = pickUnderQuota(poolPrimary, 'Primary Invigilator');
    if (picked) primaryAssigned++;
    // If null → slot is still empty, Pass 2 will fill it
  }

  // — C2: Relievers (1 per 6 rooms) ─────────────────────────────
  for (let i = 0; i < relieversNeeded; i++) {
    const picked = pickUnderQuota(poolReliever, 'Reliever');
    if (picked) relieversAssigned++;
  }

  // ══════════════════════════════════════════════════════════════
  // STEP D: PASS 2 — Emergency Buffer System
  // Fires only if unfilled slots remain after Pass 1 quotas exhausted
  // ══════════════════════════════════════════════════════════════
  const primaryShortfall  = primaryNeeded - primaryAssigned;
  const relieversShortfall = relieversNeeded - relieversAssigned;
  const totalShortfall     = primaryShortfall + relieversShortfall;

  if (totalShortfall > 0) {
    logger.warn(`[MultiPass][Pass2] ${totalShortfall} slots unfilled → activating buffer pool`);

    // Fill remaining Primary slots from buffer
    for (let i = 0; i < primaryShortfall; i++) {
      const picked = pickViaBuffer(poolPrimary, 'Primary Invigilator');
      if (picked) { primaryAssigned++; bufferUsed++; }
    }

    // Fill remaining Reliever slots from buffer
    for (let i = 0; i < relieversShortfall; i++) {
      const picked = pickViaBuffer(poolReliever, 'Reliever');
      if (picked) { relieversAssigned++; bufferUsed++; }
    }
  }

  // ── PERSIST ───────────────────────────────────────────────────
  if (!dryRun && assignedDuties.length > 0) {
    // Save all duty allocations
    await db.DutyAllocation.bulkCreate(assignedDuties, {
      updateOnDuplicate: ['role_type', 'is_buffer_assignment', 'status']
    });

    // Persist updated counters on each assigned faculty member
    for (const duty of assignedDuties) {
      const faculty = allFaculty.find(f => f.id === duty.faculty_id);
      if (!faculty) continue;

      if (duty.is_buffer_assignment) {
        // Pass 2: burn buffer, no standard count change
        await db.User.update(
          { 
            buffer_duties: faculty.buffer_duties, 
            buffer_credits: faculty.buffer_credits,
            duty_count: faculty.duty_count 
          },
          { where: { id: faculty.id } }
        );
      } else {
        // Pass 1: increment standard_duty_count
        await db.User.update(
          { standard_duty_count: faculty.standard_duty_count, duty_count: faculty.duty_count },
          { where: { id: faculty.id } }
        );
      }
    }

    await db.ActivityLog.create({
      user_id:  userId,
      action:   'MULTI_PASS_ALLOCATION',
      entity:   'duty_allocations',
      metadata: {
        examId, activeRoomCount, primaryNeeded, relieversNeeded,
        primaryAssigned, relieversAssigned, bufferUsed
      }
    });
  }

  // Enrich returned duties with in-memory faculty info for the UI
  const enrichedDuties = assignedDuties.map(d => {
    const f = allFaculty.find(f => f.id === d.faculty_id);
    return { ...d, faculty: { name: f?.name, designation: f?.designation } };
  });

  return {
    examId,
    summary: {
      activeRoomCount,
      primaryNeeded, primaryAssigned,
      relieversNeeded, relieversAssigned,
      bufferUsed,
      totalAssigned: assignedDuties.length
    },
    duties: enrichedDuties
  };
};

/**
 * Bulk wrapper: runs multi-pass for every unpublished scheduled exam.
 */
const runBulkMultiPassAllocation = async (userId, dryRun = false) => {
  const exams = await db.Exam.findAll({
    where: { status: 'scheduled', allocation_published: false }
  });

  const results = [];
  for (const exam of exams) {
    try {
      const result = await runMultiPassAllocation(exam.id, userId, dryRun);
      results.push({ examId: exam.id, success: true, ...result });
    } catch (err) {
      logger.error(`[MultiPass] Failed for exam ${exam.id}: ${err.message}`);
      results.push({ examId: exam.id, success: false, error: err.message });
    }
  }
  return results;
};

module.exports = { runMultiPassAllocation, runBulkMultiPassAllocation };
