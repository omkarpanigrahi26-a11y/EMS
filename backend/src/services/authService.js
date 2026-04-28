const db = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, designation: user.designation },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

const login = async (email, password) => {
  const logger = require('../utils/logger');
  logger.info(`Login attempt for: ${email}`);
  const user = await db.User.findOne({
    where: { email: email.toLowerCase(), is_active: true }
  });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new Error('Invalid email or password');
  }

  const token = generateToken(user);
  
  // Convert to plain object and remove password
  const userJson = user.toJSON();
  delete userJson.password_hash;
  
  return { token, user: userJson };
};

const register = async (userData) => {
  const { name, email, password, role, designation, department } = userData;

  // Check if user exists
  const existing = await db.User.findOne({ where: { email } });
  if (existing) {
    throw new Error('User already exists');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await db.User.create({
    name,
    email,
    password_hash: hashedPassword,
    role,
    designation: designation || null,
    department: department || null
  });

  return { id: user.id, name: user.name, email: user.email, role: user.role };
};

const getById = async (id) => {
  const user = await db.User.findByPk(id, {
    attributes: { exclude: ['password_hash'] }
  });
  return user;
};

module.exports = { login, register, getById };
