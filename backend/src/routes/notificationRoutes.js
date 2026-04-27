const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/notificationController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole  } = require('../middleware/roleMiddleware');

router.post('/send-reminders',       authenticate, requireRole('admin', 'coordinator'), ctrl.sendDutyReminders);
router.post('/custom',               authenticate, requireRole('admin', 'coordinator'), ctrl.sendCustom);
router.get('/preferences',           authenticate, requireRole('admin', 'coordinator'), ctrl.getPreferences);
router.post('/preferences',          authenticate, requireRole('faculty'), ctrl.submitPreference);
router.get('/preferences/my',        authenticate, requireRole('faculty'), ctrl.getMyPreferences);

module.exports = router;
