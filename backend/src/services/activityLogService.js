const pool = require('../config/db');

// Record an admin activity
async function logActivity({
    adminId,
    action,
    resourceType,
    resourceId = null,
    metadata = {}
}, db = pool) {

    if (!adminId || !action || !resourceType) {
        throw new Error('Missing activity log details');
    }

    const result = await db.query(
        `INSERT INTO activity_logs (
            admin_id,
            action,
            resource_type,
            resource_id,
            metadata
         )
         VALUES ($1, $2, $3, $4, $5::jsonb)
         RETURNING id`,
        [
            adminId,
            action,
            resourceType,
            resourceId,
            JSON.stringify(metadata)
        ]
    );

    return result.rows[0].id;
}

module.exports = {
    logActivity
};