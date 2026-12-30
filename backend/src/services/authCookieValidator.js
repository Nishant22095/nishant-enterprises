"use strict";

const allowedNames = new Set([
    "__Secure-neon-auth.session_token",
    "__Secure-neon-auth.session_data",
    "__Secure-neon-auth.local.session_data",
    "__Secure-neon-auth.session_challenge",
    "__Secure-neon-auth.dont_remember"
]);

function validateAuthCookies(cookies) {
    if (!Array.isArray(cookies)) return false;

    const seen = new Set();

    for (const cookie of cookies) {
        if (typeof cookie !== "string" ||
            /[\r\n]/.test(cookie)) {
            return false;
        }

        const parts = cookie.split(";");
        const pair = parts.shift().trim();
        const separator = pair.indexOf("=");

        if (separator <= 0) return false;

        const name = pair.slice(0, separator);

        if (!allowedNames.has(name) || seen.has(name)) {
            return false;
        }

        seen.add(name);

        const attributes = new Map();

        for (const part of parts) {
            const value = part.trim();
            const index = value.indexOf("=");

            const key = (
                index < 0 ? value : value.slice(0, index)
            ).trim().toLowerCase();

            if (!key || attributes.has(key)) return false;

            attributes.set(
                key,
                index < 0 ? true : value.slice(index + 1).trim()
            );
        }

        if (
            attributes.get("httponly") !== true ||
            attributes.get("secure") !== true ||
            attributes.get("path") !== "/" ||
            attributes.has("domain") ||
            !["lax", "strict"].includes(
                String(attributes.get("samesite")).toLowerCase()
            )
        ) {
            return false;
        }
    }

    return true;
}

module.exports = { validateAuthCookies };


