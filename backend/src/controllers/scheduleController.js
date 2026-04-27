const db = require('../models');

const getAll = async (req, res, next) => {
  try {
    const exams = await db.Exam.findAll({
      include: [{ model: db.Subject, as: 'subject' }],
      order: [['date', 'ASC'], ['start_time', 'ASC']]
    });
    
    // Transform to include flattened fields if needed by frontend
    const formatted = exams.map(e => ({
      ...e.toJSON(),
      subject_name: e.subject?.name,
      subject_code: e.subject?.code
    }));

    res.json({ success: true, exams: formatted });
  } catch (error) {
    next(error);
  }
};

const getOne = async (req, res, next) => {
  try {
    const { id } = req.params;
    const exam = await db.Exam.findByPk(id, {
      include: [{ model: db.Subject, as: 'subject' }]
    });
    
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    res.json({ success: true, exam });
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { subject_id, date, start_time, end_time, department, year, semester, student_count } = req.body;
    
    const exam = await db.Exam.create({
      subject_id,
      date,
      start_time,
      end_time,
      department: department || null,
      year: year || null,
      semester: semester || null,
      student_count: student_count || 0,
      created_by: req.user.id
    });
    
    res.status(201).json({ success: true, id: exam.id });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subject_id, date, start_time, end_time, department, year, semester, student_count, status } = req.body;
    
    await db.Exam.update(
      { subject_id, date, start_time, end_time, department, year, semester, student_count, status },
      { where: { id } }
    );
    
    res.json({ success: true, id });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    await db.Exam.destroy({ where: { id } });
    res.json({ success: true, message: 'Exam deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const uploadCSV = async (req, res) => res.status(501).json({ success: false, message: 'CSV upload not implemented for Sequelize' });

module.exports = { getAll, getOne, create, update, remove, uploadCSV };
