const allocationService = require('../services/allocationService');
const db = require('../models');

const runAuto = async (req, res, next) => {
  try {
    const { dryRun } = req.body;
    const result = await allocationService.runAutoAllocation(req.user.id, dryRun);
    res.json({ success: true, ...result });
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
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] },
        { model: db.Classroom, as: 'classroom' }
      ]
    });
    const formatted = allocations.map(a => {
      const json = a.toJSON();
      return {
        ...json,
        // Ensure nesting is preserved for complex components but also flatten some keys
        exam: json.exam, 
        classroom: json.classroom
      };
    });
    res.json({ success: true, duties: formatted });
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

module.exports = { runAuto, getAll, getWorkload, getByExam, getByFaculty, manualAssign, remove, getMyAllocations };
