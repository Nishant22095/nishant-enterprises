"use strict";

const express = require("express");
const { createLimiter } = require("../middleware/rateLimiter");

const deployment = require("../config/deployment");
const router = express.Router();
const sendLimiter = createLimiter(5, "Too many verification requests. Try later.");
const verifyLimiter = createLimiter(8, "Too many verification attempts. Try later.");

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!deployment.authEnabled) {
        return res.status(404).json({ success: false, message: "Not available" });
    }
    if (req.get("origin") !== deployment.origin) {
        return res.status(403).json({ success: false, message: "Origin not allowed" });
    }
    if (req.method !== "POST") {
        return res.status(404).json({ success: false, message: "Not available" });
    }
    if (!req.is("application/json")) {
        return res.status(415).json({ success: false, message: "JSON required" });
    }
    next();
});

function validBody(body, verify) {
    if (!body || typeof body !== "object" || Array.isArray(body)) return false;
    const keys = verify ? ["email", "otp"] : ["email"];
    if (Object.keys(body).length !== keys.length || !keys.every(key => Object.hasOwn(body, key))) return false;
    if (typeof body.email !== "string" || body.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return false;
    return !verify || typeof body.otp === "string" && /^[0-9]{6}$/.test(body.otp);
}

function operation(verify) {
    return async (req, res) => {
        if (!validBody(req.body, verify)) {
            return res.status(400).json({ success: false, message: "Invalid verification request" });
        }
        try {
            const base = process.env.NEON_AUTH_BASE_URL;
            if (!base) throw new Error("Auth unavailable");
            const path = verify ? "/email-otp/verify-email" : "/email-otp/send-verification-otp";
            const url = new URL(base.replace(/\/+$/, "") + path);
            if (url.protocol !== "https:") throw new Error("Auth unavailable");
            const email = req.body.email.toLowerCase();
            const body = verify ? { email, otp: req.body.otp } :
                { email, type: "email-verification" };
            // Never forward browser cookies or expose any upstream cookies/tokens.
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Origin: deployment.origin
                },
                body: JSON.stringify(body),
                cache: "no-store",
                redirect: "error",
                signal: AbortSignal.timeout(35000)
            });
            if (response.status === 429) {
                return res.status(429).json({ success: false, message: "Please wait before trying again" });
            }
            if (!verify) {
                if (response.ok || [400, 401, 403, 404, 409, 422].includes(response.status)) {
                    if (response.body) await response.body.cancel().catch(() => {});
                    return res.json({ success: true });
                }
                throw new Error("Auth unavailable");
            }
            if (!response.ok) {
                if ([400, 401, 403, 404, 409, 422].includes(response.status)) {
                    return res.status(400).json({ success: false, message: "Invalid or expired code" });
                }
                throw new Error("Auth unavailable");
            }
            const result = await response.json();
            if (!(result?.status === true || result?.success === true || result?.user?.emailVerified === true)) {
                throw new Error("Unexpected verification response");
            }
            return res.json({ success: true });
        } catch {
            // Do not log codes, email addresses, provider responses, or tokens.
            return res.status(503).json({ success: false, message: "Verification service unavailable" });
        }
    };
}

router.post("/send", sendLimiter, operation(false));
router.post("/verify", verifyLimiter, operation(true));
router.use((req, res) => res.status(404).json({ success: false, message: "Not available" }));
module.exports = router;
