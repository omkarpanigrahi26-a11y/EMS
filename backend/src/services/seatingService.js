const db = require('../models');

/**
 * Generate seating arrangement for a given exam across available classrooms.
 */
const generateSeating = async (examId) => {
  // 1. Fetch exam + subject info
  const exam = await db.Exam.findByPk(examId, {
    include: [{ model: db.Subject, as: 'subject' }]
  });
  
  if (!exam) throw new Error('Exam not found');

  // 2. Fetch students registered for this exam's subject
  const students = await db.Student.findAll({
    where: { subject_code: exam.subject.code },
    order: [['roll_number', 'ASC']]
  });

  // 3. Fetch available classrooms sorted by capacity
  const classrooms = await db.Classroom.findAll({
    where: { is_available: true },
    order: [['capacity', 'ASC']]
  });

  if (!classrooms || classrooms.length === 0)
    throw new Error('No classrooms available');

  // 4. Clear old seating plan for this exam
  await db.SeatingPlan.destroy({ where: { exam_id: examId } });

  // 5. Distribute students across rooms
  const seatingRows = [];
  const summary     = [];
  let studentIdx    = 0;

  for (const room of classrooms) {
    if (studentIdx >= students.length) break;

    const assigned = [];
    let seatNum    = 1;

    while (seatNum <= room.capacity && studentIdx < students.length) {
      const student = students[studentIdx++];
      const seat_number = `${room.raw_code}-${String(seatNum).padStart(3, '0')}`;
      
      seatingRows.push({
        exam_id:     examId,
        classroom_id: room.id,
        student_id:  student.id,
        seat_number: seat_number
      });
      
      assigned.push({ 
        ...student.toJSON(), 
        seat: seat_number 
      });
      seatNum++;
    }

    summary.push({
      room: room.raw_code,
      building: room.block_name,
      capacity: room.capacity,
      assigned: assigned.length,
      students: assigned
    });
  }

  // 6. Persist seating plan
  if (seatingRows.length > 0) {
    await db.SeatingPlan.bulkCreate(seatingRows);
  }

  return { plan: seatingRows, summary, unassigned: students.length - studentIdx };
};

/**
 * Fetch detailed seating plan for an exam (classroom-wise grouped).
 */
const getDetailedSeatingPlan = async (examId) => {
  const exam = await db.Exam.findByPk(examId, {
    include: [{ model: db.Subject, as: 'subject' }]
  });
  if (!exam) throw new Error('Exam not found');

  const plans = await db.SeatingPlan.findAll({
    where: { exam_id: examId },
    include: [
      { model: db.Classroom, as: 'classroom' },
      { model: db.Student, as: 'student' }
    ],
    order: [
      [{ model: db.Classroom, as: 'classroom' }, 'raw_code', 'ASC'],
      ['seat_number', 'ASC']
    ]
  });
  
  // Group by classroom
  const grouped = {};
  plans.forEach(p => {
    const r = p.classroom.raw_code;
    if (!grouped[r]) {
      grouped[r] = {
        room: r,
        block: p.classroom.block_name,
        students: []
      };
    }
    grouped[r].students.push({
      seat: p.seat_number,
      roll: p.student.roll_number,
      name: p.student.name
    });
  });

  return {
    exam: {
      subject: exam.subject.name,
      code: exam.subject.code,
      date: exam.date,
      time: exam.start_time
    },
    rooms: Object.values(grouped)
  };
};

module.exports = { generateSeating, getDetailedSeatingPlan };
