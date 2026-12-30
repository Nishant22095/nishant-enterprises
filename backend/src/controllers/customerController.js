const pool = require('../config/db');

const {
    logActivity
} = require('../services/activityLogService');

const {
    parseListQuery,
    buildPagination
} = require('../utils/queryUtils');

// Get customers with search and pagination
async function getCustomers(req, res, next) {
    try {
        const options = parseListQuery(req.query);

        if (options.error) {
            return res.status(400).json({
                success: false,
                message: options.error
            });
        }

        const { page, limit, offset, search } = options;

        const values = [];
        let whereClause = '';

        // Search by customer name, phone or email
        if (search) {
            const escapedSearch = search.replace(
                /[\\%_]/g,
                '\\$&'
            );

            values.push(`%${escapedSearch}%`);

            whereClause = `
                WHERE (
                    full_name ILIKE $1
                    OR phone ILIKE $1
                    OR email ILIKE $1
                )
            `;
        }

        const [totalResult, result] = await Promise.all([
            pool.query(
                `SELECT COUNT(*) AS total
                 FROM customers
                 ${whereClause}`,
                values
            ),

            pool.query(
                `SELECT *
                 FROM customers
                 ${whereClause}
                 ORDER BY created_at DESC, id DESC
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

// Get customer details with enquiry and booking history
async function getCustomerById(req, res, next) {
    try {
        const { id } = req.params;

        const customer = await pool.query(
            'SELECT * FROM customers WHERE id = $1',
            [id]
        );

        if (customer.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        const [enquiries, bookings] = await Promise.all([
            pool.query(
                `SELECT e.*, e.preferred_date::text AS preferred_date_text, s.name AS service_name
                 FROM enquiries e
                 JOIN services s ON s.id = e.service_id
                 WHERE e.customer_id = $1
                 ORDER BY e.created_at DESC`,
                [id]
            ),

            pool.query(
                `SELECT b.*, b.booking_date::text AS booking_date_text, s.name AS service_name
                 FROM bookings b
                 JOIN services s ON s.id = b.service_id
                 WHERE b.customer_id = $1
                 ORDER BY b.created_at DESC`,
                [id]
            )
        ]);

        return res.status(200).json({
            success: true,
            data: {
                customer: customer.rows[0],
                enquiries: enquiries.rows,
                bookings: bookings.rows
            }
        });

    } catch (error) {
        next(error);
    }
}

// Update customer details with activity log
async function updateCustomer(req, res, next) {
    let client;

    try {
        const { id } = req.params;
        const { full_name, phone, email, address } = req.body;

        client = await pool.connect();
        await client.query('BEGIN');

        // Prevent duplicate mobile numbers
        if (phone !== undefined) {
            await client.query(
                'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
                [phone]
            );

            const existing = await client.query(
                `SELECT id FROM customers
                 WHERE phone = $1 AND id <> $2`,
                [phone, id]
            );

            if (existing.rows.length > 0) {
                await client.query('ROLLBACK');

                return res.status(409).json({
                    success: false,
                    message: 'Mobile number already exists'
                });
            }
        }

        // Update customer details
        const result = await client.query(
            `UPDATE customers
             SET full_name = COALESCE($1, full_name),
                 phone = COALESCE($2, phone),
                 email = CASE
                     WHEN $3::boolean THEN $4
                     ELSE email
                 END,
                 address = CASE
                     WHEN $5::boolean THEN $6
                     ELSE address
                 END
             WHERE id = $7
             RETURNING *`,
            [
                full_name ?? null,
                phone ?? null,
                email !== undefined,
                email ?? null,
                address !== undefined,
                address ?? null,
                id
            ]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        // Identify fields included in the update
        const updatedFields = [
            'full_name',
            'phone',
            'email',
            'address'
        ].filter(field => req.body[field] !== undefined);

        // Record admin activity without personal information
        await logActivity(
            {
                adminId: req.admin.id,
                action: 'update',
                resourceType: 'customer',
                resourceId: result.rows[0].id,
                metadata: {
                    updated_fields: updatedFields
                }
            },
            client
        );

        // Confirm customer update and activity log together
        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Customer updated successfully',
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
    getCustomers,
    getCustomerById,
    updateCustomer
};