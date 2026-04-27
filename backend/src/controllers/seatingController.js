const seatingService = require('../services/seatingService');

const generate = async (req, res, next) => {
  try {
    const { examId } = req.body;
    const result = await seatingService.generateSeating(examId);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

const getPlan = async (req, res, next) => {
  try {
    const { examId } = req.params;
    const data = await seatingService.getSeatingPlan(examId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const exportExcel = async (req, res) => res.status(501).json({ success: false, message: 'Excel export not implemented for Sequelize yet' });
const exportPDF = async (req, res) => res.status(501).json({ success: false, message: 'PDF export not implemented for Sequelize yet' });

module.exports = { generate, getPlan, exportExcel, exportPDF };
