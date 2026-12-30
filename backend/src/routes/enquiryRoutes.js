const express = require('express');

const {
    createEnquiry,
    getEnquiries,
    getEnquiryById,
    updateEnquiry
} = require('../controllers/enquiryController');

const {
    validateCreateEnquiry,
    validateEnquiryId,
    validateUpdateEnquiry
} = require('../validators/enquiryValidator');

const { requireAdmin } = require('../middleware/authMiddleware');
const { enquiryLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public route
router.post(
    '/',
    enquiryLimiter,
    validateCreateEnquiry,
    createEnquiry
);

// Protected admin routes
router.get('/', requireAdmin, getEnquiries);

router.get(
    '/:id',
    requireAdmin,
    validateEnquiryId,
    getEnquiryById
);

router.patch(
    '/:id',
    requireAdmin,
    validateEnquiryId,
    validateUpdateEnquiry,
    updateEnquiry
);

module.exports = router;