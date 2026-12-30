const { rateLimit } = require('express-rate-limit');

// Reusable rate limiter
const createLimiter = (limit, message) => {

    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: limit,

        standardHeaders: 'draft-7',
        legacyHeaders: false,

        message: {
            success: false,
            message: message
        }
    });
};

// General API rate limiter
const apiLimiter = createLimiter(
    300,
    'Too many requests. Please try again later.'
);

// Enquiry rate limiter
const enquiryLimiter = createLimiter(
    5,
    'Too many enquiries. Please try again later.'
);

// Review rate limiter
const reviewLimiter = createLimiter(
    3,
    'Too many review submissions. Please try again later.'
);

// Booking rate limiter
const bookingLimiter = createLimiter(
    5,
    'Too many booking requests. Please try again later.'
);

// Authentication rate limiters
const loginLimiter = createLimiter(
    10,
    'Too many login attempts. Please try again later.'
);

const passwordRecoveryLimiter = createLimiter(
    5,
    'Too many recovery requests. Please try again later.'
);

const passwordUpdateLimiter = createLimiter(
    5,
    'Too many password update requests. Please try again later.'
);

module.exports = {
    loginLimiter,
    passwordRecoveryLimiter,
    passwordUpdateLimiter,
    createLimiter,
    apiLimiter,
    enquiryLimiter,
    reviewLimiter,
    bookingLimiter
};
