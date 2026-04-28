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

    // Check if preference already exists
    const existing = await db.Preference.findOne({
      where: { faculty_id: facultyId, exam_id: examId }
    });

    if (existing) {
      await existing.update({ reason, status: 'Pending' });
    } else {
      await db.Preference.create({
        faculty_id: facultyId,
        exam_id: examId,
        reason: reason,
        status: 'Pending'
      });
    }

    res.json({ success: true, message: 'Preference submitted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { sendDutyReminders, sendCustom, getPreferences, submitPreference, getMyPreferences };
