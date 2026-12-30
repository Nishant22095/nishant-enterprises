"use strict";

const pool = require("../config/db");
const { verifyLiveSession } = require("../services/authGateway");

async function requireCookieAdmin(req, res, next) {
    res.setHeader("Cache-Control", "no-store");

    const allowedOrigin = require("../config/deployment").origin;
    if (!allowedOrigin) return res.status(403).json({ message: "Authentication unavailable" });

    const origin = req.get("origin");
    const safeMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);

    if (
        (origin && origin !== allowedOrigin) ||
        (!safeMethod && origin !== allowedOrigin)
    ) {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed"
        });
    }

    let session;

    try {
        session = await verifyLiveSession(req.headers.cookie);
    } catch {
        return res.status(503).json({
            success: false,
            message: "Authentication service unavailable"
        });
    }

    if (!session) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    try {
        const result = await pool.query(
            `SELECT id, auth_user_id, full_name, role
             FROM public.admin_profiles
             WHERE auth_user_id = $1
             AND is_active = TRUE
             AND role IN ('owner', 'admin')`,
            [session.userId]
        );

        if (result.rows.length !== 1) {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        req.admin = result.rows[0];

        return next();

    } catch (error) {
        return next(error);
    }
}

module.exports = { requireCookieAdmin };
