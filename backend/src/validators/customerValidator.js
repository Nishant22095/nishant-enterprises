function invalid(res, message) {
    return res.status(400).json({
        success: false,
        message
    });
}

// Validate customer ID
function validateCustomerId(req, res, next) {
    const id = String(req.params.id);

    if (
        !/^[1-9]\d{0,18}$/.test(id) ||
        BigInt(id) > 9223372036854775807n
    ) {
        return invalid(res, 'Invalid customer ID');
    }

    next();
}

// Validate customer update
function validateUpdateCustomer(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const { full_name, phone, email, address } = body;

    if (
        full_name === undefined &&
        phone === undefined &&
        email === undefined &&
        address === undefined
    ) {
        return invalid(res, 'Provide at least one field to update');
    }

    if (
        full_name !== undefined &&
        (
            typeof full_name !== 'string' ||
            full_name.trim().length < 2 ||
            full_name.trim().length > 150
        )
    ) {
        return invalid(res, 'Enter a valid full name');
    }

    if (
        phone !== undefined &&
        (
            typeof phone !== 'string' ||
            !/^[6-9]\d{9}$/.test(phone.trim())
        )
    ) {
        return invalid(res, 'Enter a valid 10-digit mobile number');
    }

    if (
        email !== undefined &&
        email !== null &&
        email !== '' &&
        (
            typeof email !== 'string' ||
            email.trim().length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        )
    ) {
        return invalid(res, 'Enter a valid email address');
    }

    if (
        address !== undefined &&
        address !== null &&
        (
            typeof address !== 'string' ||
            address.length > 500
        )
    ) {
        return invalid(res, 'Invalid address');
    }

    const validated = {};

    if (full_name !== undefined) {
        validated.full_name = full_name.trim();
    }

    if (phone !== undefined) {
        validated.phone = phone.trim();
    }

    if (email !== undefined) {
        validated.email = email?.trim() || null;
    }

    if (address !== undefined) {
        validated.address = address?.trim() || null;
    }

    req.body = validated;

    next();
}

module.exports = {
    validateCustomerId,
    validateUpdateCustomer
};