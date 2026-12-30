function invalid(res, message) {
    return res.status(400).json({
        success: false,
        message
    });
}

function isValidSlug(value) {
    return typeof value === 'string' &&
        value.length <= 150 &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
        value !== 'admin';
}

// Validate service ID
function validateServiceId(req, res, next) {
    const id = String(req.params.id);

    if (
        !/^[1-9]\d{0,18}$/.test(id) ||
        BigInt(id) > 9223372036854775807n
    ) {
        return invalid(res, 'Invalid service ID');
    }

    next();
}

// Validate service slug
function validateServiceSlug(req, res, next) {
    if (!isValidSlug(req.params.slug)) {
        return invalid(res, 'Invalid service slug');
    }

    next();
}

// Common service field validation
function validateService(req, res, next, isCreate) {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return invalid(res, 'Invalid request body');
    }

    const { name, slug, description, is_active } = body;
    const validated = {};

    if (isCreate || name !== undefined) {
        if (
            typeof name !== 'string' ||
            name.trim().length < 2 ||
            name.trim().length > 150
        ) {
            return invalid(res, 'Service name must be 2-150 characters');
        }

        validated.name = name.trim();
    }

    if (isCreate) {
        if (!isValidSlug(slug)) {
            return invalid(res, 'Invalid or reserved service slug');
        }

        validated.slug = slug;

    } else if (slug !== undefined) {
        return invalid(res, 'Service slug cannot be changed');
    }

    if (description !== undefined) {
        if (
            description !== null &&
            (
                typeof description !== 'string' ||
                description.length > 5000
            )
        ) {
            return invalid(res, 'Invalid service description');
        }

        validated.description = description?.trim() || null;
    }

    if (is_active !== undefined) {
        if (typeof is_active !== 'boolean') {
            return invalid(res, 'Service status must be true or false');
        }

        validated.is_active = is_active;
    }

    if (Object.keys(validated).length === 0) {
        return invalid(res, 'Provide at least one field to update');
    }

    req.body = validated;

    next();
}

// Validate new service
function validateCreateService(req, res, next) {
    return validateService(req, res, next, true);
}

// Validate service update
function validateUpdateService(req, res, next) {
    return validateService(req, res, next, false);
}

module.exports = {
    validateServiceId,
    validateServiceSlug,
    validateCreateService,
    validateUpdateService
};