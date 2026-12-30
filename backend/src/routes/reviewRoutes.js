const express = require('express');

const {
    createReview,
    getReviews,
    getAdminReviews,
    updateReview,
    deleteReview
} = require('../controllers/reviewController');

const {
    validateCreateReview,
    validateReviewId,
    validateUpdateReview
} = require('../validators/reviewValidator');

const { requireAdmin, requireOwner } = require('../middleware/authMiddleware');
const { reviewLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Get approved reviews (Public)
router.get('/', getReviews);

// Submit new review (Public)
router.post(
    '/',
    reviewLimiter,
    validateCreateReview,
    createReview
);

// Protect remaining review routes
router.use(requireAdmin);

// Get all reviews (Admin)
router.get('/admin', getAdminReviews);

// Approve or reject review (Admin)
router.patch(
    '/:id',
    validateReviewId,
    validateUpdateReview,
    updateReview
);

// Delete review (Owner only)
router.delete(
    '/:id',
    requireOwner,
    validateReviewId,
    deleteReview
);

module.exports = router;