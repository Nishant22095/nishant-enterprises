const pool = require('../config/db');
const { logActivity } = require('../services/activityLogService');

const validId = value => typeof value === 'string' &&
    /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
const invalid = (res, message, status = 400) =>
    res.status(status).json({ success: false, message });

async function getPlacements(req, res, next) {
    const id = req.params.serviceId;
    if (!validId(id)) return invalid(res, 'Invalid service');
    try {
        const service = await pool.query('SELECT id FROM services WHERE id = $1', [id]);
        if (!service.rowCount) return invalid(res, 'Service not found', 404);
        const result = await pool.query(`
            SELECT id, title, alt_text, image_url, is_main_cover, is_work_cover,
                   recent_work_order FROM gallery
            WHERE service_id = $1 AND is_active = TRUE
            ORDER BY sort_order, id
        `, [id]);
        res.json({ success: true, data: result.rows });
    } catch (error) { next(error); }
}

function savePlacements(kind) {
    return async (req, res, next) => {
        const serviceId = req.params.serviceId;
        const body = req.body;
        if (!validId(serviceId) || !body || typeof body !== 'object' || Array.isArray(body))
            return invalid(res, 'Invalid placement request');
        let ids;
        if (kind === 'covers') {
            if (Object.keys(body).length !== 2 ||
                !validId(body.main_cover_id) || !validId(body.work_cover_id))
                return invalid(res, 'Choose both covers');
            ids = [...new Set([body.main_cover_id, body.work_cover_id])];
        } else {
            if (Object.keys(body).length !== 1 || !Array.isArray(body.image_ids) ||
                body.image_ids.length > 4 || !body.image_ids.every(validId) ||
                new Set(body.image_ids).size !== body.image_ids.length)
                return invalid(res, 'Choose at most four different images');
            ids = body.image_ids;
        }
        let client;
        try {
            client = await pool.connect();
            await client.query('BEGIN');
            await client.query("SELECT pg_advisory_xact_lock(hashtextextended('ne-gallery-placement:' || $1::text, 0))", [serviceId]);
            const service = await client.query('SELECT id FROM services WHERE id = $1', [serviceId]);
            if (!service.rowCount) {
                await client.query('ROLLBACK');
                return invalid(res, 'Service not found', 404);
            }
            // Lock the current and requested placements before switching them.
            const rows = await client.query(`
                SELECT id, is_active, is_main_cover, is_work_cover, recent_work_order
                FROM gallery WHERE service_id = $1 AND
                (is_main_cover OR is_work_cover OR recent_work_order IS NOT NULL OR id = ANY($2::bigint[]))
                ORDER BY id FOR UPDATE
            `, [serviceId, ids]);
            const active = new Set(rows.rows.filter(x => x.is_active).map(x => String(x.id)));
            if (!ids.every(id => active.has(id))) {
                await client.query('ROLLBACK');
                return invalid(res, 'Images must be visible and belong to this service', 409);
            }
            if (kind === 'covers') {
                await client.query('UPDATE gallery SET is_main_cover = FALSE, is_work_cover = FALSE WHERE service_id = $1 AND (is_main_cover OR is_work_cover)', [serviceId]);
                await client.query('UPDATE gallery SET is_main_cover = (id = $2), is_work_cover = (id = $3) WHERE service_id = $1 AND id = ANY($4::bigint[])', [serviceId, body.main_cover_id, body.work_cover_id, ids]);
            } else {
                await client.query('UPDATE gallery SET recent_work_order = NULL WHERE service_id = $1 AND recent_work_order IS NOT NULL', [serviceId]);
                for (let i = 0; i < ids.length; i++) {
                    await client.query('UPDATE gallery SET recent_work_order = $3 WHERE service_id = $1 AND id = $2', [serviceId, ids[i], i + 1]);
                }
            }
            await logActivity({
                adminId: req.admin.id, action: 'update', resourceType: 'service',
                resourceId: serviceId, metadata: { gallery_placement: kind, ...body }
            }, client);
            await client.query('COMMIT');
            res.json({ success: true, message: 'Gallery placements saved' });
        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            next(error);
        } finally { if (client) client.release(); }
    };
}

module.exports = { getPlacements, saveCovers: savePlacements('covers'), saveRecentWork: savePlacements('recent') };
