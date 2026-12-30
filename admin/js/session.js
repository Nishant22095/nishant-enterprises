"use strict";

/* ========================================
   NISHANT ENTERPRISES
   SHARED ADMIN SESSION MANAGER
======================================== */

(function () {

    /* ===== 1. In-memory session state ===== */

    let state = null;
    let revision = 0;
    let busy = false;
    let revalidation = null;


    /* ===== 2. Session errors ===== */

    function sessionError(code, status = 0) {

        const error = new Error(code);

        error.name = "AdminSessionError";
        error.code = code;
        error.status = status;

        return error;

    }


    /* ===== 3. API configuration ===== */

    function api() {

        const client = window.AdminAPI;

        if (
            !window.AdminConfig?.enabled ||
            !client ||
            ["signIn", "signOut", "getSession", "getProtected"]
                .some(name => typeof client[name] !== "function")
        ) {
            throw sessionError("CONFIGURATION_DISABLED");
        }

        return client;

    }


    /* ===== 4. Clear local session ===== */

    function clearLocal() {

        state = null;
        revision++;

    }

    function begin() {

        if (busy) {
            throw sessionError("SESSION_BUSY");
        }

        busy = true;

        clearLocal();

    }


    /* ===== 5. Session validation ===== */

    function validateSession(session) {

        if (
            typeof session?.userId !== "string" ||
            !session.userId 
        ) {
            throw sessionError("SESSION_REQUIRED", 401);
        }

    }


    /* ===== 6. Profile validation ===== */

    function validateProfile(result) {

        const profile = result?.data;

        if (
            result?.success !== true ||
            !profile ||
            typeof profile.id !== "string" ||
            !/^[1-9][0-9]*$/.test(profile.id) ||
            typeof profile.full_name !== "string" ||
            !profile.full_name.trim() ||
            !["owner", "admin"].includes(profile.role) ||
            Object.keys(profile).sort().join(",") !==
                "full_name,id,role"
        ) {
            throw sessionError("INVALID_PROFILE");
        }

        return Object.freeze({
            id: profile.id,
            full_name: profile.full_name,
            role: profile.role
        });

    }


    /* ===== 7. Establish verified session ===== */

    async function establish(client, session) {

        validateSession(session);

        const result = await client.getProtected(
            "/auth/me"
        );

        const profile = validateProfile(result);

        state = {
            userId: session.userId,
            profile
        };

        return profile;

    }

    function sessionMissing(error) {

        return ["SESSION_REQUIRED", "UNAUTHORIZED"]
            .includes(error?.code);

    }


    /* ===== 8. Sign in ===== */

    async function signIn(email, password) {

        const client = api();

        begin();

        let signedIn = false;

        try {

            const session = await client.signIn(
                email,
                password
            );

            signedIn = true;

            return await establish(client, session);

        } catch (error) {

            error.sessionStage = signedIn
                ? "authorization"
                : "authentication";

            clearLocal();

            if (
                signedIn ||
                error?.sessionMayExist === true ||
                [
                    "SESSION_REQUIRED",
                    "SESSION_MISMATCH"
                ].includes(error?.code)
            ) {

                try {

                    await client.signOut();

                } catch {

                    throw sessionError("SESSION_CLEANUP_FAILED");

                }

            }

            throw error;

        } finally {

            busy = false;

        }

    }


    /* ===== 9. Restore existing session ===== */

    async function restore() {

        const client = api();

        begin();

        try {

            let session;

            try {

                session = await client.getSession();

            } catch (error) {

                if (sessionMissing(error)) {
                    return null;
                }

                throw error;

            }

            return await establish(client, session);

        } finally {

            busy = false;

        }

    }


    /* ===== 10. Current profile ===== */

    function getProfile() {

        return state?.profile || null;

    }


    /* ===== 11. Protected GET request ===== */

    async function getProtected(path, options = {}) {

        const client = api();

        if (busy || !state) {
            throw sessionError("SESSION_REQUIRED", 401);
        }

        const expected = state;
        const requestRevision = revision;

        function ensureCurrent() {

            if (
                revision !== requestRevision ||
                state !== expected
            ) {
                throw sessionError("SESSION_CHANGED");
            }

        }

        try {

            if(!expected.sessionRead){
                expected.sessionRead=client.getSession().finally(()=>{delete expected.sessionRead;});
            }
            const session=await expected.sessionRead;

            ensureCurrent();

            validateSession(session);

            if (session.userId !== expected.userId) {
                throw sessionError("SESSION_MISMATCH", 401);
            }

            const result = await client.getProtected(path, options);

            ensureCurrent();

            return result;

        } catch (error) {

            if (
                revision === requestRevision &&
                (
                    sessionMissing(error) ||
                    error?.code === "SESSION_MISMATCH"
                )
            ) {
                clearLocal();
            }

            throw error;

        }

    }


    /* ===== 12. Logout ===== */

    /* ===== Session Revalidation ===== */

    async function revalidate() {

        if (busy || !state) {
            throw sessionError("SESSION_REQUIRED", 401);
        }

        const expected = state;
        const requestRevision = revision;

        if (revalidation?.revision === requestRevision) {
            return revalidation.promise;
        }

        const pending = {
            revision: requestRevision,
            promise: null
        };

        revalidation = pending;

        pending.promise = (async () => {

            try {

                const result = await getProtected(
                    "/auth/me"
                );

                const profile = validateProfile(result);

                if (
                    revision !== requestRevision ||
                    state !== expected
                ) {
                    throw sessionError("SESSION_CHANGED");
                }

                if (profile.id !== expected.profile.id) {

                    throw sessionError(
                        "SESSION_MISMATCH",
                        401
                    );

                }

                if (
                    profile.full_name !==
                        expected.profile.full_name ||
                    profile.role !==
                        expected.profile.role
                ) {

                    revision++;

                    state = {
                        userId: expected.userId,
                        profile
                    };

                }

                return state.profile;

            } catch (error) {

                if (
                    revision === requestRevision &&
                    [
                        "ACCESS_DENIED",
                        "INVALID_PROFILE",
                        "SESSION_MISMATCH"
                    ].includes(error?.code)
                ) {

                    clearLocal();

                }

                throw error;

            } finally {

                if (revalidation === pending) {

                    revalidation = null;

                }

            }

        })();

        return pending.promise;

    }


    async function signOut() {

        if (busy) {
            throw sessionError("SESSION_BUSY");
        }

        busy = true;

        clearLocal();

        try {

            await api().signOut();

        } finally {

            busy = false;

        }

    }


    /* ===== 13. Shared session interface ===== */

    window.AdminSession = Object.freeze({

        signIn,
        restore,
        getProfile,
        getProtected,
        revalidate,
        lockLocal: clearLocal,
        signOut

    });

})();
/* NE Admin Save v1 */
