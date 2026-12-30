const express = require('express');

const {
    createBooking,
    createBookingFromEnquiry,
    getBookings,
    getBookingById,
    updateBooking
} = require('../controllers/bookingController');

const {
    validateCreateBooking,
    validateBookingId,
    validateEnquiryId,
    validateUpdateBooking
} = require('../validators/bookingValidator');

const { requireAdmin } = require('../middleware/authMiddleware');
const { bookingLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public booking route
router.post(
    '/',
    bookingLimiter,
    validateCreateBooking,
    createBooking
);

// Protect remaining booking routes
router.use(requireAdmin);

// Convert enquiry into booking
router.post(
    '/from-enquiry/:id',
    validateEnquiryId,
    createBookingFromEnquiry
);

// Get all bookings
router.get('/', getBookings);

// Get individual booking
router.get(
    '/:id',
    validateBookingId,
    getBookingById
);

// Update booking
router.patch(
    '/:id',
    validateBookingId,
    validateUpdateBooking,
    updateBooking
);

module.exports = router;