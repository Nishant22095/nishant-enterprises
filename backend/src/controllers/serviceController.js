const pool = require('../config/db');

const {
    logActivity
} = require('../services/activityLogService');

// Get all active services (Public)
async function getServices(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT id, name, slug, description
             FROM services
             WHERE is_active = TRUE
             ORDER BY id ASC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        next(error);
    }
}

// Get individual active service (Public)
async function getServiceBySlug(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT id, name, slug, description
             FROM services
             WHERE slug = $1 AND is_active = TRUE`,
            [req.params.slug]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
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

// Get all services (Admin)
async function getAdminServices(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT * FROM services
             ORDER BY id ASC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        next(error);
    }
}

// Create new service with activity log (Admin)
async function createService(req, res, next) {
    let client;

    try {
        const {
            name,
            slug,
            description,
            is_active
        } = req.body;

        client = await pool.connect();
        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO services (
                name,
                slug,
                description,
                is_active
             )
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (slug) DO NOTHING
             RETURNING *`,
            [
                name,
                slug,
                description ?? null,
                is_active ?? true
            ]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                success: false,
                message: 'Service slug already exists'
            });
        }

        // Record service creation activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'create',
                resourceType: 'service',
                resourceId: result.rows[0].id,
                metadata: {
                    name: result.rows[0].name,
                    slug: result.rows[0].slug,
                    is_active: result.rows[0].is_active
                }
            },
            client
        );

        // Confirm service creation and activity log together
        await client.query('COMMIT');

        return res.status(201).json({
            success: true,
            message: 'Service created successfully',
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

// Update existing service with activity log (Admin)
async function updateService(req, res, next) {
    let client;

    try {
        const allowedFields = [
            'name',
            'description',
            'is_active'
        ];

        const fields = allowedFields.filter(
            field => req.body[field] !== undefined
        );

        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one field to update'
            });
        }

        const values = fields.map(
            field => req.body[field]
        );

        const updates = fields.map(
            (field, index) => `${field} = $${index + 1}`
        );

        values.push(req.params.id);

        client = await pool.connect();
        await client.query('BEGIN');

        const result = await client.query(
            `UPDATE services
             SET ${updates.join(', ')}
             WHERE id = $${values.length}
             RETURNING *`,
            values
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        // Prepare activity metadata
        const metadata = {
            updated_fields: fields
        };

        if (req.body.name !== undefined) {
            metadata.name = result.rows[0].name;
        }

        if (req.body.is_active !== undefined) {
            metadata.is_active = result.rows[0].is_active;
        }

        // Record service update activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'update',
                resourceType: 'service',
                resourceId: result.rows[0].id,
                metadata
            },
            client
        );

        // Confirm service update and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Service updated successfully',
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
    getServices,
    getServiceBySlug,
    getAdminServices,
    createService,
    updateService
};