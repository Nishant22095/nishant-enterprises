"use strict";

// Explicit hosted configuration. No origin inferred from request headers.
const local = process.env.NODE_ENV === "development";
const hosted = process.env.NODE_ENV === "production";
let origin = local ? "http://localhost:8000" : null;
let mode = local ? "development" : "disabled";
if (hosted) {
    mode = process.env.NE_DEPLOYMENT_MODE;
    origin = process.env.NE_APP_ORIGIN;
    const u = new URL(origin || "invalid");
    if (u.origin !== origin || u.protocol !== "https:" || u.port ||
        u.username || u.password || u.pathname !== "/" ||
        !["staging", "production"].includes(mode) ||
        (mode === "production" && origin !== "https://nishantenterprise.in") ||
        (mode === "staging" && !/^[a-z0-9-]+\.netlify\.app$/.test(u.hostname))) {
        throw new Error("Invalid hosted deployment origin or mode");
    }
    const endpoint = process.env.NE_EXPECTED_DB_ENDPOINT;
    const production = process.env.NE_PRODUCTION_DB_ENDPOINT;
    const ep = h => h.replace(/^([^.]*)-pooler\./, "$1.");
    const db = new URL(process.env.DATABASE_URL || "invalid");
    const direct = new URL(process.env.DATABASE_URL_DIRECT || "invalid");
    const auth = new URL(process.env.NEON_AUTH_BASE_URL || "invalid");
    const jwks = new URL(process.env.NEON_AUTH_JWKS_URL || "invalid");
    if (!endpoint || !production || !endpoint.endsWith(".neon.tech") ||
        !production.endsWith(".neon.tech") ||
        !["postgresql:", "postgres:"].includes(db.protocol) ||
        !["postgresql:", "postgres:"].includes(direct.protocol) ||
        db.pathname !== "/neondb" || direct.pathname !== "/neondb" ||
        ep(db.hostname) !== endpoint || direct.hostname !== endpoint ||
        auth.protocol !== "https:" || jwks.origin !== auth.origin ||
        auth.hostname.split(".")[0] !== endpoint.split(".")[0] ||
        !auth.hostname.includes(".neonauth.") ||
        auth.pathname.replace(/\/$/, "") !== "/neondb/auth" ||
        jwks.pathname !== "/neondb/auth/.well-known/jwks.json" ||
        (mode === "production" ? endpoint !== production : endpoint === production) ||
        (process.env.NEON_AUTH_COOKIE_SECRET || "").length < 32) {
        throw new Error("Hosted database/Auth isolation or authentication configuration invalid");
    }
    const keys = ["CLOUDINARY_CLOUD_NAME","CLOUDINARY_API_KEY","CLOUDINARY_API_SECRET","RESEND_API_KEY","EMAIL_FROM","NOTIFICATION_EMAIL"];
    if (mode === "production" && keys.some(k => !process.env[k])) {
        throw new Error("Production media/email configuration incomplete");
    }
    if (mode === "staging" && keys.some(k => process.env[k])) {
        throw new Error("Staging must not contain real business media/email configuration");
    }
}
module.exports = Object.freeze({
    mode, origin, authEnabled: local || hosted,
    bindHost: hosted ? "0.0.0.0" : "127.0.0.1",
    workerEnabled: local || mode === "production"
});
