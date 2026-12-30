"use strict";

const {
    extractNeonAuthCookies
} = require("@neon/auth/server");

async function verifyLiveSession(cookieHeader) {
    if (typeof cookieHeader !== "string" || !cookieHeader) {
        return null;
    }

    const cookies = extractNeonAuthCookies(cookieHeader);

    if (!cookies) {
        return null;
    }

    const baseUrl = process.env.NEON_AUTH_BASE_URL;

    if (!baseUrl) {
        throw new Error("Authentication configuration unavailable");
    }

    const url = new URL(
        baseUrl.replace(/\/+$/, "") + "/get-session"
    );

    if (url.protocol !== "https:") {
        throw new Error("Invalid authentication server protocol");
    }

    url.searchParams.set("disableCookieCache", "true");
    url.searchParams.set("disableRefresh", "true");

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            Cookie: cookies,
            "Cache-Control": "no-cache"
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000)
    });

    if (response.status === 401 || response.status === 403) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Authentication service unavailable");
    }

    const data = await response.json();

    if (!data?.session || !data?.user) {
        return null;
    }

    const { session, user } = data;

    if (
        typeof session.id !== "string" ||
        !session.id ||
        typeof user.id !== "string" ||
        !user.id ||
        session.userId !== user.id ||
        user.emailVerified !== true ||
        user.banned === true
    ) {
        return null;
    }

    const expiresAt = Date.parse(session.expiresAt);

    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        return null;
    }

    return {
        sessionId: session.id,
        userId: user.id,
        expiresAt
    };
}

module.exports = {
    verifyLiveSession
};
