const db = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');
const emailService = require('../services/emailService');

/**
 * MODULE 1: Analytical Command Center
 * Returns high-level stats for the HOD/Dean.
 */
const getStats = async (req, res, next) => {
  try {
    // 1. Exam Progress
    const totalExams = await db.Exam.count();
    const completedExams = await db.Exam.count({ where: { status: 'completed' } });
    const pendingExams = totalExams - completedExams;

    // 2. Faculty Utilization
    // Let's define a quota of 3 duties for the "Utilization" gauge
    const DUTY_QUOTA = 3;
    const allFaculty = await db.User.findAll({ 
      where: { role: 'faculty', is_active: true },
      include: [{ model: db.DutyAllocation, as: 'duties' }]
    });

    const activeFacultyCount = allFaculty.length;
    const utilizedFaculty = allFaculty.filter(f => f.duties && f.duties.length >= DUTY_QUOTA).length;
    const utilizationRate = activeFacultyCount > 0 ? (utilizedFaculty / activeFacultyCount) * 100 : 0;

    // 3. Exception Oversight
    const totalExceptions = await db.AbsentRecord.count({ where: { is_valid: true } });
    const pendingReview = await db.Exam.count({ where: { approval_status: 'Pending' } });

    res.json({
      success: true,
      stats: {
        totalExams,
        completedExams,
        pendingExams,
        activeFacultyCount,
        utilizedFaculty,
        utilizationRate: Math.round(utilizationRate),
        totalExceptions,
        pendingReview
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * MODULE 2: Review & Approval Workflow
 * Fetches exams and their drafted allocations for review.
 */
const getReviewData = async (req, res, next) => {
  try {
    const exams = await db.Exam.findAll({
      where: { 
        status: 'scheduled',
        [Op.or]: [{ approval_status: 'Pending' }, { approval_status: 'Needs Revision' }]
      },
      include: [
        { model: db.Subject, as: 'subject' },
        { 
          model: db.DutyAllocation, as: 'allocations',
          include: [
            { model: db.User, as: 'faculty', attributes: ['name', 'email', 'designation'] },
            { model: db.Classroom, as: 'classroom', attributes: ['raw_code'] }
          ]
        }
      ],
      order: [['date', 'ASC']]
    });

    res.json({ success: true, exams });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle Approval or Revision Requests
 */
const updateApprovalStatus = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const { examId, status, notes } = req.body;

    if (!['Approved', 'Needs Revision'].includes(status)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const exam = await db.Exam.findByPk(examId, {
      include: [
        { model: db.Subject, as: 'subject' },
        { 
          model: db.DutyAllocation, as: 'allocations',
          include: [{ model: db.User, as: 'faculty' }]
        }
      ],
      transaction: t
    });

    if (!exam) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }

    exam.approval_status = status;
    exam.exam_notes = notes || null;

    if (status === 'Approved') {
      exam.allocation_published = true;
    }

    await exam.save({ transaction: t });

    await db.ActivityLog.create({
      user_id: req.user.id,
      action: status === 'Approved' ? 'HOD_APPROVE' : 'HOD_REVISION',
      entity: 'exams',
      entity_id: examId,
      metadata: { status, notes }
    }, { transaction: t });

    await t.commit(); 

    // LINK 1: TRIGGER NODEMAILER FOR FACULTY
    if (status === 'Approved' && exam.allocations) {
      exam.allocations.forEach(alloc => {
        if (alloc.faculty && alloc.faculty.email) {
          emailService.sendDutyAssignedEmail(alloc.faculty, exam).catch(e => {
            logger.error(`Failed to send approval email to ${alloc.faculty.email}`, e);
          });
        }
      });
    }

    // LINK 2: NOTIFY COORDINATORS
    try {
      const coordinators = await db.User.findAll({ where: { role: 'coordinator', is_active: true } });
      const coordSubject = `[HOD ${status}] Schedule Update: ${exam.subject?.name}`;
      const coordHtml = `
        <div style="font-family:sans-serif; border:1px solid #eee; padding:20px;">
          <h2>HOD Action Taken</h2>
          <p><strong>Exam:</strong> ${exam.subject?.name} (${exam.date})</p>
          <p><strong>Status:</strong> ${status}</p>
          <p><strong>Remarks:</strong> ${notes || 'No remarks provided'}</p>
        </div>
      `;
      for (const c of coordinators) {
        emailService.sendCustomEmail(c.email, coordSubject, coordHtml).catch(() => {});
      }
    } catch (err) { logger.error('Coordinator notification failed', err); }

    res.json({ success: true, message: `Exam schedule ${status.toLowerCase()} successfully.` });
  } catch (err) {
    if (t) await t.rollback();
    next(err);
  }
};

/**
 * MODULE 3: Exception Oversight
 * View valid absences flagged by Coordinator.
 */
const getExceptionOversight = async (req, res, next) => {
  try {
    const exceptions = await db.AbsentRecord.findAll({
      where: { is_valid: true },
      include: [
        { model: db.Student, as: 'student', attributes: ['name', 'roll_number'] },
        { 
          model: db.Exam, as: 'exam',
          include: [{ model: db.Subject, as: 'subject' }]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ success: true, exceptions });
  } catch (err) {
    next(err);
  }
};

/**
 * MODULE 4: Reporting & Summarization Engine
 * High-level data aggregation for Dean Dashboard.
 */
const getDeanSummary = async (req, res, next) => {
  try {
    // 1. Total exams conducted vs pending
    const totalExams = await db.Exam.count();
    const completedExams = await db.Exam.count({ where: { status: 'completed' } });
    const pendingExams = totalExams - completedExams;

    // 2. Faculty workload distribution
    const allFaculty = await db.User.findAll({
      where: { role: 'faculty', is_active: true },
      include: [{ model: db.DutyAllocation, as: 'duties' }]
    });

    let overworked = 0;
    let underutilized = 0;
    let optimal = 0;
    const DUTY_QUOTA = 3; // Ideally fetched from SystemConfig

    allFaculty.forEach(f => {
      const count = f.duties ? f.duties.length : 0;
      if (count > DUTY_QUOTA) overworked++;
      else if (count < DUTY_QUOTA - 1) underutilized++;
      else optimal++;
    });

    const workloadDistribution = [
      { name: 'Overworked', value: overworked },
      { name: 'Optimal', value: optimal },
      { name: 'Underutilized', value: underutilized }
    ];

    // 3. Room occupancy efficiency
    const exams = await db.Exam.findAll({
      include: [
        { model: db.SeatingPlan, as: 'seatingPlans', include: [{ model: db.Classroom, as: 'classroom' }] }
      ]
    });

    let totalCapacity = 0;
    let usedCapacity = 0;

    exams.forEach(exam => {
      if (exam.seatingPlans) {
        exam.seatingPlans.forEach(plan => {
          totalCapacity += plan.classroom ? plan.classroom.capacity : 0;
          usedCapacity += plan.allocated_count || 0;
        });
      }
    });

    const roomOccupancyEfficiency = totalCapacity > 0 ? Math.round((usedCapacity / totalCapacity) * 100) : 0;

    res.json({
      success: true,
      summary: {
        totalExams,
        completedExams,
        pendingExams,
        workloadDistribution,
        roomOccupancyEfficiency
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * MODULE 5: Special Cases Approval Workflow
 */
const batchReviewExceptions = async (req, res, next) => {
  const { recordIds, action, rejectionReason } = req.body;

  if (!['Approved', 'Rejected'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Invalid action' });
  }

  if (action === 'Rejected' && !rejectionReason) {
    return res.status(400).json({ success: false, message: 'Rejection reason is required' });
  }

  const t = await db.sequelize.transaction();
  try {
    // 1. Update AbsentRecords
    await db.AbsentRecord.update(
      { 
        approval_status: action,
        rejection_reason: action === 'Rejected' ? rejectionReason : null
      },
      { where: { id: { [Op.in]: recordIds } }, transaction: t }
    );

    // LINK 2: MICRO-ALLOCATION FOR APPROVED MAKEUPS
    if (action === 'Approved') {
      const records = await db.AbsentRecord.findAll({
        where: { id: { [Op.in]: recordIds } },
        include: [{ model: db.Exam, as: 'exam' }],
        transaction: t
      });

      for (const record of records) {
        if (!record.exam) continue;

        // Clone Exam
        const newExam = await db.Exam.create({
          subject_id: record.exam.subject_id,
          date: record.exam.date, // Needs to be scheduled properly later
          start_time: record.exam.start_time,
          end_time: record.exam.end_time,
          department: record.exam.department,
          year: record.exam.year,
          semester: record.exam.semester,
          student_count: 1, // specific to this student
          status: 'scheduled',
          approval_status: 'Approved',
          allocation_published: false,
          exam_notes: '(Makeup Exam)'
        }, { transaction: t });

        // Find available classroom
        const room = await db.Classroom.findOne({
          where: { is_active: true },
          order: [['capacity', 'ASC']], // Get smallest room
          transaction: t
        });

        // Find available faculty
        const faculty = await db.User.findOne({
          where: { role: 'faculty', is_active: true, duty_count: { [Op.lt]: 3 } }, // Less than quota
          order: [['duty_count', 'ASC']],
          transaction: t
        });

        if (room && faculty) {
          await db.DutyAllocation.create({
            exam_id: newExam.id,
            classroom_id: room.id,
            faculty_id: faculty.id,
            role: 'invigilator',
            status: 'assigned'
          }, { transaction: t });

          await faculty.increment('duty_count', { by: 1, transaction: t });
        }
      }
    }

    await db.ActivityLog.create({
      user_id: req.user.id,
      action: `DEAN_${action.toUpperCase()}_EXCEPTIONS`,
      entity: 'absent_records',
      metadata: { recordIds, rejectionReason }
    }, { transaction: t });

    await t.commit();
    res.json({ success: true, message: `Special cases ${action.toLowerCase()} successfully.` });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

/**
 * MODULE 6: The Override System (Force Assigned)
 */
const forceOverride = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const { examId, roomId, newFacultyId } = req.body;

    if (!examId || !roomId || !newFacultyId) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const existingAllocation = await db.DutyAllocation.findOne({
      where: { exam_id: examId, classroom_id: roomId },
      transaction: t
    });

    let oldFacultyId = null;

    // Step A: Decrement old faculty
    if (existingAllocation) {
      oldFacultyId = existingAllocation.faculty_id;
      if (oldFacultyId) {
        const oldFac = await db.User.findByPk(oldFacultyId, { transaction: t });
        if (oldFac) await oldFac.decrement('duty_count', { by: 1, transaction: t });
      }
      
      // We don't delete, we update as requested "Step A: Remove currently assigned, Step B: Insert chosen".
      // Updating achieves this efficiently while keeping the primary key.
      existingAllocation.faculty_id = newFacultyId;
      await existingAllocation.save({ transaction: t });
    } else {
      await db.DutyAllocation.create({
        exam_id: examId,
        classroom_id: roomId,
        faculty_id: newFacultyId
      }, { transaction: t });
    }

    // Step B: Increment new faculty
    const newFac = await db.User.findByPk(newFacultyId, { transaction: t });
    if (newFac) await newFac.increment('duty_count', { by: 1, transaction: t });

    // Step C: Log the action
    await db.ActivityLog.create({
      user_id: req.user.id,
      action: 'DEAN_FORCE_OVERRIDE',
      entity: 'duty_allocations',
      entity_id: existingAllocation ? existingAllocation.id : null,
      metadata: { examId, roomId, oldFacultyId, newFacultyId }
    }, { transaction: t });

    await t.commit();
    res.json({ success: true, message: 'Force override executed successfully.' });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

/**
 * Helper: Get all faculty for the override dropdown
 */
const getFacultyList = async (req, res, next) => {
  try {
    const faculty = await db.User.findAll({
      where: { role: 'faculty', is_active: true },
      attributes: ['id', 'name', 'email', 'department', 'designation']
    });
    res.json({ success: true, faculty });
  } catch (err) {
    next(err);
  }
};

/**
 * Helper: Get master roster (all scheduled exams, regardless of approval status)
 */
const getMasterRoster = async (req, res, next) => {
  try {
    const exams = await db.Exam.findAll({
      where: { status: 'scheduled' },
      include: [
        { model: db.Subject, as: 'subject' },
        { 
          model: db.DutyAllocation, as: 'allocations',
          include: [
            { model: db.User, as: 'faculty', attributes: ['id', 'name', 'email', 'designation'] },
            { model: db.Classroom, as: 'classroom', attributes: ['id', 'raw_code', 'capacity'] }
          ]
        }
      ],
      order: [['date', 'ASC']]
    });
    res.json({ success: true, exams });
  } catch (err) {
    next(err);
  }
};

/**
 * MODULE 7: Overall System Review (Health Checks & Conflict Detection)
 */
const getSystemReview = async (req, res, next) => {
  try {
    // 1. Faculty Utilization
    const totalFacultyAllocated = await db.User.count({
      where: { role: 'faculty', duty_count: { [Op.gt]: 0 } }
    });
    
    const topLoaded = await db.User.findAll({
      where: { role: 'faculty' },
      order: [['duty_count', 'DESC']],
      limit: 3,
      attributes: ['name', 'duty_count']
    });

    const leastLoaded = await db.User.findAll({
      where: { role: 'faculty' },
      order: [['duty_count', 'ASC']],
      limit: 3,
      attributes: ['name', 'duty_count']
    });

    // 2. Room Efficiency & Over-Capacity Conflicts
    const exams = await db.Exam.findAll({
      where: { status: 'scheduled' },
      include: [
        { model: db.SeatingPlan, as: 'seatingPlans', include: [{ model: db.Classroom, as: 'classroom' }] }
      ]
    });

    let totalCapacity = 0;
    let usedCapacity = 0;
    let overbookedRooms = [];
    let conflicts = [];

    exams.forEach(exam => {
      if (exam.seatingPlans) {
        exam.seatingPlans.forEach(plan => {
          if (plan.classroom) {
            totalCapacity += plan.classroom.capacity;
            usedCapacity += plan.allocated_count || 0;
            const percentage = (plan.allocated_count / plan.classroom.capacity) * 100;
            
            if (percentage > 90) {
              overbookedRooms.push(`${plan.classroom.raw_code} (${Math.round(percentage)}%)`);
            }
            
            // Severe Conflict: Room over 100% capacity
            if (plan.allocated_count > plan.classroom.capacity) {
              conflicts.push(`Room ${plan.classroom.raw_code} is over capacity (${plan.allocated_count}/${plan.classroom.capacity}) for ${exam.subject?.name || 'Exam'}.`);
            }
          }
        });
      }
    });

    const roomEfficiency = totalCapacity > 0 ? Math.round((usedCapacity / totalCapacity) * 100) : 0;

    // 3. Preference Match Rate
    const allocations = await db.DutyAllocation.findAll({
      include: [
        { model: db.User, as: 'faculty', attributes: ['id', 'name'] },
        { model: db.Exam, as: 'exam', where: { status: 'scheduled' }, attributes: ['id', 'date', 'start_time'] }
      ]
    });
    const preferences = await db.Preference.findAll();

    let mismatches = [];
    let facultySlots = {}; // For double-booking check: { facultyId: { 'date time': count } }

    allocations.forEach(alloc => {
      if (!alloc.faculty || !alloc.exam) return;

      // Double-booking check
      const slotKey = `${alloc.exam.date} ${alloc.exam.start_time}`;
      if (!facultySlots[alloc.faculty_id]) facultySlots[alloc.faculty_id] = {};
      facultySlots[alloc.faculty_id][slotKey] = (facultySlots[alloc.faculty_id][slotKey] || 0) + 1;
      
      if (facultySlots[alloc.faculty_id][slotKey] > 1) {
        conflicts.push(`Faculty ${alloc.faculty.name} is double-booked on ${alloc.exam.date} at ${alloc.exam.start_time}.`);
      }

      // Match Rate check
      const pref = preferences.find(p => p.faculty_id === alloc.faculty_id && p.exam_id === alloc.exam_id);
      if (pref && pref.priority === 3) {
        mismatches.push(alloc.faculty?.name || 'Unknown Faculty');
      }
    });

    const totalAllocations = allocations.length;
    const matchRate = totalAllocations > 0 ? Math.round(((totalAllocations - mismatches.length) / totalAllocations) * 100) : 100;

    res.json({
      success: true,
      data: {
        facultyUtilization: {
          totalAssigned: totalFacultyAllocated,
          topLoaded,
          leastLoaded
        },
        roomEfficiency: {
          percentage: roomEfficiency,
          overbookedRooms: [...new Set(overbookedRooms)]
        },
        preferenceMatch: {
          matchRate,
          mismatches: [...new Set(mismatches)]
        },
        conflicts: [...new Set(conflicts)] // Unique conflicts
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Bulk Approval of Pending Master Schedule
 */
const approveMasterSchedule = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const exams = await db.Exam.findAll({
      where: { approval_status: 'Pending', status: 'scheduled' },
      include: [
        { model: db.DutyAllocation, as: 'allocations', include: [{ model: db.User, as: 'faculty' }] },
        { model: db.Subject, as: 'subject' }
      ],
      transaction: t
    });

    if (exams.length === 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'No pending schedules to approve.' });
    }

    // Update statuses
    await db.Exam.update(
      { approval_status: 'Approved', allocation_published: true },
      { where: { approval_status: 'Pending', status: 'scheduled' }, transaction: t }
    );

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'MASTER_SCHEDULE_APPROVE', entity: 'exams',
      metadata: { count: exams.length }
    }, { transaction: t });

    await t.commit();

    // Trigger Notifications (Async)
    exams.forEach(exam => {
      if (exam.allocations) {
        exam.allocations.forEach(alloc => {
          if (alloc.faculty && alloc.faculty.email) {
            emailService.sendDutyAssignedEmail(alloc.faculty, exam).catch(err => {
              logger.error(`Notification failed for ${alloc.faculty.email}:`, err);
            });
          }
        });
      }
    });

    res.json({ success: true, message: `Successfully approved ${exams.length} exam schedules and notified faculty.` });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

/**
 * Request Revision for Master Schedule
 */
const requestRevision = async (req, res, next) => {
  try {
    const { notes } = req.body;
    
    await db.Exam.update(
      { approval_status: 'Needs Revision', exam_notes: notes },
      { where: { approval_status: 'Pending', status: 'scheduled' } }
    );

    await db.ActivityLog.create({
      user_id: req.user.id, action: 'MASTER_SCHEDULE_REVISION', entity: 'exams',
      metadata: { notes }
    });

    res.json({ success: true, message: 'Revision request sent to the Exam Coordinator.' });
  } catch (err) {
    next(err);
  }
};

/**
 * MODULE 8: Faculty Exception Oversight
 */
const getFacultyExceptions = async (req, res, next) => {
  try {
    const exceptions = await db.FacultyException.findAll({
      include: [
        { model: db.User, as: 'faculty', attributes: ['name', 'email', 'designation'] },
        { 
          model: db.Exam, as: 'exam',
          include: [{ model: db.Subject, as: 'subject' }]
        },
        { model: db.DutyAllocation, as: 'duty' }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ success: true, exceptions });
  } catch (err) {
    next(err);
  }
};

const handleFacultyExceptionAction = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const { exceptionId, action, remarks } = req.body;

    if (!['Approved', 'Rejected'].includes(action)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Invalid action' });
    }

    const exception = await db.FacultyException.findByPk(exceptionId, { transaction: t });
    if (!exception) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Exception record not found' });
    }

    exception.status = action;
    exception.hod_remarks = remarks;
    exception.reviewed_by = req.user.id;
    await exception.save({ transaction: t });

    // If approved, mark the duty as 'absent' so the coordinator knows it needs replacement
    if (action === 'Approved') {
      const duty = await db.DutyAllocation.findByPk(exception.duty_id, { transaction: t });
      if (duty) {
        duty.status = 'absent';
        await duty.save({ transaction: t });
      }
    }

    await db.ActivityLog.create({
      user_id: req.user.id,
      action: `HOD_FACULTY_EXCEPTION_${action.toUpperCase()}`,
      entity: 'faculty_exceptions',
      entity_id: exceptionId,
      metadata: { action, remarks }
    }, { transaction: t });

    await t.commit();
    res.json({ success: true, message: `Faculty exception ${action.toLowerCase()} successfully.` });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

module.exports = {
  getStats,
  getReviewData,
  updateApprovalStatus,
  getExceptionOversight,
  getDeanSummary,
  batchReviewExceptions,
  forceOverride,
  getFacultyList,
  getMasterRoster,
  getSystemReview,
  approveMasterSchedule,
  requestRevision,
  getFacultyExceptions,
  handleFacultyExceptionAction
};
