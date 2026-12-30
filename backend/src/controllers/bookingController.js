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

// Create direct booking
async function createBooking(req, res, next) {
    let client;

    try {
        const {
            full_name,
            phone,
            email,
            service_id,
            booking_date,
            service_location,
            requirement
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

        // Save booking request
        const booking = await client.query(
            `INSERT INTO bookings (
                customer_id,
                service_id,
                booking_date,
                service_location,
                requirement
             )
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, status, created_at`,
            [
                customer.rows[0].id,
                service_id,
                booking_date || null,
                service_location || null,
                requirement || null
            ]
        );

        // Save notification inside the same transaction
        const notificationId = await queueNotification(
            'booking',
            {
                id: booking.rows[0].id,
                full_name,
                phone,
                service_name: service.rows[0].name,
                booking_date,
                service_location,
                requirement,
                created_at: booking.rows[0].created_at
            },
            client
        );

        // Confirm booking and notification together
        await client.query('COMMIT');

        // Process queued notification in background
        if (notificationId) {
            processNotification(notificationId).catch(error => {
                console.error(
                    'Booking notification error:',
                    error.message
                );
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Booking request submitted successfully',
            data: booking.rows[0]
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

// Convert enquiry into booking
async function createBookingFromEnquiry(req, res, next) {
    let client;

    try {
        const { id } = req.params;

        client = await pool.connect();
        await client.query('BEGIN');

        const enquiry = await client.query(
            `SELECT * FROM enquiries
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (enquiry.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Enquiry not found'
            });
        }

        // Prevent duplicate booking
        const existing = await client.query(
            'SELECT id FROM bookings WHERE enquiry_id = $1',
            [id]
        );

        if (existing.rows.length > 0) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                success: false,
                message: 'Booking already exists for this enquiry'
            });
        }

        const data = enquiry.rows[0];

        if (['cancelled', 'completed'].includes(data.status)) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                success: false,
                message: 'This enquiry cannot be converted into a booking'
            });
        }

        // Create booking from enquiry
        const booking = await client.query(
            `INSERT INTO bookings (
                enquiry_id,
                customer_id,
                service_id,
                booking_date,
                service_location,
                requirement
             )
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                data.id,
                data.customer_id,
                data.service_id,
                data.preferred_date,
                data.service_location,
                data.message
            ]
        );

        // Update enquiry status
        await client.query(
            `UPDATE enquiries
             SET status = 'confirmed'
             WHERE id = $1`,
            [id]
        );

        // Record enquiry conversion activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'convert_enquiry',
                resourceType: 'booking',
                resourceId: booking.rows[0].id,
                metadata: {
                    enquiry_id: data.id,
                    enquiry_status: 'confirmed',
                    booking_status: booking.rows[0].status
                }
            },
            client
        );

        // Confirm booking, enquiry and activity log together
        await client.query('COMMIT');

        // No additional email for admin conversion
        return res.status(201).json({
            success: true,
            message: 'Enquiry converted into booking successfully',
            data: booking.rows[0]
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

// Validate booking filter date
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

// Get bookings with search, filters and pagination
async function getBookings(req, res, next) {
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
            'pending',
            'confirmed',
            'in_progress',
            'completed',
            'cancelled'
        ];

        // Validate status filter
        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid booking status'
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

        // Validate date range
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
                `b.status = $${values.length}`
            );
        }

        // Service filter
        if (service_id !== undefined) {
            values.push(service_id);

            conditions.push(
                `b.service_id = $${values.length}`
            );
        }

        // Booking start date filter
        if (from) {
            values.push(from);

            conditions.push(
                `b.booking_date >= $${values.length}::date`
            );
        }

        // Booking end date filter
        if (to) {
            values.push(to);

            conditions.push(
                `b.booking_date <= $${values.length}::date`
            );
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const baseQuery = `
            FROM bookings b
            JOIN customers c ON c.id = b.customer_id
            JOIN services s ON s.id = b.service_id
            ${whereClause}
        `;

        const [totalResult, result] = await Promise.all([
            pool.query(
                `SELECT COUNT(*) AS total
                 ${baseQuery}`,
                values
            ),

            pool.query(
                `SELECT b.*, b.booking_date::text AS booking_date_text,
                        c.full_name,
                        c.phone,
                        c.email,
                        s.name AS service_name
                 ${baseQuery}
                 ORDER BY b.created_at DESC, b.id DESC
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

// Get single booking
async function getBookingById(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT b.*, b.booking_date::text AS booking_date_text,
                    c.full_name,
                    c.phone,
                    c.email,
                    s.name AS service_name
             FROM bookings b
             JOIN customers c ON c.id = b.customer_id
             JOIN services s ON s.id = b.service_id
             WHERE b.id = $1`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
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

// Update booking details and status with activity log
async function updateBooking(req, res, next) {
    let client;

    try {
        const allowedFields = [
            'status',
            'booking_date',
            'service_location',
            'requirement',
            'admin_notes'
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

        const values = fields.map(field => req.body[field]);

        const updates = fields.map(
            (field, index) => `${field} = $${index + 1}`
        );

        values.push(req.params.id);

        client = await pool.connect();
        await client.query('BEGIN');

        // Update booking
        const result = await client.query(
            `UPDATE bookings
             SET ${updates.join(', ')}
             WHERE id = $${values.length}
             RETURNING *`,
            values
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Prepare activity metadata
        const metadata = {
            updated_fields: fields
        };

        if (req.body.status !== undefined) {
            metadata.status = result.rows[0].status;
        }

        // Record admin activity
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'update',
                resourceType: 'booking',
                resourceId: result.rows[0].id,
                metadata
            },
            client
        );

        // Confirm booking update and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Booking updated successfully',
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
    createBooking,
    createBookingFromEnquiry,
    getBookings,
    getBookingById,
    updateBooking
};