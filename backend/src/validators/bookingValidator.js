const {
    validateCreateEnquiry,
    validateEnquiryId
} = require('./enquiryValidator');

const VALID_STATUSES = [
    'pending',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled'
];

function invalid(res, message) {
    return res.status(400).json({
        success: false,
        message
    });
}

function isValidDate(value) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(value);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value &&
        !value.startsWith('0000');
}

// Validate direct booking
function validateCreateBooking(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    // Reuse existing enquiry validation
    req.body = {
        full_name: body.full_name,
        phone: body.phone,
        email: body.email,
        service_id: body.service_id,
        message: body.requirement,
        service_location: body.service_location,
        preferred_date: body.booking_date
    };

    validateCreateEnquiry(req, res, () => {
        const validated = req.body;

        req.body = {
            full_name: validated.full_name,
            phone: validated.phone,
            email: validated.email,
            service_id: validated.service_id,
            booking_date: validated.preferred_date,
            service_location: validated.service_location,
            requirement: validated.message || null
        };

        next();
    });
}

// Validate booking ID
function validateBookingId(req, res, next) {
    const id = String(req.params.id);

    if (
        !/^[1-9]\d{0,18}$/.test(id) ||
        BigInt(id) > 9223372036854775807n
    ) {
        return invalid(res, 'Invalid booking ID');
    }

    next();
}

// Validate booking update
function validateUpdateBooking(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const {
        status,
        booking_date,
        service_location,
        requirement,
        admin_notes
    } = body;

    const validated = {};

    if (status !== undefined) {
        if (!VALID_STATUSES.includes(status)) {
            return invalid(res, 'Invalid booking status');
        }

        validated.status = status;
    }

    if (booking_date !== undefined) {
        if (
            booking_date !== null &&
            booking_date !== '' &&
            !isValidDate(booking_date)
        ) {
            return invalid(res, 'Invalid booking date');
        }

        validated.booking_date = booking_date || null;
    }

    const textFields = [
        ['service_location', service_location, 500],
        ['requirement', requirement, 2000],
        ['admin_notes', admin_notes, 2000]
    ];

    for (const [field, value, maxLength] of textFields) {
        if (value === undefined) continue;

        if (
            value !== null &&
            (
                typeof value !== 'string' ||
                value.length > maxLength
            )
        ) {
            return invalid(res, `Invalid ${field}`);
        }

        validated[field] = value?.trim() || null;
    }

    if (Object.keys(validated).length === 0) {
        return invalid(res, 'Provide at least one field to update');
    }

    req.body = validated;

    next();
}

module.exports = {
    validateCreateBooking,
    validateBookingId,
    validateEnquiryId,
    validateUpdateBooking
};