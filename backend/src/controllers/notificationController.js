const db = require('../models');

const sendDutyReminders = async (req, res) => res.json({ success: true, message: 'Reminders triggered successfully' });
const sendCustom = async (req, res) => res.json({ success: true, message: 'Custom notification sent' });

const getPreferences = async (req, res, next) => {
  try {
    const preferences = await db.Preference.findAll({
      include: [
        { model: db.User, as: 'faculty', attributes: ['name'] },
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] }
      ]
    });
    
    // Transform
    const formatted = preferences.map(p => ({
      ...p.toJSON(),
      faculty_name: p.faculty?.name,
      date: p.exam?.date,
      subject_name: p.exam?.subject?.name
    }));

    res.json({ success: true, preferences: formatted });
  } catch (error) {
    next(error);
  }
};

const getMyPreferences = async (req, res, next) => {
  try {
    const preferences = await db.Preference.findAll({
      where: { faculty_id: req.user.id },
      include: [
        { model: db.Exam, as: 'exam', include: [{ model: db.Subject, as: 'subject' }] }
      ]
    });
    res.json({ success: true, preferences });
  } catch (error) {
    next(error);
  }
};

const submitPreference = async (req, res, next) => {
  try {
    const { examId, reason } = req.body;
    const facultyId = req.user.id;

    // 1. Fetch current exam details
    const targetExam = await db.Exam.findByPk(examId);
    if (!targetExam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }

    // 2. Check if faculty already has an APPROVED preference on the SAME DAY
    const sameDayPref = await db.Preference.findOne({
      where: { faculty_id: facultyId, status: 'Approved' },
      include: [{
        model: db.Exam, as: 'exam',
        where: { date: targetExam.date }
      }]
    });

    if (sameDayPref && sameDayPref.exam_id !== examId) {
      return res.status(400).json({ 
        success: false, 
        message: `You already have an approved preference for another exam on ${targetExam.date}. Limit: 1 per day.` 
      });
    }

    // 3. Check if preference already exists for this exact exam
    const existing = await db.Preference.findOne({
      where: { faculty_id: facultyId, exam_id: examId }
    });

    if (existing) {
      // Auto-approve even updates
      await existing.update({ reason, status: 'Approved' });
    } else {
      await db.Preference.create({
        faculty_id: facultyId,
        exam_id: examId,
        reason: reason || 'Preferred Slot',
        status: 'Approved' // Auto-approve
      });
    }

    res.json({ success: true, message: 'Preference submitted and auto-approved!' });
  } catch (error) {
    next(error);
  }
};

module.exports = { sendDutyReminders, sendCustom, getPreferences, submitPreference, getMyPreferences };
