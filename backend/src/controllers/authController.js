const authService = require('../services/authService');
const db = require('../models');
const logger = require('../utils/logger');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }

    const result = await authService.login(email, password);
    logger.info(`User logged in: ${email}`);
    
    res.json({
      success: true,
      token: result.token,
      user: result.user
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await db.User.findAll({
      attributes: { exclude: ['password_hash'] }
    });
    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, designation, department } = req.body;
    
    await db.User.update(
      { name, email, role, designation, department },
      { where: { id } }
    );
    
    res.json({ success: true, message: 'User updated successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, getMe, register, getAllUsers, updateUser };
