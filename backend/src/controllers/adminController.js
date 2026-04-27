const { User, SystemLog, Exam, DutyAllocation, MakeupExam, AbsentRecord } = require('../models');
const bcrypt = require('bcryptjs');

const adminCreateUser = async (req, res) => {
  try {
    const { name, email, password, role, designation, department } = req.body;

    if (!['coordinator', 'hod', 'faculty', 'dean'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role for creation' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name,
      email,
      password_hash,
      role,
      designation,
      department
    });

    await SystemLog.create({
      userId: req.user.id,
      action: 'CREATE_USER',
      targetId: newUser.id,
      details: { email, role }
    });

    res.status(201).json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role } });
  } catch (error) {
    console.error('Admin Create User error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const revokeAccess = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot revoke your own access' });
    }

    const targetUser = await User.findByPk(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    targetUser.is_active = false;
    await targetUser.save();

    await SystemLog.create({
      userId: req.user.id,
      action: 'REVOKE_ACCESS',
      targetId: id,
      details: { email: targetUser.email, role: targetUser.role }
    });

    res.json({ success: true, message: 'User access revoked' });
  } catch (error) {
    console.error('Revoke Access error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'designation', 'department', 'is_active', 'createdAt']
    });
    res.json({ success: true, users });
  } catch (error) {
    console.error('Get All Users error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getGlobalOverview = async (req, res) => {
  try {
    const exams = await Exam.findAll({
      include: [
        { model: DutyAllocation, as: 'allocations', attributes: ['id', 'status'] }
      ]
    });
    
    const usersCount = await User.count({ where: { is_active: true } });
    
    res.json({ success: true, exams, usersCount });
  } catch (error) {
    console.error('Global Overview error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const logs = await SystemLog.findAll({
      include: [{ model: User, as: 'user', attributes: ['name', 'email', 'role'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, logs });
  } catch (error) {
    console.error('Audit Logs error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getSummaryDashboard = async (req, res) => {
  try {
    // 1. Users Stats
    const totalUsers = await User.count({ where: { is_active: true } });
    const recentStaff = await User.findAll({
      order: [['createdAt', 'DESC']],
      limit: 5,
      attributes: ['id', 'name', 'role', 'department', 'createdAt']
    });

    // 2. Exams Status
    const totalExams = await Exam.count({ where: { status: ['scheduled', 'ongoing'] } });
    const pendingExams = await Exam.findAll({
      where: { approval_status: 'Pending' },
      order: [['date', 'ASC']],
      limit: 5,
      attributes: ['id', 'subject_id', 'date', 'department']
    });

    // 3. Exceptions
    const totalExceptions = await MakeupExam.count();
    const recentExceptions = await AbsentRecord.findAll({
      order: [['createdAt', 'DESC']],
      limit: 5,
      attributes: ['student_id', 'reason', 'approval_status']
    });

    // 4. System Overrides
    const totalOverrides = await SystemLog.count();
    const recentOverrides = await SystemLog.findAll({
      order: [['createdAt', 'DESC']],
      limit: 3,
      attributes: ['action', 'details', 'createdAt', 'userId']
    });

    // 5. Timeline (Upcoming Exams)
    const upcomingExams = await Exam.findAll({
      where: { status: 'scheduled' },
      order: [['date', 'ASC']],
      limit: 10,
      attributes: ['id', 'subject_id', 'date', 'department']
    });

    res.json({
      success: true,
      summary: {
        users: { total: totalUsers, details: recentStaff },
        exams: { total: totalExams, details: pendingExams },
        exceptions: { total: totalExceptions, details: recentExceptions },
        overrides: { total: totalOverrides, details: recentOverrides }
      },
      timeline: upcomingExams
    });
  } catch (error) {
    console.error('Summary Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  adminCreateUser,
  revokeAccess,
  getAllUsers,
  getGlobalOverview,
  getAuditLogs,
  getSummaryDashboard
};
