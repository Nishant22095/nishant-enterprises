const pool = require('../config/db');

const {
    logActivity
} = require('../services/activityLogService');

const {
    uploadImage,
    deleteImage
} = require('../services/cloudinaryService');

const {
    parseListQuery,
    buildPagination
} = require('../utils/queryUtils');

// Public gallery
async function getGallery(req, res, next) {
    try {
        const result = await pool.query(`
            SELECT
                g.id,
                g.service_id,
                s.name AS service_name,
                s.slug AS service_slug,
                g.title,
                g.alt_text,
                g.description,
                g.image_url,
                g.is_featured,
                g.is_main_cover,
                g.is_work_cover,
                g.recent_work_order,
                g.sort_order
            FROM gallery g
            JOIN services s ON s.id = g.service_id
            WHERE g.is_active = TRUE
              AND s.is_active = TRUE
            ORDER BY g.sort_order ASC, g.id ASC
        `);

        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        next(error);
    }
}

// Admin gallery with filters and pagination
async function getAdminGallery(req, res, next) {
    try {
        const options = parseListQuery(req.query);

        if (options.error) {
            return res.status(400).json({
                success: false,
                message: options.error
            });
        }

        const { page, limit, offset } = options;

        const {
            service_id,
            is_active,
            is_featured
        } = req.query;

        // Validate service ID
        if (
            service_id !== undefined &&
            (
                typeof service_id !== 'string' ||
                !/^[1-9]\d{0,18}$/.test(service_id) ||
                BigInt(service_id) > 9223372036854775807n
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid service ID'
            });
        }

        // Validate active filter
        if (
            is_active !== undefined &&
            !['true', 'false'].includes(is_active)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid active filter'
            });
        }

        // Validate featured filter
        if (
            is_featured !== undefined &&
            !['true', 'false'].includes(is_featured)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid featured filter'
            });
        }

        const conditions = [];
        const values = [];

        // Service filter
        if (service_id !== undefined) {
            values.push(service_id);

            conditions.push(
                `g.service_id = $${values.length}`
            );
        }

        // Active filter
        if (is_active !== undefined) {
            values.push(is_active === 'true');

            conditions.push(
                `g.is_active = $${values.length}`
            );
        }

        // Featured filter
        if (is_featured !== undefined) {
            values.push(is_featured === 'true');

            conditions.push(
                `g.is_featured = $${values.length}`
            );
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const baseQuery = `
            FROM gallery g
            JOIN services s ON s.id = g.service_id
            ${whereClause}
        `;

        const [totalResult, result] = await Promise.all([
            pool.query(
                `SELECT COUNT(*) AS total
                 ${baseQuery}`,
                values
            ),

            pool.query(
                `SELECT
                    g.*,
                    s.name AS service_name,
                    s.slug AS service_slug
                 ${baseQuery}
                 ORDER BY g.service_id, g.sort_order, g.id
                 LIMIT $${values.length + 1}
                 OFFSET $${values.length + 2}`,
                [...values, limit, offset]
            )
        ]);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            pagination: buildPagination(
                totalResult.rows[0].total,
                page,
                limit
            ),
            data: result.rows
        });

    } catch (error) {
        next(error);
    }
}

// Upload new image with activity log
async function createGalleryImage(req, res, next) {
    let uploadedImage;
    let client;
    let commitStarted = false;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Image file is required'
            });
        }

        const {
            service_id,
            title,
            alt_text,
            description,
            is_featured,
            is_active,
            sort_order
        } = req.body;

        // Check active service
        const service = await pool.query(`
            SELECT id FROM services
            WHERE id = $1 AND is_active = TRUE
        `, [service_id]);

        if (!service.rows.length) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or inactive service'
            });
        }

        // Upload image to Cloudinary
        uploadedImage = await uploadImage(req.file.buffer);

        client = await pool.connect();
        await client.query('BEGIN');

        // Save image details
        const result = await client.query(`
            INSERT INTO gallery (
                service_id,
                title,
                alt_text,
                description,
                image_url,
                public_id,
                storage_provider,
                is_featured,
                is_active,
                sort_order
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                'cloudinary', $7, $8, COALESCE($9::integer,
                    (SELECT LEAST(COALESCE(MAX(sort_order)::bigint, -1) + 1, 2147483647)::integer
                     FROM gallery WHERE service_id = $1))
            )
            RETURNING *
        `, [
            service_id,
            title ?? null,
            alt_text,
            description ?? null,
            uploadedImage.image_url,
            uploadedImage.public_id,
            is_featured ?? false,
            is_active ?? true,
            sort_order ?? null
        ]);

        // Record image upload activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'create',
                resourceType: 'gallery',
                resourceId: result.rows[0].id,
                metadata: {
                    service_id: result.rows[0].service_id,
                    is_featured: result.rows[0].is_featured,
                    is_active: result.rows[0].is_active
                }
            },
            client
        );

        // Confirm image record and activity log together
        commitStarted = true;
        await client.query('COMMIT');

        uploadedImage = null;

        return res.status(201).json({
            success: true,
            message: 'Image uploaded successfully',
            data: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK').catch(() => {});
        }

        // Clean up uploaded image if transaction failed
        // before the commit was attempted
        if (uploadedImage && !commitStarted) {
            try {
                await deleteImage(uploadedImage.public_id);
            } catch (cleanupError) {
                console.error('Cloudinary cleanup failed');
            }
        }

        // Preserve image if commit outcome is uncertain
        if (uploadedImage && commitStarted) {
            console.error(
                'Gallery commit outcome uncertain:',
                uploadedImage.public_id
            );
        }

        next(error);

    } finally {
        if (client) client.release();
    }
}

// Update image details with activity log
async function updateGalleryImage(req, res, next) {
    let client;

    try {
        const allowedFields = [
            'service_id',
            'title',
            'alt_text',
            'description',
            'is_featured',
            'is_active',
            'sort_order'
        ];

        if (req.body.service_id !== undefined) {
            const service = await pool.query(`
                SELECT id FROM services
                WHERE id = $1 AND is_active = TRUE
            `, [req.body.service_id]);

            if (!service.rows.length) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid or inactive service'
                });
            }
        }

        const fields = [];
        const values = [];
        const updatedFields = [];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                values.push(req.body[field]);
                fields.push(`${field} = $${values.length}`);
                updatedFields.push(field);
            }
        }

        if (!fields.length) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }

        values.push(req.params.id);

        client = await pool.connect();
        await client.query('BEGIN');

        const locked = await client.query(
            'SELECT service_id, is_main_cover, is_work_cover, recent_work_order FROM gallery WHERE id = $1 FOR UPDATE',
            [req.params.id]
        );
        const previous = locked.rows[0];
        if (previous && (previous.is_main_cover || previous.is_work_cover || previous.recent_work_order !== null) &&
            (req.body.is_active === false || (req.body.service_id !== undefined &&
                String(req.body.service_id) !== String(previous.service_id)))) {
            await client.query('ROLLBACK');
            return res.status(409).json({ success: false, message: 'Replace or unselect this photo before hiding or moving it' });
        }
        // Update image details
        const result = await client.query(`
            UPDATE gallery
            SET ${fields.join(', ')}
            WHERE id = $${values.length}
            RETURNING *
        `, values);

        if (!result.rows.length) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Image not found'
            });
        }

        // Prepare activity metadata
        const metadata = {
            updated_fields: updatedFields
        };

        if (req.body.service_id !== undefined) {
            metadata.service_id = result.rows[0].service_id;
        }

        if (req.body.is_active !== undefined) {
            metadata.is_active = result.rows[0].is_active;
        }

        if (req.body.is_featured !== undefined) {
            metadata.is_featured = result.rows[0].is_featured;
        }

        if (req.body.sort_order !== undefined) {
            metadata.sort_order = result.rows[0].sort_order;
        }

        // Record image update activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'update',
                resourceType: 'gallery',
                resourceId: result.rows[0].id,
                metadata
            },
            client
        );

        // Confirm image update and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Image updated successfully',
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

// Delete image with activity log
async function deleteGalleryImage(req, res, next) {
    let client;

    try {
        client = await pool.connect();
        await client.query('BEGIN');

        const selected = await client.query(
            'SELECT is_main_cover, is_work_cover, recent_work_order FROM gallery WHERE id = $1 FOR UPDATE',
            [req.params.id]
        );
        const previous = selected.rows[0];
        if (previous && (previous.is_main_cover || previous.is_work_cover || previous.recent_work_order !== null)) {
            await client.query('ROLLBACK');
            return res.status(409).json({ success: false, message: 'Replace or unselect this photo before deleting it' });
        }
        // Hide image before deleting from storage
        const result = await client.query(`
            UPDATE gallery
            SET is_active = FALSE
            WHERE id = $1
            RETURNING
                id,
                service_id,
                public_id,
                storage_provider
        `, [req.params.id]);

        if (!result.rows.length) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Image not found'
            });
        }

        const image = result.rows[0];

        // Record image hiding activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'hide_for_deletion',
                resourceType: 'gallery',
                resourceId: image.id,
                metadata: {
                    service_id: image.service_id
                }
            },
            client
        );

        await client.query('COMMIT');

        client.release();
        client = null;

        // Delete image from Cloudinary
        if (image.storage_provider === 'cloudinary') {
            try {
                const deleted = await deleteImage(
                    image.public_id
                );

                if (!['ok', 'not found'].includes(deleted.result)) {
                    throw new Error('Storage deletion failed');
                }

            } catch (storageError) {
                return res.status(502).json({
                    success: false,
                    message: 'Image hidden but storage deletion failed. Retry deletion.'
                });
            }
        }

        client = await pool.connect();
        await client.query('BEGIN');

        // Delete image record
        const deletedRecord = await client.query(`
            DELETE FROM gallery
            WHERE id = $1
            RETURNING id
        `, [image.id]);

        if (deletedRecord.rows.length > 0) {
            // Record successful image deletion
            await logActivity(
                {
                    adminId: req.admin.id,
                    action: 'delete',
                    resourceType: 'gallery',
                    resourceId: image.id,
                    metadata: {
                        service_id: image.service_id,
                        storage_provider: image.storage_provider
                    }
                },
                client
            );
        }

        // Confirm database deletion and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Image deleted successfully'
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
    getGallery,
    getAdminGallery,
    createGalleryImage,
    updateGalleryImage,
    deleteGalleryImage
};
