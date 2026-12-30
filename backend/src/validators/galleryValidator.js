function invalid(res, message) {
    return res.status(400).json({
        success: false,
        message
    });
}

function isValidId(value) {
    if (!['string', 'number'].includes(typeof value)) {
        return false;
    }

    if (typeof value === 'number' && !Number.isSafeInteger(value)) {
        return false;
    }

    const id = String(value);

    return /^[1-9]\d{0,18}$/.test(id) &&
        BigInt(id) <= 9223372036854775807n;
}

function validateGalleryId(req, res, next) {
    if (!isValidId(req.params.id)) {
        return invalid(res, 'Invalid image ID');
    }

    next();
}

function validateGallery(req, res, next, isCreate) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const data = {};

    // Service ID
    if (isCreate || body.service_id !== undefined) {
        if (!isValidId(body.service_id)) {
            return invalid(res, 'Invalid service ID');
        }

        data.service_id = String(body.service_id);
    }

    // Alt text
    if (isCreate || body.alt_text !== undefined) {
        if (
            typeof body.alt_text !== 'string' ||
            body.alt_text.trim().length < 1 ||
            body.alt_text.trim().length > 255
        ) {
            return invalid(
                res,
                'Alt text must contain 1 to 255 characters'
            );
        }

        data.alt_text = body.alt_text.trim();
    }

    // Optional text fields
    const textFields = {
        title: 150,
        description: 2000
    };

    for (const [field, maxLength] of Object.entries(textFields)) {
        if (body[field] === undefined) continue;

        if (body[field] === null) {
            data[field] = null;
            continue;
        }

        if (
            typeof body[field] !== 'string' ||
            body[field].trim().length > maxLength
        ) {
            return invalid(res, `Invalid ${field}`);
        }

        data[field] = body[field].trim() || null;
    }

    // Featured and visibility
    for (const field of ['is_featured', 'is_active']) {
        if (body[field] === undefined) continue;

        if (body[field] === true || body[field] === 'true') {
            data[field] = true;
        } else if (
            body[field] === false ||
            body[field] === 'false'
        ) {
            data[field] = false;
        } else {
            return invalid(res, `Invalid ${field}`);
        }
    }

    // Photo ordering
    if (body.sort_order !== undefined) {
        const value = body.sort_order;

        if (
            !['string', 'number'].includes(typeof value) ||
            !/^\d+$/.test(String(value))
        ) {
            return invalid(res, 'Invalid sort order');
        }

        const order = Number(value);

        if (
            !Number.isInteger(order) ||
            order < 0 ||
            order > 2147483647
        ) {
            return invalid(res, 'Invalid sort order');
        }

        data.sort_order = order;
    }

    if (!isCreate && Object.keys(data).length === 0) {
        return invalid(res, 'No valid fields to update');
    }

    req.body = data;

    next();
}

function validateCreateGallery(req, res, next) {
    return validateGallery(req, res, next, true);
}

function validateUpdateGallery(req, res, next) {
    return validateGallery(req, res, next, false);
}

module.exports = {
    validateGalleryId,
    validateCreateGallery,
    validateUpdateGallery
};