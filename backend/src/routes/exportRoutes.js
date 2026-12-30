const express = require('express');

const {
    exportEnquiries,
    exportBookings,
    exportCustomers
} = require('../controllers/exportController');

const {
    requireAdmin,
    requireOwner
} = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all export routes (Owner only)
router.use(requireAdmin);
router.use(requireOwner);

// CSV export routes
router.get('/enquiries', exportEnquiries);
router.get('/bookings', exportBookings);
router.get('/customers', exportCustomers);

module.exports = router;