const express = require('express');

const {
    requireAdmin
} = require('../middleware/authMiddleware');

const {
    getDashboardSummary,
    getRecentActivity,
    getDashboardReports
} = require('../controllers/dashboardController');

const router = express.Router();

// Protect all dashboard routes
router.use(requireAdmin);

// Dashboard summary
router.get('/summary', getDashboardSummary);

// Recent activity
router.get('/recent', getRecentActivity);

// Dashboard reports
router.get('/reports', getDashboardReports);

module.exports = router;