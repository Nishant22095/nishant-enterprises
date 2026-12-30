const pool = require('../config/db');

// Get dashboard summary (Admin)
async function getDashboardSummary(req, res, next) {
    try {
        const result = await pool.query(`
            SELECT
                (
                    SELECT COUNT(*)::integer
                    FROM enquiries
                ) AS total_enquiries,

                (
                    SELECT COUNT(*)::integer
                    FROM bookings
                ) AS total_bookings,

                (
                    SELECT COUNT(*)::integer
                    FROM customers
                ) AS total_customers,

                (
                    SELECT COUNT(*)::integer
                    FROM reviews
                    WHERE status = 'pending'
                ) AS pending_reviews,

                (
                    SELECT COUNT(*)::integer
                    FROM services
                    WHERE is_active = TRUE
                ) AS active_services,

                (
                    SELECT COUNT(*)::integer
                    FROM gallery
                ) AS total_gallery_images,

                (
                    SELECT jsonb_build_object(
                        'new', COUNT(*) FILTER (
                            WHERE status = 'new'
                        ),
                        'contacted', COUNT(*) FILTER (
                            WHERE status = 'contacted'
                        ),
                        'confirmed', COUNT(*) FILTER (
                            WHERE status = 'confirmed'
                        ),
                        'completed', COUNT(*) FILTER (
                            WHERE status = 'completed'
                        ),
                        'cancelled', COUNT(*) FILTER (
                            WHERE status = 'cancelled'
                        )
                    )
                    FROM enquiries
                ) AS enquiry_status,

                (
                    SELECT jsonb_build_object(
                        'pending', COUNT(*) FILTER (
                            WHERE status = 'pending'
                        ),
                        'confirmed', COUNT(*) FILTER (
                            WHERE status = 'confirmed'
                        ),
                        'in_progress', COUNT(*) FILTER (
                            WHERE status = 'in_progress'
                        ),
                        'completed', COUNT(*) FILTER (
                            WHERE status = 'completed'
                        ),
                        'cancelled', COUNT(*) FILTER (
                            WHERE status = 'cancelled'
                        )
                    )
                    FROM bookings
                ) AS booking_status,

                (
                    SELECT jsonb_build_object(
                        'pending', COUNT(*) FILTER (
                            WHERE status = 'pending'
                        ),
                        'approved', COUNT(*) FILTER (
                            WHERE status = 'approved'
                        ),
                        'rejected', COUNT(*) FILTER (
                            WHERE status = 'rejected'
                        )
                    )
                    FROM reviews
                ) AS review_status
        `);

        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
}
// Get recent dashboard activity (Admin)
async function getRecentActivity(req, res, next) {
    try {
        const [enquiries, bookings, reviews] = await Promise.all([
            pool.query(`
                SELECT
                    e.id,
                    c.full_name,
                    s.name AS service_name,
                    e.status,
                    e.created_at
                FROM enquiries e
                JOIN customers c ON c.id = e.customer_id
                JOIN services s ON s.id = e.service_id
                ORDER BY e.created_at DESC, e.id DESC
                LIMIT 5
            `),

            pool.query(`
                SELECT
                    b.id,
                    c.full_name,
                    s.name AS service_name,
                    b.booking_date,
                    b.status,
                    b.created_at
                FROM bookings b
                JOIN customers c ON c.id = b.customer_id
                JOIN services s ON s.id = b.service_id
                ORDER BY b.created_at DESC, b.id DESC
                LIMIT 5
            `),

            pool.query(`
                SELECT
                    r.id,
                    r.reviewer_name,
                    s.name AS service_name,
                    r.rating,
                    r.status,
                    r.created_at
                FROM reviews r
                LEFT JOIN services s ON s.id = r.service_id
                ORDER BY r.created_at DESC, r.id DESC
                LIMIT 5
            `)
        ]);

        return res.status(200).json({
            success: true,
            data: {
                enquiries: enquiries.rows,
                bookings: bookings.rows,
                reviews: reviews.rows
            }
        });

    } catch (error) {
        next(error);
    }
}
// Validate report date
function isValidReportDate(value) {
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

// Get dashboard reports (Admin)
async function getDashboardReports(req, res, next) {
    try {
        const { from, to } = req.query;

        // Validate date range
        if (
            (from !== undefined && !isValidReportDate(from)) ||
            (to !== undefined && !isValidReportDate(to)) ||
            (from && to && from > to)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid report date range'
            });
        }

        const params = [
            from ?? null,
            to ?? null
        ];

        const [monthly, serviceWise] = await Promise.all([
            // Monthly enquiry and booking trends
            pool.query(`
                WITH records AS (
                    SELECT
                        created_at,
                        'enquiry' AS record_type
                    FROM enquiries

                    UNION ALL

                    SELECT
                        created_at,
                        'booking' AS record_type
                    FROM bookings
                )
                SELECT
                    TO_CHAR(
                        DATE_TRUNC(
                            'month',
                            created_at AT TIME ZONE 'Asia/Kolkata'
                        ),
                        'YYYY-MM'
                    ) AS month,

                    COUNT(*) FILTER (
                        WHERE record_type = 'enquiry'
                    )::integer AS enquiries,

                    COUNT(*) FILTER (
                        WHERE record_type = 'booking'
                    )::integer AS bookings

                FROM records
                WHERE (
                    $1::date IS NULL OR
                    created_at >= (
                        $1::date::timestamp
                        AT TIME ZONE 'Asia/Kolkata'
                    )
                )
                AND (
                    $2::date IS NULL OR
                    created_at < (
                        ($2::date + 1)::timestamp
                        AT TIME ZONE 'Asia/Kolkata'
                    )
                )
                GROUP BY 1
                ORDER BY 1
            `, params),

            // Service-wise enquiry and booking reports
            pool.query(`
                WITH records AS (
                    SELECT
                        service_id,
                        created_at,
                        'enquiry' AS record_type
                    FROM enquiries

                    UNION ALL

                    SELECT
                        service_id,
                        created_at,
                        'booking' AS record_type
                    FROM bookings
                ),
                totals AS (
                    SELECT
                        service_id,

                        COUNT(*) FILTER (
                            WHERE record_type = 'enquiry'
                        )::integer AS enquiries,

                        COUNT(*) FILTER (
                            WHERE record_type = 'booking'
                        )::integer AS bookings

                    FROM records
                    WHERE (
                        $1::date IS NULL OR
                        created_at >= (
                            $1::date::timestamp
                            AT TIME ZONE 'Asia/Kolkata'
                        )
                    )
                    AND (
                        $2::date IS NULL OR
                        created_at < (
                            ($2::date + 1)::timestamp
                            AT TIME ZONE 'Asia/Kolkata'
                        )
                    )
                    GROUP BY service_id
                )
                SELECT
                    s.id AS service_id,
                    s.name AS service_name,
                    COALESCE(t.enquiries, 0) AS enquiries,
                    COALESCE(t.bookings, 0) AS bookings
                FROM services s
                LEFT JOIN totals t
                    ON t.service_id = s.id
                ORDER BY s.id
            `, params)
        ]);

        return res.status(200).json({
            success: true,
            data: {
                date_range: {
                    from: from ?? null,
                    to: to ?? null
                },
                monthly: monthly.rows,
                service_wise: serviceWise.rows
            }
        });

    } catch (error) {
        next(error);
    }
}
module.exports = {
    getDashboardSummary,
    getRecentActivity,
    getDashboardReports
};