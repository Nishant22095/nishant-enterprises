const VALID_STATUSES = [
    'pending',
    'approved',
    'rejected'
];

function invalid(res, message) {
    return res.status(400).json({
        success: false,
        message
    });
}

function isValidId(value) {
    if (
        typeof value !== 'string' &&
        typeof value !== 'number'
    ) {
        return false;
    }

    if (
        typeof value === 'number' &&
        !Number.isSafeInteger(value)
    ) {
        return false;
    }

    const id = String(value);

    return /^[1-9]\d{0,18}$/.test(id) &&
        BigInt(id) <= 9223372036854775807n;
}

// Validate new review
function validateCreateReview(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const {
        reviewer_name,
        service_id,
        rating,
        comment
    } = body;

    if (
        typeof reviewer_name !== 'string' ||
        reviewer_name.trim().length < 2 ||
        reviewer_name.trim().length > 150
    ) {
        return invalid(res, 'Reviewer name must be 2-150 characters');
    }

    if (
        service_id !== undefined &&
        service_id !== null &&
        service_id !== '' &&
        !isValidId(service_id)
    ) {
        return invalid(res, 'Invalid service ID');
    }

    if (
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {
        return invalid(res, 'Rating must be between 1 and 5');
    }

    if (
        typeof comment !== 'string' ||
        comment.trim().length === 0 ||
        comment.trim().length > 2000
    ) {
        return invalid(res, 'Review must be 1-2000 characters');
    }

    req.body = {
        reviewer_name: reviewer_name.trim(),
        service_id: service_id == null || service_id === ''
            ? null
            : String(service_id),
        rating,
        comment: comment.trim()
    };

    next();
}

// Validate review ID
function validateReviewId(req, res, next) {
    if (!isValidId(req.params.id)) {
        return invalid(res, 'Invalid review ID');
    }

    next();
}

// Validate review moderation
function validateUpdateReview(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    if (!VALID_STATUSES.includes(body.status)) {
        return invalid(res, 'Invalid review status');
    }

    req.body = {
        status: body.status
    };

    next();
}

module.exports = {
    validateCreateReview,
    validateReviewId,
    validateUpdateReview
};