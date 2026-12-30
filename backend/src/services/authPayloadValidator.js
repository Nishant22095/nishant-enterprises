"use strict";

function validateAuthPayload(path, body, allowedOrigin) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const validEmail = value =>
        typeof value === "string" &&
        value.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    const validPassword = value =>
        typeof value === "string" &&
        value.length >= 1 &&
        value.length <= 128;

    const validNewPassword = value =>
        validPassword(value) && value.length >= 8;

    switch (path) {
        case "sign-in/email":
            if (!validEmail(body.email) ||
                !validPassword(body.password)) {
                return null;
            }

            return {
                email: body.email.trim(),
                password: body.password,
                rememberMe: false
            };

        case "sign-out":
            return {};

        case "request-password-reset":
            if (!validEmail(body.email)) {
                return null;
            }

            return {
                email: body.email.trim(),
                redirectTo: new URL(
                    "/admin/reset-password.html",
                    allowedOrigin
                ).href
            };

        case "reset-password":
            if (!validNewPassword(body.newPassword) ||
                typeof body.token !== "string" ||
                !body.token.trim() ||
                body.token.length > 4096) {
                return null;
            }

            return {
                token: body.token,
                newPassword: body.newPassword
            };

        case "change-password":
            if (!validPassword(body.currentPassword) ||
                !validNewPassword(body.newPassword)) {
                return null;
            }

            return {
                currentPassword: body.currentPassword,
                newPassword: body.newPassword,
                revokeOtherSessions: true
            };

        default:
            return null;
    }
}

module.exports = { validateAuthPayload };
