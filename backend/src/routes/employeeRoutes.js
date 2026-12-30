"use strict";

const express = require("express");
const { randomBytes } = require("node:crypto");
const pool = require("../config/db");
const { requireAdmin, requireOwner } = require("../middleware/authMiddleware");
const { createLimiter } = require("../middleware/rateLimiter");
const { logActivity } = require("../services/activityLogService");
const { extractNeonAuthCookies } = require("@neon/auth/server");

const deployment = require("../config/deployment");
const router = express.Router();
const inviteLimiter = createLimiter(5, "Too many invitation requests. Try later.");
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idPattern = /^[1-9][0-9]{0,18}$/;

function failure(status, message) {
    return Object.assign(new Error(message), { safeStatus: status });
}

function validName(value) {
    return typeof value === "string" && value.trim().length >= 2 &&
        value.trim().length <= 100 && !/[\x00-\x1f\x7f]/.test(value);
}

function validEmail(value) {
    return typeof value === "string" && value.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function exactBody(body, keys) {
    return body && typeof body === "object" && !Array.isArray(body) &&
        Object.keys(body).length === keys.length &&
        keys.every(key => Object.hasOwn(body, key));
}

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});
router.use(requireAdmin, requireOwner);

function configuredOnly(req, res, next) {
    if (!deployment.authEnabled) {
        return res.status(404).json({ success: false, message: "Not available" });
    }
    next();
}

function origin() {
    return deployment.origin;
}

async function provider(req, path, { body, query, authenticated = true } = {}) {
    const base = process.env.NEON_AUTH_BASE_URL;
    const url = new URL(base.replace(/\/+$/, "") + "/" + path);
    if (url.protocol !== "https:") throw failure(503, "Auth unavailable");
    for (const [key, value] of Object.entries(query || {})) {
        url.searchParams.set(key, String(value));
    }

    const headers = { Accept: "application/json", Origin: origin() };
    if (authenticated) {
        const cookies = extractNeonAuthCookies(req.headers.cookie || "");
        if (!cookies) throw failure(401, "Authentication required");
        headers.Cookie = cookies;
    }
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const response = await fetch(url, {
        method: body === undefined ? "GET" : "POST",
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) {
        if (response.status === 429) throw failure(429, "Auth rate limit reached");
        if (response.status === 401 || response.status === 403) {
            throw failure(403, "Auth management permission unavailable");
        }
        if (response.status === 400 || response.status === 409 || response.status === 422) {
            throw failure(409, "Auth request rejected; check the account details");
        }
        throw failure(503, "Auth service unavailable");
    }
    return response.json();
}

async function lookup(req, authId) {
    if (!uuid.test(authId)) throw failure(503, "Invalid account mapping");
    const result = await provider(req, "admin/list-users", {
        query: { filterField: "id", filterValue: authId, filterOperator: "eq", limit: 1 }
    });
    if (!Array.isArray(result?.users) || result.users.length > 1) {
        throw failure(503, "Unexpected Auth directory response");
    }
    const user = result.users[0];
    if (!user) return null;
    if (user.id !== authId || !validEmail(user.email)) {
        throw failure(503, "Auth directory identity mismatch");
    }
    return user;
}

function ensureEmployeeUser(user) {
    if (!user) throw failure(409, "Auth account no longer exists");
    if (user.role !== "user") throw failure(403, "Protected Auth account");
}

async function transaction(fn) {
    const db = await pool.connect();
    let discard;
    try {
        await db.query("BEGIN");
        // Serialize employee writes, including Auth operations, across processes.
        await db.query("SELECT pg_advisory_xact_lock(61942, 901)");
        const result = await fn(db);
        await db.query("COMMIT");
        return result;
    } catch (error) {
        try { await db.query("ROLLBACK"); } catch (rollbackError) { discard = rollbackError; }
        throw error;
    } finally { db.release(discard); }
}

async function target(db, id) {
    if (!idPattern.test(id) || BigInt(id) > 9223372036854775807n) {
        throw failure(400, "Invalid employee ID");
    }
    const { rows } = await db.query(
        "SELECT id, auth_user_id, full_name, role, is_active FROM public.admin_profiles WHERE id = $1",
        [id]
    );
    if (rows.length !== 1) throw failure(404, "Employee not found");
    if (rows[0].role !== "admin") throw failure(403, "Protected owner account");
    return rows[0];
}

async function update(db, req, row, name, active) {
    await db.query("SELECT public.employee_profile_update($1,$2,$3,$4)",
        [req.admin.id, row.id, name, active]);
}

async function audit(db, req, id, action, metadata) {
    await logActivity({ adminId: req.admin.id, action, resourceType: "employee",
        resourceId: id, metadata }, db);
}

async function invite(req, user) {
    const result = { verificationRequested: user.emailVerified === true, passwordSetupRequested: false };
    // Do not pass the owner's cookies to public email endpoints.
    await Promise.all([
        (async () => {
            if (result.verificationRequested) return;
            try {
                await provider(req, "send-verification-email", { authenticated: false,
                    body: { email: user.email, callbackURL: origin() + "/admin/" } });
                result.verificationRequested = true;
            } catch { /* keep invitation retryable */ }
        })(),
        (async () => {
            try {
                await provider(req, "request-password-reset", { authenticated: false,
                    body: { email: user.email, redirectTo: origin() + "/admin/reset-password.html" } });
                result.passwordSetupRequested = true;
            } catch { /* keep invitation retryable */ }
        })()
    ]);
    return result;
}

function handler(fn) {
    return async (req, res) => {
        try { await fn(req, res); }
        catch (error) {
            // Never log or return passwords, provider bodies, cookies or DB details.
            const status = error.safeStatus || 503;
            res.status(status).json({ success: false,
                message: error.safeStatus ? error.message : "Employee operation unavailable. Refresh before retrying." });
        }
    };
}

router.get("/", handler(async (req, res) => {
    const { rows } = await pool.query(`
        SELECT id, auth_user_id, full_name, role, is_active, created_at, last_login_at
        FROM public.admin_profiles
        ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, id ASC
    `);
    const data = [];
    for (let index = 0; index < rows.length; index += 5) {
        const batch = await Promise.all(rows.slice(index, index + 5).map(async row => {
            const user = await lookup(req, row.auth_user_id);
            if (row.role === "owner" && !user) throw failure(503, "Owner Auth mapping unavailable");
            return { id: row.id, full_name: row.full_name, role: row.role,
                is_active: row.is_active, created_at: row.created_at, last_login_at: row.last_login_at,
                email: user?.email || null, email_verified: user?.emailVerified === true,
                provider_exists: Boolean(user), provider_manageable: user?.role === "user" };
        }));
        data.push(...batch);
    }
    res.json({ success: true, count: data.length, data });
}));

router.post("/", configuredOnly, inviteLimiter, handler(async (req, res) => {
    if (!exactBody(req.body, ["full_name", "email"]) ||
        !validName(req.body.full_name) || !validEmail(req.body.email)) {
        throw failure(400, "Valid name and email required");
    }
    const name = req.body.full_name.trim();
    const email = req.body.email.trim().toLowerCase();

    const created = await transaction(async db => {
        const result = await provider(req, "admin/create-user", {
            body: { email, name, role: "user", password: randomBytes(32).toString("hex") + "!Aa1" }
        });
        const user = result?.user;
        if (!user || !uuid.test(user.id) || user.email?.toLowerCase() !== email) {
            throw failure(503, "Unexpected account response. Check Auth console before retrying.");
        }
        ensureEmployeeUser(user);
        const { rows } = await db.query(
            "SELECT public.employee_profile_create($1,$2,$3) AS id",
            [req.admin.id, user.id, name]
        );
        await audit(db, req, rows[0].id, "create", { active: false });
        return { id: rows[0].id, user };
    });
    // Send only after profile is committed; it is inactive and has an unknown random password.
    const invitation = await invite(req, created.user);
    res.status(201).json({ success: true, id: created.id, ...invitation });
}));

router.post("/:id/invite", configuredOnly, inviteLimiter, handler(async (req, res) => {
    const result = await transaction(async db => {
        const row = await target(db, req.params.id);
        if (row.is_active) throw failure(409, "Invitation is for inactive employees");
        const user = await lookup(req, row.auth_user_id);
        ensureEmployeeUser(user);
        return invite(req, user);
    });
    res.json({ success: true, ...result });
}));

router.patch("/:id", configuredOnly, handler(async (req, res) => {
    const changeName = exactBody(req.body, ["full_name"]) && validName(req.body.full_name);
    const changeAccess = exactBody(req.body, ["is_active"]) && typeof req.body.is_active === "boolean";
    if (!changeName && !changeAccess) throw failure(400, "Invalid employee change");
    const result = await transaction(async db => {
        const row = await target(db, req.params.id);
        const user = await lookup(req, row.auth_user_id);
        ensureEmployeeUser(user);
        const active = changeAccess ? req.body.is_active : row.is_active;
        if (changeAccess && active && (user.emailVerified !== true || user.banned === true)) {
            throw failure(409, "Employee email must be verified and account available");
        }
        await update(db, req, row, changeName ? req.body.full_name.trim() : row.full_name, active);
        let sessionsRevoked = null;
        if (changeAccess && !active) {
            try {
                await provider(req, "admin/revoke-user-sessions", { body: { userId: user.id } });
                sessionsRevoked = true;
            } catch { sessionsRevoked = false; }
        }
        await audit(db, req, row.id, "update", changeAccess ?
            { active, sessionsRevoked } : { field: "full_name" });
        return { sessionsRevoked };
    });
    res.json({ success: true, ...result });
}));

router.delete("/:id", configuredOnly, handler(async (req, res) => {
    const result = await transaction(async db => {
        const row = await target(db, req.params.id);
        const user = await lookup(req, row.auth_user_id);
        if (user) ensureEmployeeUser(user);
        await update(db, req, row, row.full_name, false);
        let providerRemoved = !user;
        if (user) {
            try {
                await provider(req, "admin/remove-user", { body: { userId: user.id } });
                providerRemoved = true;
            } catch { providerRemoved = false; }
        }
        await audit(db, req, row.id, "delete", { active: false, providerRemoved, profileRetained: true });
        return { providerRemoved };
    });
    res.json({ success: true, ...result });
}));

module.exports = router;
