"use strict";

const {
    handleAuthProxyRequest
} = require("@neon/auth/server");

const {
    validateAuthPayload
} = require("./authPayloadValidator");

const {
    validateAuthCookies
} = require("./authCookieValidator");

const {
    recordSuccessfulLogin,
    getLogoutIdentity,
    recordSuccessfulLogout
} = require("./authActivityService");

const allowedRoutes = new Map([
    ["sign-in/email", "POST"],
    ["sign-out", "POST"],
    ["get-session", "GET"],
    ["request-password-reset", "POST"],
    ["reset-password", "POST"],
    ["change-password", "POST"]
]);

async function authProxy(req, res) {
    res.setHeader("Cache-Control", "no-store");

    const path = req.path.replace(/^\/+/, "");

    if (allowedRoutes.get(path) !== req.method) {
        return res.status(404).json({
            message: "Authentication route not available"
        });
    }

    const origin = req.get("origin");

    const allowedOrigin = require("../config/deployment").origin;
    if (!allowedOrigin) return res.status(403).json({ message: "Authentication unavailable" });

    if (
        (origin && origin !== allowedOrigin) ||
        (req.method === "POST" && origin !== allowedOrigin)
    ) {
        return res.status(403).json({
            message: "Origin not allowed"
        });
    }

    try {
        const baseUrl = process.env.NEON_AUTH_BASE_URL;
        const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;

        if (!baseUrl || !cookieSecret || cookieSecret.length < 32) {
            throw new Error("Invalid authentication configuration");
        }

        if (new URL(baseUrl).protocol !== "https:") {
            throw new Error("Invalid authentication protocol");
        }

        const url = new URL(
            "/api/auth/proxy/" + path,
            allowedOrigin
        );

        if (path === "get-session") {
            url.searchParams.set("disableCookieCache", "true");
            url.searchParams.set("disableRefresh", "true");
        }

        const headers = new Headers();

        for (const name of ["cookie", "content-type", "accept", "origin"]) {
            const value = req.get(name);

            if (value) {
                headers.set(name, value);
            }
        }

        const options = {
            method: req.method,
            headers
        };

        if (req.method === "POST") {
            if (!req.is("application/json")) {
                return res.status(415).json({
                    message: "JSON request required"
                });
            }

            const payload = validateAuthPayload(
                path,
                req.body,
                allowedOrigin
            );

            if (payload === null) {
                return res.status(400).json({
                    message: "Invalid authentication request"
                });
            }

            options.body = JSON.stringify(payload);
        }

        const request = new Request(url, options);

        const logoutIdentity = path === "sign-out"
            ? await getLogoutIdentity(req.get("cookie"))
            : null;

        const response = await handleAuthProxyRequest({
            request,
            path,
            baseUrl,
            cookieSecret,
            sessionDataTtl: 300,
            sameSite: "lax"
        });

        if (response.status >= 300 && response.status < 400) {
            throw new Error("Unexpected authentication redirect");
        }

        const cookies = response.headers.getSetCookie();

        if (!validateAuthCookies(cookies)) {
            throw new Error("Unsafe authentication cookies");
        }

        if (!response.ok) {
            return res.status(response.status).json({
                message: "Authentication request failed"
            });
        }

        if (path === "get-session" || path === "sign-in/email") {
            const data = await response.json();

            const user = data?.user;

            if (path === "sign-in/email" &&
                (typeof user?.id !== "string" ||
                 !user.id.trim() ||
                 user.emailVerified !== true ||
                 user.banned === true)) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }

            if (path === "get-session") {
                const session = data?.session;
                const expiresAt = Date.parse(session?.expiresAt);

                if (
                    !session ||
                    typeof session.id !== "string" ||
                    !session.id.trim() ||
                    typeof user?.id !== "string" ||
                    !user.id.trim() ||
                    session.userId !== user.id ||
                    user.emailVerified !== true ||
                    user.banned === true ||
                    !Number.isFinite(expiresAt) ||
                    expiresAt <= Date.now()
                ) {
                    return res.status(200).json(null);
                }
            }

            if (!user || typeof user.id !== "string") {
                return res.status(response.status).json(null);
            }

            if (path === "sign-in/email" && cookies.some(cookie =>
                /^__Secure-neon-auth\.session_token=[^;]+(?:;|$)/.test(cookie) &&
                !/;\s*max-age=0(?:;|$)/i.test(cookie)
            )) {
                await recordSuccessfulLogin(user.id);
            }

            if (cookies.length) {
                res.setHeader("Set-Cookie", cookies);
            }

            return res.status(200).json({
                user: { id: user.id }
            });
        }

        const data = await response.json();

        const validResult =
            path === "change-password"
                ? typeof data?.user?.id === "string" &&
                  !!data.user.id.trim()
                : path === "sign-out"
                    ? data?.success === true
                    : data?.status === true;

        if (!validResult) {
            throw new Error("Invalid authentication response");
        }

        if (cookies.length) {
            res.setHeader("Set-Cookie", cookies);
        }

        if (path === "sign-out" && logoutIdentity) {
            await recordSuccessfulLogout(logoutIdentity);
        }

        return res.status(200).json({
            success: true
        });

    } catch {
        return res.status(503).json({
            message: "Authentication service unavailable"
        });
    }
}

module.exports = { authProxy };
