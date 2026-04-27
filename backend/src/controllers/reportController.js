const db = require('../models');

const getDashboardStats = async (req, res, next) => {
  try {
    const total_exams = await db.Exam.count();
    const total_students = await db.Student.count();
    const total_faculty = await db.User.count({ where: { role: 'faculty' } });
    const allocated_duties = await db.DutyAllocation.count();

    res.json({ 
      success: true, 
      stats: { 
        total_exams, 
        total_students, 
        total_faculty, 
        allocated_duties 
      } 
    });
  } catch (error) {
    next(error);
  }
};

const getExamStatus = async (req, res, next) => {
  try {
    const stats = await db.Exam.findAll({
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count']
      ],
      group: ['status']
    });
    
    res.json({ 
      success: true, 
      data: stats 
    });
  } catch (error) {
    next(error);
  }
};

const exportData = async (req, res) => res.json({ success: true, message: 'Export prepared successfully' });

module.exports = {
  getDashboardStats,
  getExamStatus,
  exportData
};
