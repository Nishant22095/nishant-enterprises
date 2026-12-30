const express = require('express');

const {
    getActivityLogs
} = require('../controllers/activityLogController');

const {
    requireAdmin,
    requireOwner
} = require('../middleware/authMiddleware');

const router = express.Router();

// Allow only authenticated owners
router.use(requireAdmin);
router.use(requireOwner);

// Get activity logs
router.get('/', getActivityLogs);

module.exports = router;