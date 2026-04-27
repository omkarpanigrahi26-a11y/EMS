const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

router.post('/login',          ctrl.login);
router.get('/me',              authenticate, ctrl.getMe);
router.post('/register',       authenticate, requireRole('admin'), ctrl.register);
router.get('/users',           authenticate, requireRole('admin'), ctrl.getAllUsers);
router.patch('/users/:id',     authenticate, requireRole('admin'), ctrl.updateUser);

module.exports = router;
