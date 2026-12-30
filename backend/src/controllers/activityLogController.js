const pool = require('../config/db');

const {
    parseListQuery,
    buildPagination
} = require('../utils/queryUtils');

// Get activity logs with search, filters and pagination
async function getActivityLogs(req, res, next) {
    try {
        const options = parseListQuery(req.query);

        if (options.error) {
            return res.status(400).json({
                success: false,
                message: options.error
            });
        }

        const { page, limit, offset, search } = options;
        const { action, resource_type } = req.query;

        const allowedActions = [
            'create',
            'update',
            'delete',
            'convert_enquiry',
            'hide_for_deletion',
            'export',
            'login',
            'logout'
        ];

        const allowedResources = [
            'enquiry',
            'booking',
            'customer',
            'service',
            'review',
            'gallery',
            'business_settings',
            'employee',
            'auth'
        ];

        // Validate action filter
        if (
            action !== undefined &&
            !allowedActions.includes(action)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid activity action'
            });
        }

        // Validate resource filter
        if (
            resource_type !== undefined &&
            !allowedResources.includes(resource_type)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid resource type'
            });
        }

        const conditions = [];
        const values = [];

        // Search by admin name, action or resource type
        if (search) {
            const escapedSearch = search.replace(
                /[\\%_]/g,
                '\\$&'
            );

            values.push(`%${escapedSearch}%`);

            const index = values.length;

            conditions.push(`
                (
                    a.full_name ILIKE $${index}
                    OR l.action ILIKE $${index}
                    OR l.resource_type ILIKE $${index}
                )
            `);
        }

        // Action filter
        if (action !== undefined) {
            values.push(action);

            conditions.push(
                `l.action = $${values.length}`
            );
        }

        // Resource filter
        if (resource_type !== undefined) {
            values.push(resource_type);

            conditions.push(
                `l.resource_type = $${values.length}`
            );
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const baseQuery = `
            FROM activity_logs l
            LEFT JOIN admin_profiles a
                ON a.id = l.admin_id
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
                    l.id,
                    l.admin_id,
                    a.full_name AS admin_name,
                    a.role AS admin_role,
                    l.action,
                    l.resource_type,
                    l.resource_id,
                    l.metadata,
                    l.created_at
                 ${baseQuery}
                 ORDER BY l.created_at DESC, l.id DESC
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

module.exports = {
    getActivityLogs
};
