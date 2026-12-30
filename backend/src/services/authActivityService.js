"use strict";

const pool = require("../config/db");
const { logActivity } = require("./activityLogService");
const { verifyLiveSession } = require("./authGateway");

function validId(id) {
    return typeof id === "string" && id.length <= 128 && id.trim() === id && id.length > 0;
}

// Session identity comes from validated Neon responses, never a browser request body.
async function recordSuccessfulLogin(userId) {
    if (!validId(userId)) return;
    let db;
    let discard;
    try {
        db = await pool.connect();
        await db.query("BEGIN");
        await db.query("SET LOCAL statement_timeout = '4000ms'");
        await db.query("SET LOCAL lock_timeout = '1500ms'");
        const { rows } = await db.query(
            "SELECT public.record_admin_login($1) AS id", [userId]
        );
        const id = rows[0]?.id;
        if (id) {
            await logActivity({ adminId: id, action: "login", resourceType: "auth",
                resourceId: id, metadata: { method: "email_password" } }, db);
        }
        await db.query("COMMIT");
    } catch {
        if (db) {
            try { await db.query("ROLLBACK"); } catch (error) { discard = error; }
        }
        // Audit failure must not leak credentials or prevent use of the Auth service.
        console.warn("[Auth activity] Login tracking unavailable");
    } finally {
        if (db) db.release(discard);
    }
}

async function getLogoutIdentity(cookieHeader) {
    let timer;
    try {
        // Avoid delaying logout excessively if the live verification service is unavailable.
        const session = await Promise.race([
            verifyLiveSession(cookieHeader),
            new Promise(resolve => { timer = setTimeout(() => resolve(null), 2500); })
        ]);
        return validId(session?.userId) ? session.userId : null;
    } catch {
        return null;
    } finally {
        if (timer) clearTimeout(timer);
    }
}

async function recordSuccessfulLogout(userId) {
    if (!validId(userId)) return;
    try {
        const { rows } = await pool.query(`
            SELECT id FROM public.admin_profiles
            WHERE auth_user_id = $1 AND is_active = true
            AND role IN ('owner', 'admin')
        `, [userId]);
        if (rows.length === 1) {
            const id = rows[0].id;
            await logActivity({ adminId: id, action: "logout", resourceType: "auth",
                resourceId: id, metadata: {} });
        }
    } catch {
        console.warn("[Auth activity] Logout tracking unavailable");
    }
}

module.exports = { recordSuccessfulLogin, getLogoutIdentity, recordSuccessfulLogout };
