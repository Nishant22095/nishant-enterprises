const pool = require('../config/db');

const {
    logActivity
} = require('../services/activityLogService');

const { sendCsv } = require('../utils/csvUtils');

// Maximum records per CSV export
const MAX_EXPORT_RECORDS = 10000;

// Common export function with activity log
async function exportRecords(
    req,
    res,
    filename,
    resourceType,
    columns,
    query
) {
    const result = await pool.query(
        `${query} LIMIT $1`,
        [MAX_EXPORT_RECORDS + 1]
    );

    if (result.rows.length > MAX_EXPORT_RECORDS) {
        return res.status(400).json({
            success: false,
            message: 'Export exceeds maximum record limit'
        });
    }

    // Record CSV export activity
    await logActivity({
        adminId: req.admin.id,
        action: 'export',
        resourceType,
        resourceId: null,
        metadata: {
            format: 'csv',
            record_count: result.rows.length
        }
    });

    // Send CSV response
    return sendCsv(
        res,
        filename,
        columns,
        result.rows
    );
}

// Export enquiries
async function exportEnquiries(req, res, next) {
    try {
        const columns = [
            { key: 'id', label: 'Enquiry ID' },
            { key: 'full_name', label: 'Customer Name' },
            { key: 'phone', label: 'Mobile Number' },
            { key: 'email', label: 'Email' },
            { key: 'service_name', label: 'Service' },
            { key: 'message', label: 'Message' },
            { key: 'service_location', label: 'Location' },
            { key: 'preferred_date', label: 'Preferred Date' },
            { key: 'status', label: 'Status' },
            { key: 'admin_notes', label: 'Admin Notes' },
            { key: 'created_at', label: 'Created At (IST)' }
        ];

        return await exportRecords(
            req,
            res,
            'enquiries.csv',
            'enquiry',
            columns,
            `SELECT
                e.id,
                c.full_name,
                c.phone,
                c.email,
                s.name AS service_name,
                e.message,
                e.service_location,
                e.preferred_date::text AS preferred_date,
                e.status,
                e.admin_notes,
                TO_CHAR(
                    e.created_at AT TIME ZONE 'Asia/Kolkata',
                    'YYYY-MM-DD HH24:MI:SS'
                ) AS created_at
             FROM enquiries e
             JOIN customers c ON c.id = e.customer_id
             JOIN services s ON s.id = e.service_id
             ORDER BY e.created_at DESC, e.id DESC`
        );

    } catch (error) {
        next(error);
    }
}

// Export bookings
async function exportBookings(req, res, next) {
    try {
        const columns = [
            { key: 'id', label: 'Booking ID' },
            { key: 'enquiry_id', label: 'Enquiry ID' },
            { key: 'full_name', label: 'Customer Name' },
            { key: 'phone', label: 'Mobile Number' },
            { key: 'email', label: 'Email' },
            { key: 'service_name', label: 'Service' },
            { key: 'booking_date', label: 'Booking Date' },
            { key: 'service_location', label: 'Location' },
            { key: 'requirement', label: 'Requirement' },
            { key: 'status', label: 'Status' },
            { key: 'admin_notes', label: 'Admin Notes' },
            { key: 'created_at', label: 'Created At (IST)' }
        ];

        return await exportRecords(
            req,
            res,
            'bookings.csv',
            'booking',
            columns,
            `SELECT
                b.id,
                b.enquiry_id,
                c.full_name,
                c.phone,
                c.email,
                s.name AS service_name,
                b.booking_date::text AS booking_date,
                b.service_location,
                b.requirement,
                b.status,
                b.admin_notes,
                TO_CHAR(
                    b.created_at AT TIME ZONE 'Asia/Kolkata',
                    'YYYY-MM-DD HH24:MI:SS'
                ) AS created_at
             FROM bookings b
             JOIN customers c ON c.id = b.customer_id
             JOIN services s ON s.id = b.service_id
             ORDER BY b.created_at DESC, b.id DESC`
        );

    } catch (error) {
        next(error);
    }
}

// Export customers
async function exportCustomers(req, res, next) {
    try {
        const columns = [
            { key: 'id', label: 'Customer ID' },
            { key: 'full_name', label: 'Customer Name' },
            { key: 'phone', label: 'Mobile Number' },
            { key: 'email', label: 'Email' },
            { key: 'address', label: 'Address' },
            { key: 'created_at', label: 'Created At (IST)' }
        ];

        return await exportRecords(
            req,
            res,
            'customers.csv',
            'customer',
            columns,
            `SELECT
                id,
                full_name,
                phone,
                email,
                address,
                TO_CHAR(
                    created_at AT TIME ZONE 'Asia/Kolkata',
                    'YYYY-MM-DD HH24:MI:SS'
                ) AS created_at
             FROM customers
             ORDER BY created_at DESC, id DESC`
        );

    } catch (error) {
        next(error);
    }
}

module.exports = {
    exportEnquiries,
    exportBookings,
    exportCustomers
};