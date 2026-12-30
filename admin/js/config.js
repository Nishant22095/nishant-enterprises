"use strict";
(function () {
    const developmentOrigin = "http://localhost:8000";
    const hostedOrigin = "" /* NE_ADMIN_ORIGIN */;
    const origin = window.location.origin;
    const isDevelopment = origin === developmentOrigin;
    const isHosted = !!hostedOrigin && origin === hostedOrigin;
    const enabled = isDevelopment || isHosted;
    window.AdminConfig = Object.freeze({
        environment: isDevelopment ? "development" : isHosted ? "hosted" : "unconfigured",
        origin: enabled ? origin : null,
        enabled,
        authBaseUrl: enabled ? origin + "/api/auth/proxy" : null,
        apiBaseUrl: enabled ? origin + "/api" : null,
        loginPath: "/admin/",
        dashboardPath: "/admin/dashboard.html"
    });
})();
