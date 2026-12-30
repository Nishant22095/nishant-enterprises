// Allowed business settings fields
const allowedFields = [
    'business_name',
    'tagline',
    'phone',
    'alternate_phone',
    'whatsapp_number',
    'email',
    'address',
    'opening_hours',
    'website_url',
    'google_maps_url',
    'social_links'
];

// Text field limits
const textLimits = {
    business_name: 150,
    tagline: 255,
    address: 1000,
    opening_hours: 500
};

// Supported social media platforms
const socialPlatforms = {
    facebook: ['facebook.com'],
    instagram: ['instagram.com'],
    youtube: ['youtube.com', 'youtu.be'],
    linkedin: ['linkedin.com'],
    twitter: ['twitter.com', 'x.com']
};

// Validate HTTPS URLs
function isValidUrl(value, domains = null) {
    try {
        if (typeof value !== 'string' || value.length > 2048) {
            return false;
        }

        const url = new URL(value);

        if (
            url.protocol !== 'https:' ||
            url.username ||
            url.password
        ) {
            return false;
        }

        if (domains) {
            return domains.some(domain =>
                url.hostname === domain ||
                url.hostname.endsWith(`.${domain}`)
            );
        }

        return true;

    } catch {
        return false;
    }
}

// Validate business settings
function validateBusinessSettings(req, res, next) {
    const body = req.body;

    function reject(message) {
        return res.status(400).json({
            success: false,
            message
        });
    }

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        return reject('Invalid request body');
    }

    const fields = Object.keys(body);

    if (fields.length === 0) {
        return reject('At least one field is required');
    }

    const validated = {};

    for (const field of fields) {
        if (!allowedFields.includes(field)) {
            return reject(`Unknown field: ${field}`);
        }

        let value = body[field];

        // Validate social media links
        if (field === 'social_links') {
            if (
                !value ||
                typeof value !== 'object' ||
                Array.isArray(value)
            ) {
                return reject('Social links must be an object');
            }

            const links = {};

            for (const [platform, link] of Object.entries(value)) {
                if (!Object.hasOwn(socialPlatforms, platform)) {
                    return reject(
                        `Unsupported platform: ${platform}`
                    );
                }

                if (typeof link !== 'string') {
                    return reject(`Invalid ${platform} URL`);
                }

                const cleanLink = link.trim();

                if (cleanLink === '') {
                    continue;
                }

                if (!isValidUrl(
                    cleanLink,
                    socialPlatforms[platform]
                )) {
                    return reject(`Invalid ${platform} URL`);
                }

                links[platform] = cleanLink;
            }

            validated.social_links = links;
            continue;
        }

        // Allow clearing optional fields
        if (
            value === null ||
            (typeof value === 'string' && value.trim() === '')
        ) {
            if (field === 'business_name') {
                return reject('Business name is required');
            }

            validated[field] = null;
            continue;
        }

        if (typeof value !== 'string') {
            return reject(`${field} must be a string`);
        }

        value = value.trim();

        // Validate text length
        if (Object.hasOwn(textLimits, field)) {
            if (value.length > textLimits[field]) {
                return reject(
                    `${field} exceeds maximum length`
                );
            }
        }

        // Validate Indian mobile numbers
        if (
            ['phone', 'alternate_phone', 'whatsapp_number']
                .includes(field)
        ) {
            if (!/^(?:\+91)?[6-9]\d{9}$/.test(value)) {
                return reject(
                    `Enter a valid mobile number for ${field}`
                );
            }
        }

        // Validate email
        if (field === 'email') {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (
                value.length > 255 ||
                !emailPattern.test(value)
            ) {
                return reject('Enter a valid email address');
            }
        }

        // Validate website URL
        if (field === 'website_url') {
            if (!isValidUrl(value)) {
                return reject('Invalid website URL');
            }
        }

        // Validate Google Maps URL
        if (field === 'google_maps_url') {
            if (!isValidUrl(value, [
                'google.com',
                'google.co.in',
                'maps.app.goo.gl',
                'goo.gl'
            ])) {
                return reject('Invalid Google Maps URL');
            }
        }

        validated[field] = value;
    }

    req.validatedSettings = validated;

    next();
}

module.exports = {
    validateBusinessSettings
};