const VALID_STATUSES = [
    'new',
    'contacted',
    'confirmed',
    'completed',
    'cancelled'
];

function invalid(res, message) {
    return res.status(400).json({
        success: false,
        message
    });
}

function isValidId(value) {
    const id = String(value);
    return /^[1-9]\d{0,18}$/.test(id)
        && BigInt(id) <= 9223372036854775807n;
}

function isValidDate(value) {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(value);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value &&
        !value.startsWith('0000');
}

function validateCreateEnquiry(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const {
        full_name,
        phone,
        email,
        service_id,
        message,
        service_location,
        preferred_date
    } = body;

    if (
        typeof full_name !== 'string' ||
        full_name.trim().length < 2 ||
        full_name.trim().length > 150
    ) {
        return invalid(res, 'Enter a valid full name');
    }

    if (
        typeof phone !== 'string' ||
        !/^[6-9]\d{9}$/.test(phone.trim())
    ) {
        return invalid(res, 'Enter a valid 10-digit mobile number');
    }

    if (
        email != null &&
        email !== '' &&
        (
            typeof email !== 'string' ||
            email.trim().length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        )
    ) {
        return invalid(res, 'Enter a valid email address');
    }

    if (!isValidId(service_id)) {
        return invalid(res, 'Invalid service ID');
    }

    if (
        message != null &&
        (typeof message !== 'string' || message.length > 2000)
    ) {
        return invalid(res, 'Message must not exceed 2000 characters');
    }

    if (
        service_location != null &&
        (
            typeof service_location !== 'string' ||
            service_location.length > 500
        )
    ) {
        return invalid(res, 'Invalid service location');
    }

    if (
        preferred_date != null &&
        preferred_date !== '' &&
        !isValidDate(preferred_date)
    ) {
        return invalid(res, 'Invalid preferred date');
    }

    req.body = {
        full_name: full_name.trim(),
        phone: phone.trim(),
        email: email?.trim() || null,
        service_id: String(service_id),
        message: message?.trim() || '',
        service_location: service_location?.trim() || null,
        preferred_date: preferred_date || null
    };

    next();
}

function validateEnquiryId(req, res, next) {
    if (!isValidId(req.params.id)) {
        return invalid(res, 'Invalid enquiry ID');
    }

    next();
}

function validateUpdateEnquiry(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const { status, admin_notes } = body;

    if (status === undefined && admin_notes === undefined) {
        return invalid(res, 'Provide at least one field to update');
    }

    if (
        status !== undefined &&
        !VALID_STATUSES.includes(status)
    ) {
        return invalid(res, 'Invalid enquiry status');
    }

    if (
        admin_notes !== undefined &&
        admin_notes !== null &&
        (
            typeof admin_notes !== 'string' ||
            admin_notes.length > 2000
        )
    ) {
        return invalid(res, 'Admin notes must not exceed 2000 characters');
    }

    if (typeof admin_notes === 'string') {
        req.body.admin_notes = admin_notes.trim();
    }

    next();
}

module.exports = {
    validateCreateEnquiry,
    validateEnquiryId,
    validateUpdateEnquiry
};