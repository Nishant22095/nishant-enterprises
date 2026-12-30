"use strict";

const {
    requireCookieAdmin
} = require("./cookieAuthMiddleware");

const requireAdmin = requireCookieAdmin;

function requireOwner(req, res, next) {
    if (req.admin?.role !== "owner") {
        return res.status(403).json({
            success: false,
            message: "Owner access required"
        });
    }

    return next();
}

module.exports = { requireAdmin, requireOwner };
