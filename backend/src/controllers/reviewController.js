const pool = require('../config/db');

const {
    logActivity
} = require('../services/activityLogService');

const {
    queueNotification,
    processNotification
} = require('../services/notificationService');

const {
    parseListQuery,
    buildPagination
} = require('../utils/queryUtils');

// Submit new review (Public)
async function createReview(req, res, next) {
    let client;

    try {
        const {
            reviewer_name,
            service_id,
            rating,
            comment
        } = req.body;

        client = await pool.connect();
        await client.query('BEGIN');

        let serviceName = 'Not specified';

        // Check active service
        if (service_id != null) {
            const service = await client.query(
                `SELECT id, name FROM services
                 WHERE id = $1 AND is_active = TRUE`,
                [service_id]
            );

            if (service.rows.length === 0) {
                await client.query('ROLLBACK');

                return res.status(400).json({
                    success: false,
                    message: 'Invalid or inactive service'
                });
            }

            serviceName = service.rows[0].name;
        }

        // Save review
        const result = await client.query(
            `INSERT INTO reviews (
                reviewer_name,
                service_id,
                rating,
                comment
             )
             VALUES ($1, $2, $3, $4)
             RETURNING id, status, created_at`,
            [
                reviewer_name,
                service_id ?? null,
                rating,
                comment
            ]
        );

        // Save notification inside the same transaction
        const notificationId = await queueNotification(
            'review',
            {
                id: result.rows[0].id,
                reviewer_name,
                service_name: serviceName,
                rating,
                comment,
                created_at: result.rows[0].created_at
            },
            client
        );

        // Confirm review and notification together
        await client.query('COMMIT');

        // Process queued notification in background
        if (notificationId) {
            processNotification(notificationId).catch(error => {
                console.error(
                    'Review notification error:',
                    error.message
                );
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Review submitted successfully. Awaiting approval.',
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

// Get approved reviews (Public)
async function getReviews(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT r.id,
                    r.reviewer_name,
                    r.rating,
                    r.comment,
                    r.created_at,
                    s.name AS service_name
             FROM reviews r
             LEFT JOIN services s ON s.id = r.service_id
             WHERE r.status = 'approved'
             ORDER BY r.created_at DESC, r.id DESC`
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

// Get reviews with search, filters and pagination (Admin)
async function getAdminReviews(req, res, next) {
    try {
        const options = parseListQuery(req.query);

        if (options.error) {
            return res.status(400).json({
                success: false,
                message: options.error
            });
        }

        const { page, limit, offset, search } = options;
        const { status, rating, service_id } = req.query;

        const allowedStatuses = [
            'pending',
            'approved',
            'rejected'
        ];

        // Validate status filter
        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid review status'
            });
        }

        // Validate rating filter
        if (
            rating !== undefined &&
            (
                typeof rating !== 'string' ||
                !/^[1-5]$/.test(rating)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be between 1 and 5'
            });
        }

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

        const conditions = [];
        const values = [];

        // Search by reviewer name, comment or service
        if (search) {
            const escapedSearch = search.replace(
                /[\\%_]/g,
                '\\$&'
            );

            values.push(`%${escapedSearch}%`);

            const index = values.length;

            conditions.push(`
                (
                    r.reviewer_name ILIKE $${index}
                    OR r.comment ILIKE $${index}
                    OR s.name ILIKE $${index}
                )
            `);
        }

        // Status filter
        if (status !== undefined) {
            values.push(status);

            conditions.push(
                `r.status = $${values.length}`
            );
        }

        // Rating filter
        if (rating !== undefined) {
            values.push(Number(rating));

            conditions.push(
                `r.rating = $${values.length}`
            );
        }

        // Service filter
        if (service_id !== undefined) {
            values.push(service_id);

            conditions.push(
                `r.service_id = $${values.length}`
            );
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const baseQuery = `
            FROM reviews r
            LEFT JOIN services s ON s.id = r.service_id
            ${whereClause}
        `;

        const [totalResult, result] = await Promise.all([
            pool.query(
                `SELECT COUNT(*) AS total
                 ${baseQuery}`,
                values
            ),

            pool.query(
                `SELECT r.*,
                        s.name AS service_name
                 ${baseQuery}
                 ORDER BY r.created_at DESC, r.id DESC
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

// Update review status with activity log (Admin)
async function updateReview(req, res, next) {
    let client;

    try {
        const { status } = req.body;

        client = await pool.connect();
        await client.query('BEGIN');

        // Update review status
        const result = await client.query(
            `UPDATE reviews
             SET status = $1::varchar,
                 moderated_at = CASE
                     WHEN $1::varchar = 'pending' THEN NULL
                     ELSE NOW()
                 END
             WHERE id = $2
             RETURNING *`,
            [status, req.params.id]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Review not found'
            });
        }

        // Record review moderation activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'update',
                resourceType: 'review',
                resourceId: result.rows[0].id,
                metadata: {
                    status: result.rows[0].status
                }
            },
            client
        );

        // Confirm review update and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Review status updated successfully',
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

// Delete review with activity log (Admin)
async function deleteReview(req, res, next) {
    let client;

    try {
        client = await pool.connect();
        await client.query('BEGIN');

        // Delete review
        const result = await client.query(
            `DELETE FROM reviews
             WHERE id = $1
             RETURNING id, status`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Review not found'
            });
        }

        // Record review deletion activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'delete',
                resourceType: 'review',
                resourceId: result.rows[0].id,
                metadata: {
                    previous_status: result.rows[0].status
                }
            },
            client
        );

        // Confirm review deletion and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Review deleted successfully'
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
    createReview,
    getReviews,
    getAdminReviews,
    updateReview,
    deleteReview
};