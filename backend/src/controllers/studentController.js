const db = require('../models');
const { Op } = require('sequelize');

const search = async (req, res, next) => {
  try {
    const { q } = req.query;
    const where = {};

    if (q) {
      where[Op.or] = [
        { roll_number: { [Op.like]: `%${q}%` } },
        { name: { [Op.like]: `%${q}%` } }
      ];
    }

    const students = await db.Student.findAll({ where });
    res.json({ success: true, students });
  } catch (error) {
    next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const students = await db.Student.findAll({
      order: [['created_at', 'DESC']]
    });
    res.json({ success: true, students });
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await db.Subject.findAll({
      attributes: [
        'code', 
        'name',
        [db.sequelize.fn('COUNT', db.sequelize.col('Students.id')), 'total_students']
      ],
      include: [{
        model: db.Student,
        as: 'Students',
        attributes: []
      }],
      group: ['Subject.id', 'Subject.code', 'Subject.name']
    });
    
    // Transform to match format
    const formattedStats = stats.map(s => ({
      subject_code: s.code,
      subject_name: s.name,
      total_students: s.get('total_students')
    }));

    res.json({ success: true, stats: formattedStats });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    await db.Student.destroy({ where: { id } });
    res.json({ success: true, message: 'Student removed successfully' });
  } catch (error) {
    next(error);
  }
};

const uploadCSV = async (req, res, next) => {
  try {
    res.json({ success: true, message: 'CSV upload processed' });
  } catch (error) {
    next(error);
  }
};

module.exports = { search, getAll, getStats, remove, uploadCSV };
