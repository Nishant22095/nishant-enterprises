const pool = require('../config/db');

const {
    logActivity
} = require('../services/activityLogService');

// Fields allowed for business settings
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

const publicColumns = allowedFields.join(', ');

// Get public business settings
async function getBusinessSettings(req, res, next) {
    try {
        const result = await pool.query(`
            SELECT ${publicColumns}
            FROM business_settings
            WHERE id = 1
        `);

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Business settings not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
}

// Update business settings with activity log
async function updateBusinessSettings(req, res, next) {
    let client;

    try {
        const settings = req.validatedSettings;

        const updates = [];
        const values = [];
        const updatedFields = [];

        for (const field of allowedFields) {
            if (Object.hasOwn(settings, field)) {
                values.push(settings[field]);

                updates.push(
                    `${field} = $${values.length}`
                );

                updatedFields.push(field);
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }

        client = await pool.connect();
        await client.query('BEGIN');

        // Update business settings
        const result = await client.query(
            `UPDATE business_settings
             SET ${updates.join(', ')}
             WHERE id = 1
             RETURNING ${publicColumns}`,
            values
        );

        if (result.rowCount === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Business settings not found'
            });
        }

        // Record business settings update activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'update',
                resourceType: 'business_settings',
                resourceId: 1,
                metadata: {
                    updated_fields: updatedFields
                }
            },
            client
        );

        // Confirm settings update and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Business settings updated successfully',
            data: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK').catch(() => {});
        }

        next(error);

    } finally {
        if (client) client.release();
    }
}

module.exports = {
    getBusinessSettings,
    updateBusinessSettings
};