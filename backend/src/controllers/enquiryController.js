const pool = require('../config/db');

const {
    queueNotification,
    processNotification
} = require('../services/notificationService');

const {
    parseListQuery,
    buildPagination
} = require('../utils/queryUtils');

// Create a new enquiry
async function createEnquiry(req, res, next) {
    let client;

    try {
        const {
            full_name,
            phone,
            email,
            service_id,
            message,
            service_location,
            preferred_date
        } = req.body;

        client = await pool.connect();
        await client.query('BEGIN');

        // Check active service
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

        // Prevent concurrent duplicate customer creation
        await client.query(
            'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
            [phone]
        );

        // Check existing customer
        let customer = await client.query(
            `SELECT id FROM customers
             WHERE phone = $1
             ORDER BY id
             LIMIT 1`,
            [phone]
        );

        // Create customer if not found
        if (customer.rows.length === 0) {
            customer = await client.query(
                `INSERT INTO customers (full_name, phone, email)
                 VALUES ($1, $2, $3)
                 RETURNING id`,
                [full_name, phone, email || null]
            );
        }

        // Save enquiry
        const enquiry = await client.query(
            `INSERT INTO enquiries (
                customer_id,
                service_id,
                message,
                service_location,
                preferred_date
             )
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, status, created_at`,
            [
                customer.rows[0].id,
                service_id,
                message,
                service_location || null,
                preferred_date || null
            ]
        );

        // Save notification inside the same transaction
        const notificationId = await queueNotification(
            'enquiry',
            {
                id: enquiry.rows[0].id,
                full_name,
                phone,
                service_name: service.rows[0].name,
                message,
                service_location,
                preferred_date,
                created_at: enquiry.rows[0].created_at
            },
            client
        );

        // Confirm enquiry and notification together
        await client.query('COMMIT');

        // Process queued notification in background
        if (notificationId) {
            processNotification(notificationId).catch(error => {
                console.error(
                    'Enquiry notification error:',
                    error.message
                );
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Enquiry submitted successfully',
            data: enquiry.rows[0]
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

// Validate filter date
function isValidFilterDate(value) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        value.startsWith('0000')
    ) {
        return false;
    }

    const date = new Date(value);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

// Get enquiries with search, filters and pagination
async function getEnquiries(req, res, next) {
    try {
        const options = parseListQuery(req.query);

        if (options.error) {
            return res.status(400).json({
                success: false,
                message: options.error
            });
        }

        const { page, limit, offset, search } = options;
        const { status, service_id, from, to } = req.query;

        const allowedStatuses = [
            'new',
            'contacted',
            'confirmed',
            'completed',
            'cancelled'
        ];

        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid enquiry status'
            });
        }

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

        if (
            (from !== undefined && !isValidFilterDate(from)) ||
            (to !== undefined && !isValidFilterDate(to)) ||
            (from && to && from > to)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid date range'
            });
        }

        const conditions = [];
        const values = [];

        // Search by customer name, phone or service
        if (search) {
            const escapedSearch = search.replace(
                /[\\%_]/g,
                '\\$&'
            );

            values.push(`%${escapedSearch}%`);

            const index = values.length;

            conditions.push(`
                (
                    c.full_name ILIKE $${index}
                    OR c.phone ILIKE $${index}
                    OR s.name ILIKE $${index}
                )
            `);
        }

        // Status filter
        if (status !== undefined) {
            values.push(status);
            conditions.push(
                `e.status = $${values.length}`
            );
        }

        // Service filter
        if (service_id !== undefined) {
            values.push(service_id);
            conditions.push(
                `e.service_id = $${values.length}`
            );
        }

        // Start date filter (IST)
        if (from) {
            values.push(from);

            conditions.push(`
                e.created_at >= (
                    $${values.length}::date::timestamp
                    AT TIME ZONE 'Asia/Kolkata'
                )
            `);
        }

        // End date filter (IST)
        if (to) {
            values.push(to);

            conditions.push(`
                e.created_at < (
                    ($${values.length}::date + 1)::timestamp
                    AT TIME ZONE 'Asia/Kolkata'
                )
            `);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const baseQuery = `
            FROM enquiries e
            JOIN customers c ON c.id = e.customer_id
            JOIN services s ON s.id = e.service_id
            ${whereClause}
        `;

        const [totalResult, result] = await Promise.all([
            pool.query(
                `SELECT COUNT(*) AS total
                 ${baseQuery}`,
                values
            ),

            pool.query(
                `SELECT e.*, e.preferred_date::text AS preferred_date_text,
                        c.full_name,
                        c.phone,
                        c.email,
                        s.name AS service_name
                 ${baseQuery}
                 ORDER BY e.created_at DESC, e.id DESC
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

// Get a single enquiry
async function getEnquiryById(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT e.*, e.preferred_date::text AS preferred_date_text,
                    (SELECT b.id FROM bookings b WHERE b.enquiry_id = e.id ORDER BY b.id LIMIT 1) AS linked_booking_id,
                    c.full_name,
                    c.phone,
                    c.email,
                    s.name AS service_name
             FROM enquiries e
             JOIN customers c ON c.id = e.customer_id
             JOIN services s ON s.id = e.service_id
             WHERE e.id = $1`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Enquiry not found'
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

// Update enquiry status and admin notes
async function updateEnquiry(req, res, next) {
    try {
        const { status, admin_notes } = req.body;

        const result = await pool.query(
            `UPDATE enquiries
             SET status = COALESCE($1, status),
                 admin_notes = CASE
                     WHEN $2::boolean THEN $3
                     ELSE admin_notes
                 END
             WHERE id = $4
             RETURNING *`,
            [
                status ?? null,
                admin_notes !== undefined,
                admin_notes ?? null,
                req.params.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Enquiry not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Enquiry updated successfully',
            data: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    createEnquiry,
    getEnquiries,
    getEnquiryById,
    updateEnquiry
};