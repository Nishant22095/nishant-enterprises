"use strict";

/* ========================================
   NISHANT ENTERPRISES
   AUTHENTICATION AND API CLIENT
======================================== */

(function () {

    /* ===== 1. Shared API Error ===== */

    class AdminApiError extends Error {

        constructor(code, status = 0) {

            super(code);

            this.name = "AdminApiError";
            this.code = code;
            this.status = status;

        }

    }


    /* ===== 2. Configuration Check ===== */

    function getConfig() {

        const config = window.AdminConfig;

        if (
            !config?.enabled ||
            !config.authBaseUrl ||
            !config.apiBaseUrl
        ) {
            throw new AdminApiError(
                "CONFIGURATION_DISABLED"
            );
        }

        return config;

    }


    /* ===== 4. API Error Mapping ===== */

    function getErrorCode(status) {

        if (status === 401) return "UNAUTHORIZED";

        if (status === 403) return "ACCESS_DENIED";

        if (status === 429) return "RATE_LIMITED";

        if (status >= 500) return "SERVICE_UNAVAILABLE";

        return "REQUEST_FAILED";

    }


    /* ===== 5. Shared HTTP Request ===== */

    async function requestJson(url,options={}) {
        const check=(options.method||"GET")==="GET" &&
            (url.endsWith("/get-session")||url.endsWith("/auth/me"));
        try {return await sendJson(url,options);}
        catch(error){
            if(!check||!["NETWORK_ERROR","REQUEST_TIMEOUT","SERVICE_UNAVAILABLE"].includes(error.code))throw error;
            await new Promise(resolve=>setTimeout(resolve,650));
            return sendJson(url,options);
        }
    }
    async function sendJson(url, options = {}) {

        const headers = {
            Accept: "application/json"
        };

        const multipart = options.body instanceof FormData;

        if (options.body !== undefined && !multipart) {

            headers["Content-Type"] =
                "application/json";

        }

        let response;

        try {

            response = await fetch(url, {

                method: options.method || "GET",

                headers,

                body: options.body === undefined
                    ? undefined
                    : multipart ? options.body : JSON.stringify(options.body),

                credentials:
                    options.credentials || "omit",

                cache: "no-store",

                redirect: "error",

                referrerPolicy: "no-referrer",

                signal: AbortSignal.timeout(multipart ? 60000 : url.endsWith("/sign-in/email") ? 30000 : 15000)

            });

        } catch (error) {

            throw new AdminApiError(

                error.name === "TimeoutError"
                    ? "REQUEST_TIMEOUT"
                    : "NETWORK_ERROR"

            );

        }

        if (!response.ok) {

            throw new AdminApiError(

                getErrorCode(response.status),

                response.status

            );

        }

        let data = null;

        if (response.status !== 204) {

            try {

                data = await response.json();

            } catch {

                throw new AdminApiError(
                    "INVALID_RESPONSE",
                    response.status
                );

            }

        }

        return { data };

    }


    /* ===== 6. Neon Auth Request ===== */

    async function authRequest(path, options = {}) {

        const config = getConfig();

        return requestJson(

            config.authBaseUrl + path,

            {
                ...options,
                credentials: "same-origin"
            }

        );

    }


    /* ===== 7. Get Current Cookie Session ===== */

    async function getSession() {
        const result = await authRequest("/get-session");
        const userId = result.data?.user?.id;

        if (typeof userId !== "string" || !userId) {
            throw new AdminApiError("SESSION_REQUIRED", 401);
        }

        return { userId };
    }


/* ===== 8. Sign In ===== */

    async function signIn(email, password) {

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            throw new AdminApiError(
                "INVALID_INPUT"
            );
        }

        let loginAccepted = false;

        try {

            const login = await authRequest(

                "/sign-in/email",

                {
                    method: "POST",

                    body: {
                        email: email.trim(),
                        password,
                        rememberMe: false
                    }
                }

            );

            loginAccepted = true;

            const expectedUserId =
                login.data?.user?.id;

            if (
                typeof expectedUserId !== "string" ||
                !expectedUserId
            ) {
                throw new AdminApiError(
                    "INVALID_RESPONSE"
                );
            }

            const session =
                await getSession();

            if (session.userId !== expectedUserId) {

                throw new AdminApiError(
                    "SESSION_MISMATCH"
                );

            }

            return session;

        } catch (error) {

            if (
                loginAccepted ||
                (
                    error.code === "INVALID_RESPONSE" &&
                    error.status >= 200 &&
                    error.status < 300
                )
            ) {
                error.sessionMayExist = true;
            }

            throw error;

        }

    }


    /* ===== 9. Sign Out ===== */

    async function signOut() {

        await authRequest(
            "/sign-out",
            {
                method: "POST",
                body: {}
            }
        );

    }


    /* ===== 10. Protected Backend Request ===== */

    async function getProtected(path, options = {}) {

        const method = options.method || "GET";

        if (options.body instanceof FormData &&
            (method !== "POST" || path !== "/gallery")) {
            throw new AdminApiError("INVALID_REQUEST");
        }

        if (
            !["GET", "POST", "PATCH", "DELETE"].includes(method) ||
            (method === "GET" && options.body !== undefined) ||
            (method !== "GET" &&
                (!options.body ||
                 typeof options.body !== "object" ||
                 Array.isArray(options.body)))
        ) {
            throw new AdminApiError("INVALID_REQUEST");
        }


        const config = getConfig();

        if (
            typeof path !== "string" ||
            !path.startsWith("/") ||
            path.startsWith("//") ||
            path.includes("\\")
        ) {
            throw new AdminApiError(
                "INVALID_API_PATH"
            );
        }

        const base =
            new URL(config.apiBaseUrl);

        const url = new URL(

            base.href.replace(/\/+$/, "") + path

        );

        if (
            url.origin !== base.origin ||
            !url.pathname.startsWith(
                base.pathname.replace(/\/+$/, "") + "/"
            ) ||
            url.hash
        ) {
            throw new AdminApiError(
                "INVALID_API_PATH"
            );
        }

        const result = await requestJson(

            url.href,
            {
                method,
                body: options.body,
                credentials: "same-origin"
            }

        );

        return result.data;

    }


    /* ===== 11. Shared Admin API ===== */

    /* ===== Password Recovery Request ===== */

    async function requestPasswordReset(email) {

        const config = getConfig();

        if (
            typeof email !== "string" ||
            !email.trim() ||
            email.trim().length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            throw new AdminApiError("INVALID_INPUT");
        }

        const origin = window.location.origin;

        if (
            !config.enabled || origin !== config.origin
        ) {
            throw new AdminApiError(
                "CONFIGURATION_DISABLED"
            );
        }

        const redirectTo = new URL(
            "/admin/reset-password.html",
            origin
        ).href;

        await authRequest(
            "/request-password-reset",
            {
                method: "POST",
                body: {
                    email: email.trim(),
                    redirectTo
                }
            }
        );

        return { success: true };

    }


    /* ===== Password Reset API ===== */

    async function resetPassword(token, newPassword) {

        const config = getConfig();

        if (
            !config.enabled || window.location.origin !== config.origin
        ) {
            throw new AdminApiError(
                "CONFIGURATION_DISABLED"
            );
        }

        if (
            typeof token !== "string" ||
            !token.trim() ||
            token.length > 4096 ||
            /[\s\u0000-\u001F\u007F]/.test(token)
        ) {
            throw new AdminApiError("INVALID_RESET_TOKEN");
        }

        if (
            typeof newPassword !== "string" ||
            !newPassword.trim() ||
            Array.from(newPassword).length < 8
        ) {
            throw new AdminApiError("INVALID_PASSWORD");
        }

        const result = await authRequest(
            "/reset-password",
            {
                method: "POST",

                body: {
                    token,
                    newPassword
                }
            }
        );

        if (result.data?.success !== true) {
            throw new AdminApiError("INVALID_RESPONSE");
        }

        return { success: true };

    }


    /* ===== Change Password ===== */

    async function changePassword(
        currentPassword,
        newPassword
    ) {

        const config = getConfig();

        if (
            !config.enabled || window.location.origin !== config.origin
        ) {
            throw new AdminApiError(
                "CONFIGURATION_DISABLED"
            );
        }

        if (
            typeof currentPassword !== "string" ||
            !currentPassword
        ) {
            throw new AdminApiError(
                "CURRENT_PASSWORD_REQUIRED"
            );
        }

        if (
            typeof newPassword !== "string" ||
            !newPassword.trim() ||
            Array.from(newPassword).length < 8
        ) {
            throw new AdminApiError(
                "INVALID_PASSWORD"
            );
        }

        if (currentPassword === newPassword) {
            throw new AdminApiError(
                "SAME_PASSWORD"
            );
        }

        const result = await authRequest(
            "/change-password",
            {
                method: "POST",
                body: {
                    currentPassword,
                    newPassword,
                    revokeOtherSessions: true
                }
            }
        );

        if (
            result.data?.success !== true
        ) {
            throw new AdminApiError(
                "INVALID_RESPONSE"
            );
        }

        return {
            success: true
        };

    }


    window.AdminAPI = Object.freeze({

        changePassword,

        requestPasswordReset,
        resetPassword,

        signIn,

        signOut,

        getSession,

        getProtected

    });

})();
/* NE Admin Save v1 */
