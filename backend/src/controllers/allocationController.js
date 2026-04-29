const allocationService = require('../services/allocationService');
const seqAlloc = require('../services/sequenceAllocationService');
const db = require('../models');

const runAuto = async (req, res, next) => {
  try {
    const { dryRun } = req.body;
    // seqAlloc is the unified engine that handles both Seating and Allocation
    // Use 'result' (singular) as the key to match AllotmentResultsBoard.jsx expectations
    const result = await seqAlloc.runBulkSequenceAllocation(req.user.id, dryRun);
    res.json({ success: true, result });
  } catch (error) {
    next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const allocations = await db.DutyAllocation.findAll({
      include: [
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] },
        { model: db.User, as: 'faculty' }
      ]
    });
    
    // Transform to match frontend expectations if needed
    const formatted = allocations.map(a => {
      const json = a.toJSON();
      return {
        ...json,
        exam_id: json.exam?.id,
        exam_date: json.exam?.date,
        subject_name: json.exam?.subject?.name,
        subject_code: json.exam?.subject?.code,
        faculty_name: json.faculty?.name
      };
    });

    res.json({ success: true, duties: formatted, allocations: formatted });
  } catch (error) {
    next(error);
  }
};

const getWorkload = async (req, res, next) => {
  try {
    // This could involve a complex aggregation or a view
    // For now, returning duty counts grouped by faculty
    const workload = await db.DutyAllocation.findAll({
      attributes: [
        'faculty_id',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'duty_count']
      ],
      include: [{ model: db.User, as: 'faculty', attributes: ['name', 'department'] }],
      group: ['faculty_id', 'faculty.id']
    });
    res.json({ success: true, workload });
  } catch (error) {
    next(error);
  }
};

const getByExam = async (req, res, next) => {
  try {
    const { examId } = req.params;
    const allocations = await db.DutyAllocation.findAll({
      where: { exam_id: examId },
      include: [{ model: db.User, as: 'faculty', attributes: ['name', 'email', 'designation'] }]
    });
    const formatted = allocations.map(a => {
      const json = a.toJSON();
      return {
        ...json,
        faculty_name: json.faculty?.name,
        faculty_email: json.faculty?.email
      };
    });
    res.json({ success: true, allocations: formatted });
  } catch (error) {
    next(error);
  }
};

const getByFaculty = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const allocations = await db.DutyAllocation.findAll({
      where: { faculty_id: facultyId },
      include: [
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] },
        { model: db.Classroom, as: 'classroom' }
      ]
    });
    const formatted = allocations.map(a => {
      const json = a.toJSON();
      return {
        ...json,
        exam_date: json.exam?.date,
        subject_name: json.exam?.subject?.name,
        classroom_name: json.classroom?.room_number
      };
    });
    res.json({ success: true, allocations: formatted });
  } catch (error) {
    next(error);
  }
};

const getMyAllocations = async (req, res, next) => {
  try {
    const facultyId = req.user.id;

    const allocations = await db.DutyAllocation.findAll({
      where: { faculty_id: facultyId },
      include: [
        {
          model: db.Exam, as: 'exam',
          include: [{ model: db.Subject, as: 'subject' }],
          order: [['date', 'ASC']]
        },
        {
          // Classroom join — exposes raw_code (e.g. "N-510") and block_name
          model: db.Classroom, as: 'classroom',
          attributes: ['id', 'raw_code', 'block_name', 'capacity', 'floor']
        },
        {
          model: db.FacultyException, as: 'exception',
          attributes: ['id', 'status', 'reason', 'hod_remarks']
        }
      ],
      order: [[{ model: db.Exam, as: 'exam' }, 'date', 'ASC']]
    });

    // Check which of the faculty's allocations had an approved preference
    const prefCheck = await db.Preference.findAll({
      where: { faculty_id: facultyId, status: 'Approved' },
      attributes: ['exam_id']
    });
    const approvedExamIds = new Set(prefCheck.map(p => p.exam_id));

    const duties = allocations.map(a => {
      const json = a.toJSON();
      return {
        id:                    json.id,
        exam_id:               json.exam_id,
        classroom_id:          json.classroom_id,
        role:                  json.role,
        role_type:             json.role_type,             // 'Primary Invigilator' | 'Reliever'
        is_buffer_assignment:  json.is_buffer_assignment,  // true = drawn from emergency reserve
        status:                json.status,
        notified_at:           json.notified_at,
        is_preference_approved: approvedExamIds.has(json.exam_id),
        exception:             json.exception,             // { id, status, reason, hod_remarks }
        // Nested objects preserved for DutyCard
        exam:      json.exam,
        classroom: json.classroom,  // contains raw_code, block_name
      };
    });

    res.json({ success: true, duties });
  } catch (error) {
    next(error);
  }
};


const manualAssign = async (req, res, next) => {
  try {
    const { examId, facultyId, classroomId } = req.body;
    await allocationService.manualAssign(examId, facultyId, classroomId, req.user.id);
    res.json({ success: true, message: 'Duty assigned successfully' });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    await allocationService.removeDuty(id, req.user.id);
    res.json({ success: true, message: 'Duty removed successfully' });
  } catch (error) {
    next(error);
  }
};

const reportException = async (req, res, next) => {
  try {
    const { dutyId, reason } = req.body;
    const facultyId = req.user.id;

    // 1. Verify duty belongs to this faculty
    const duty = await db.DutyAllocation.findOne({
      where: { id: dutyId, faculty_id: facultyId },
      include: [{ model: db.Exam, as: 'exam' }]
    });

    if (!duty) {
      return res.status(404).json({ success: false, message: 'Duty allocation not found' });
    }

    // 2. Check if exception already exists
    const existing = await db.FacultyException.findOne({ where: { duty_id: dutyId } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Exception already reported for this duty' });
    }

    // 3. Create exception record
    await db.FacultyException.create({
      duty_id: dutyId,
      faculty_id: facultyId,
      exam_id: duty.exam_id,
      reason
    });

    res.json({ success: true, message: 'Exception reported successfully. HOD will review it.' });
  } catch (error) {
    next(error);
  }
};

const sendReminders = async (req, res, next) => {
  try {
    const { examId } = req.body;
    const where = { status: 'assigned' };
    if (examId) where.exam_id = examId;

    const allocations = await db.DutyAllocation.findAll({
      where,
      include: [
        { model: db.User, as: 'faculty' },
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] },
        { model: db.Classroom, as: 'classroom' }
      ]
    });

    const emailService = require('../services/emailService');
    let sentCount = 0;

    for (const alloc of allocations) {
      if (alloc.faculty && alloc.faculty.email) {
        // Construct detailed HTML for reminder including classroom
        const html = `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
            <div style="background:#059669;padding:20px;color:#fff;">
              <h2 style="margin:0;">MIT ADT University — EMS</h2>
              <p style="margin:4px 0 0;">Exam Duty Reminder</p>
            </div>
            <div style="padding:24px;">
              <p>Dear <strong>${alloc.faculty.name}</strong>,</p>
              <p>This is a reminder for your upcoming exam duty allocation:</p>
              <table style="width:100%;border-collapse:collapse;margin:16px 0;">
                <tr style="background:#f3f4f6;">
                  <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Subject</td>
                  <td style="padding:10px;border:1px solid #e5e7eb;">${alloc.exam?.subject?.name || 'N/A'}</td>
                </tr>
                <tr>
                  <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Date & Time</td>
                  <td style="padding:10px;border:1px solid #e5e7eb;">${new Date(alloc.exam?.date).toDateString()} @ ${alloc.exam?.start_time}</td>
                </tr>
                <tr style="background:#f3f4f6;">
                  <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Location</td>
                  <td style="padding:10px;border:1px solid #e5e7eb;">${alloc.classroom ? `${alloc.classroom.raw_code} (${alloc.classroom.block_name})` : 'To be announced'}</td>
                </tr>
                <tr>
                  <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Role</td>
                  <td style="padding:10px;border:1px solid #e5e7eb;">${alloc.role_type || 'Invigilator'}</td>
                </tr>
              </table>
              <p>Please ensure you arrive at the exam center 15 minutes prior to the start time.</p>
              <p style="color:#6b7280;font-size:13px;">This is an automated message. Do not reply.</p>
            </div>
          </div>
        `;

        await emailService.sendCustomEmail(
          alloc.faculty.email,
          `[REMINDER] Exam Duty: ${alloc.exam?.subject?.name || 'Duty Notification'}`,
          html
        );
        
        alloc.notified_at = new Date();
        await alloc.save();
        sentCount++;
      }
    }

    res.json({ success: true, message: `Successfully sent ${sentCount} reminder emails.` });
  } catch (error) {
    next(error);
  }
};

const getAvailableReplacements = async (req, res, next) => {
  try {
    const { examId } = req.query;
    const exam = await db.Exam.findByPk(examId);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    // 1. Find all faculty busy in this slot
    const busy = await db.DutyAllocation.findAll({
      include: [{ model: db.Exam, as: 'exam', where: { date: exam.date, start_time: exam.start_time } }],
      attributes: ['faculty_id']
    });
    const busyIds = busy.map(b => b.faculty_id);

    // 2. Find faculty with buffer duties > 0 who are NOT busy
    const available = await db.User.findAll({
      where: {
        role: 'faculty',
        is_active: true,
        id: { [db.Sequelize.Op.notIn]: busyIds.length > 0 ? busyIds : [''] },
        buffer_duties: { [db.Sequelize.Op.gt]: 0 }
      },
      attributes: ['id', 'name', 'designation', 'department', 'buffer_duties', 'buffer_credits']
    });

    res.json({ success: true, available });
  } catch (error) {
    next(error);
  }
};

const assignReplacement = async (req, res, next) => {
  const transaction = await db.sequelize.transaction();
  try {
    const { originalDutyId, replacementFacultyId } = req.body;

    const originalDuty = await db.DutyAllocation.findByPk(originalDutyId, { transaction });
    if (!originalDuty) throw new Error('Original duty not found');

    const faculty = await db.User.findByPk(replacementFacultyId, { transaction });
    if (!faculty || faculty.buffer_duties <= 0) throw new Error('Faculty not eligible for buffer duty');

    // 1. Create new duty for replacement
    const newDuty = await db.DutyAllocation.create({
      exam_id: originalDuty.exam_id,
      classroom_id: originalDuty.classroom_id,
      faculty_id: replacementFacultyId,
      role: originalDuty.role,
      role_type: originalDuty.role_type,
      is_buffer_assignment: true,
      status: 'assigned',
      is_manual: true
    }, { transaction });

    // 2. Update faculty counts
    await faculty.update({
      buffer_duties: faculty.buffer_duties - 1,
      buffer_credits: faculty.buffer_credits + 1,
      duty_count: (faculty.duty_count || 0) + 1
    }, { transaction });

    // 3. Mark original duty as 'replaced' (or keep as absent but linked)
    // For simplicity, we'll just keep it as absent. The coordinator already marked it absent via HOD action.
    
    // 4. Send Urgent Notification
    const exam = await db.Exam.findByPk(originalDuty.exam_id, { 
      include: [{ model: db.Subject, as: 'subject' }],
      transaction: t 
    });
    
    const emailService = require('../services/emailService');
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:2px solid #ef4444;border-radius:8px;overflow:hidden;">
        <div style="background:#ef4444;padding:20px;color:#fff;">
          <h2 style="margin:0;">URGENT: Duty Reassigned</h2>
          <p style="margin:4px 0 0;">Exam Management System — Emergency Allocation</p>
        </div>
        <div style="padding:24px;">
          <p>Dear <strong>${faculty.name}</strong>,</p>
          <p>You have been assigned an <strong>emergency replacement duty</strong> for the following exam:</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;">
            <tr style="background:#fee2e2;">
              <td style="padding:10px;font-weight:bold;border:1px solid #fecaca;">Subject</td>
              <td style="padding:10px;border:1px solid #fecaca;">${exam.subject?.name || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Date & Time</td>
              <td style="padding:10px;border:1px solid #e5e7eb;">${new Date(exam.date).toDateString()} @ ${exam.start_time}</td>
            </tr>
          </table>
          <p>Please report to the Exam Control Room immediately.</p>
        </div>
      </div>
    `;

    await emailService.sendCustomEmail(faculty.email, `[URGENT] Duty Reassigned: ${exam.subject?.name}`, html);

    await transaction.commit();
    res.json({ success: true, message: 'Replacement assigned and faculty notified.', duty: newDuty });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

module.exports = { 
  runAuto, getAll, getWorkload, getByExam, getByFaculty, 
  manualAssign, remove, getMyAllocations, reportException, 
  sendReminders, getAvailableReplacements, assignReplacement 
};
