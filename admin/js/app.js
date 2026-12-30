"use strict";

/* ========================================
   NISHANT ENTERPRISES
   ADMIN DASHBOARD APPLICATION
======================================== */

(async function () {

    /* ===== 1. Application Elements ===== */

    const layout =
        document.getElementById("adminLayout");

    const sidebar =
        document.getElementById("sidebar");

    const overlay =
        document.getElementById("sidebarOverlay");

    const menuToggle =
        document.getElementById("menuToggle");

    const pageTitle =
        document.getElementById("pageTitle");

    const pageContent =
        document.getElementById("pageContent");

    const workspace =
        document.querySelector(".admin-main");

    const sidebarBrand =
        document.querySelector(".sidebar-brand");

    const navLinks = Array.from(
        document.querySelectorAll(".nav-link[data-page]")
    );


    /* ===== Dashboard Session Guard ===== */

    const sessionGate =
        document.getElementById("sessionGate");

    const gateTitle =
        document.getElementById("sessionGateTitle");

    const gateMessage =
        document.getElementById("sessionGateMessage");

    const gateSpinner =
        document.getElementById("sessionGateSpinner");

    const retryButton =
        document.getElementById("sessionRetry");


    function showGateError(message) {

        if (layout) {
            window.AdminUI?.closeAllPanels?.();
        layout.hidden = true;
            layout.inert = true;
        }

        if (sessionGate) {
            sessionGate.hidden = false;
        }

        if (gateTitle) {
            gateTitle.textContent = "Unable to open Dashboard";
        }

        if (gateMessage) {
            gateMessage.textContent = message;
        }

        if (gateSpinner) {
            gateSpinner.hidden = true;
        }

        if (retryButton) {
            retryButton.hidden = false;
        }

    }


    let retryAction = () => window.location.reload();

    retryButton?.addEventListener("click", () => {

        retryAction();

    });


    /* ===== 2. Required Elements Check ===== */

    if (
        !layout ||
        !sidebar ||
        !overlay ||
        !menuToggle ||
        !pageTitle ||
        !pageContent ||
        !workspace ||
        !sidebarBrand ||
        navLinks.length !== 12 ||
        !window.AdminUI ||
        typeof window.AdminDashboardPage?.render !== "function" ||
        typeof window.AdminEnquiriesPage?.render !== "function" ||
        typeof window.AdminBookingsPage?.render !== "function" ||
        typeof window.AdminCustomersPage?.render !== "function" ||
        typeof window.AdminReviewsPage?.render !== "function" ||
        typeof window.AdminGalleryPage?.render !== "function" ||
        typeof window.AdminServicesPage?.render !== "function" ||
        typeof window.AdminSettingsPage?.render !== "function" ||
        typeof window.AdminEmployeesPage?.render !== "function" ||
        typeof window.AdminReportsPage?.render !== "function" ||
        typeof window.AdminActivityLogsPage?.render !== "function" ||
        typeof window.AdminProfilePage?.render !== "function" ||
        !sessionGate ||
        !gateTitle ||
        !gateMessage ||
        !gateSpinner ||
        !retryButton ||
        typeof window.AdminSession?.restore !== "function" ||
        typeof window.AdminSession?.revalidate !== "function" ||
        typeof window.AdminSession?.lockLocal !== "function"
    ) {

        showGateError(
            "Dashboard initialization failed. Please try again."
        );

        return;

    }


    /* ===== Verify Existing Session ===== */

    if (!window.AdminConfig?.enabled) {

        showGateError(
            "Admin access is not available in this environment."
        );

        return;

    }


    // Recheck the session when restored from browser history

    window.addEventListener("pagehide", () => {

        window.AdminUI?.closeAllPanels?.();
        layout.hidden = true;
        layout.inert = true;
        sessionGate.hidden = false;

    });

    window.addEventListener("pageshow", event => {

        if (event.persisted) {
            window.location.reload();
        }

    });


    let verifiedProfile;

    try {

        verifiedProfile = await window.AdminSession.restore();

    } catch (error) {

        if (error?.code === "ACCESS_DENIED") {

            showGateError(
                "This account is not authorized to access the Admin Panel."
            );

        } else if (
            [
                "NETWORK_ERROR",
                "REQUEST_TIMEOUT",
                "SERVICE_UNAVAILABLE"
            ].includes(error?.code)
        ) {

            showGateError(
                "Connection failed. Please check your connection and try again."
            );

        } else {

            showGateError(
                "Your admin session could not be verified. Please try again or return to login."
            );

        }

        return;

    }


    if (!verifiedProfile) {

        gateMessage.textContent =
            "No active session. Redirecting to login...";

        window.location.replace(
            window.AdminConfig.loginPath
        );

        return;

    }


    /* ===== 3. Available Page Routes ===== */

    const routes = new Map(
        navLinks.map(link => [

            link.dataset.page,

            {
                title: link.textContent.trim()
            }

        ])
    );

    const defaultPage = "dashboard";

    /* ===== Central Role Permissions ===== */

    const ownerOnlyPages = new Set([
        "settings",
        "employees",
        "activity-logs"
    ]);

    const sharedActions = new Set([
        "dashboard.view",
        "enquiries.view",
        "enquiries.update",
        "enquiries.convert",
        "bookings.view",
        "bookings.create",
        "bookings.update",
        "customers.view",
        "customers.update",
        "services.view",
        "gallery.view",
        "gallery.upload",
        "gallery.update",
        "gallery.visibility",
        "gallery.reorder",
        "gallery.recentWork",
        "reviews.view",
        "reviews.moderate",
        "reports.view",
        "profile.view",
        "profile.update",
        "profile.changePassword"
    ]);

    const ownerOnlyActions = new Set([
        "services.create",
        "services.update",
        "services.availability",
        "gallery.mainCover",
        "gallery.workCover",
        "gallery.delete",
        "reviews.delete",
        "settings.view",
        "settings.update",
        "reports.export",
        "employees.view",
        "employees.invite",
        "employees.update",
        "employees.activate",
        "employees.deactivate",
        "employees.remove",
        "activityLogs.view"
    ]);

    function canAccessPage(page) {
        const profile = window.AdminSession.getProfile();

        return Boolean(
            profile &&
            ["owner", "admin"].includes(profile.role) &&
            routes.has(page) &&
            (!ownerOnlyPages.has(page) ||
                profile.role === "owner")
        );
    }

    function canPerform(action) {
        const profile = window.AdminSession.getProfile();

        if (!profile ||
            !["owner", "admin"].includes(profile.role)) {
            return false;
        }

        return sharedActions.has(action) ||
            (profile.role === "owner" &&
                ownerOnlyActions.has(action));
    }

    window.AdminPermissions = Object.freeze({
        canAccessPage,
        canPerform
    });

    function applyRoleNavigation() {
        navLinks.forEach(link => {
            const allowed = canAccessPage(link.dataset.page);
            const item = link.closest("li");

            if (item) {
                item.hidden = !allowed;
                item.inert = !allowed;
            }
        });
    }

    function renderAccessDenied() {
        pageTitle.textContent = "Access Denied";
        document.title = "Access Denied | Nishant Enterprises";
        pageContent.setAttribute("aria-label", "Access denied");

        updateNavigation("");

        const card = document.createElement("div");
        card.className = "card";

        const state = window.AdminUI.createState({
            type: "error",
            title: "Access Denied",
            message: "You do not have permission to access this page. Please contact the business owner."
        });

        const link = document.createElement("a");
        link.href = "#dashboard";
        link.textContent = "Back to Dashboard";

        state.appendChild(link);
        card.appendChild(state);
        pageContent.replaceChildren(card);

        closeSidebar(false);
        pageTitle.focus();
    }



    /* ===== 4. Preserve Dashboard Content ===== */

    


    /* ===== 5. Mobile Navigation State ===== */

    const mobileMedia =
        window.matchMedia("(max-width: 960px)");

    let sidebarOpen = false;


    /* ===== 6. Create Mobile Close Button ===== */

    const closeButton =
        document.createElement("button");

    closeButton.type = "button";

    closeButton.className =
        "menu-toggle sidebar-close";

    closeButton.textContent = "\u00D7";

    closeButton.setAttribute(
        "aria-label",
        "Close navigation"
    );

    closeButton.setAttribute(
        "aria-controls",
        "sidebar"
    );

    sidebarBrand.appendChild(closeButton);

    overlay.setAttribute("aria-hidden", "true");

    pageTitle.tabIndex = -1;


    /* ===== 7. Open Mobile Sidebar ===== */

    function openSidebar() {

        if (!mobileMedia.matches || sidebarOpen) {

            return;

        }

        sidebarOpen = true;

        layout.classList.add("sidebar-open");

        document.body.classList.add(
            "sidebar-scroll-locked"
        );

        overlay.hidden = false;

        sidebar.inert = false;

        sidebar.setAttribute("role", "dialog");

        sidebar.setAttribute("aria-modal", "true");

        sidebar.setAttribute(
            "aria-label",
            "Admin navigation"
        );

        menuToggle.setAttribute(
            "aria-expanded",
            "true"
        );

        workspace.inert = true;

        // Move focus after the drawer becomes visible; never steal focus after closing.
        const focusDrawer = () => {
            if (sidebarOpen && !sidebar.contains(document.activeElement)) {
                closeButton.focus({ preventScroll: true });
            }
        };
        requestAnimationFrame(focusDrawer);
        setTimeout(focusDrawer, 280);

    }


    /* ===== 8. Close Mobile Sidebar ===== */

    function closeSidebar(restoreFocus = true) {

        const wasOpen = sidebarOpen;

        const focusWasInside =
            sidebar.contains(document.activeElement);

        sidebarOpen = false;

        workspace.inert = false;

        layout.classList.remove("sidebar-open");

        document.body.classList.remove(
            "sidebar-scroll-locked"
        );

        overlay.hidden = true;

        sidebar.removeAttribute("role");

        sidebar.removeAttribute("aria-modal");

        sidebar.removeAttribute("aria-label");

        const desktopCollapsed = layout.classList.contains("desktop-nav-collapsed");
        menuToggle.setAttribute(
            "aria-expanded",
            String(!mobileMedia.matches && !desktopCollapsed)
        );

        if (
            mobileMedia.matches &&
            (
                (wasOpen && restoreFocus) ||
                focusWasInside
            )
        ) {

            menuToggle.focus({ preventScroll: true });
            requestAnimationFrame(() => {
                if (!sidebarOpen && mobileMedia.matches &&
                    (document.activeElement === document.body ||
                     sidebar.contains(document.activeElement))) {
                    menuToggle.focus({ preventScroll: true });
                }
            });

        }

        sidebar.inert = mobileMedia.matches || desktopCollapsed;

        if (
            !mobileMedia.matches &&
            document.activeElement === closeButton
        ) {

            const activeLink =
                sidebar.querySelector(".nav-link.active");

            if (desktopCollapsed) menuToggle.focus();
            else activeLink?.focus();

        }

    }


    /* ===== 9. Toggle Mobile Sidebar ===== */

    function toggleSidebar() {
        if (!mobileMedia.matches) {
            const collapsed = layout.classList.toggle("desktop-nav-collapsed");
            sidebar.inert = collapsed;
            menuToggle.setAttribute("aria-expanded", String(!collapsed));
            return;
        }

        if (sidebarOpen) {

            closeSidebar();

        } else {

            openSidebar();

        }

    }


    /* ===== 10. Keyboard Navigation ===== */

    function handleKeyboard(event) {

        if (!sidebarOpen) {

            return;

        }

        /* Escape closes the sidebar */

        if (event.key === "Escape") {

            event.preventDefault();

            closeSidebar();

            return;

        }


        /* Keep keyboard focus inside open sidebar */

        if (event.key !== "Tab") {

            return;

        }

        const focusableElements = Array.from(

            sidebar.querySelectorAll(
                'a[href], button:not([disabled]), [tabindex]'
            )

        ).filter(element =>

            element.tabIndex >= 0 &&
            element.getClientRects().length > 0

        );

        if (!focusableElements.length) {

            event.preventDefault();

            return;

        }

        const first = focusableElements[0];

        const last =
            focusableElements[focusableElements.length - 1];

        if (!sidebar.contains(document.activeElement)) {

            event.preventDefault();

            first.focus();

        } else if (
            event.shiftKey &&
            document.activeElement === first
        ) {

            event.preventDefault();

            last.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {

            event.preventDefault();

            first.focus();

        }

    }


    /* ===== 11. Update Active Navigation ===== */

    function updateNavigation(page) {

        navLinks.forEach(link => {

            const isActive =
                link.dataset.page === page;

            link.classList.toggle("active", isActive);

            if (isActive) {

                link.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                link.removeAttribute("aria-current");

            }

        });

    }


    /* ===== 12. Render Dashboard ===== */

    function renderDashboard() {
        window.AdminDashboardPage.render(pageContent);
    }


    /* ===== 13. Render Pending Modules ===== */

    function renderPendingModule(title) {

        const heading =
            document.createElement("div");

        heading.className = "page-heading";

        const headingTitle =
            document.createElement("h2");

        headingTitle.textContent = title;

        heading.appendChild(headingTitle);


        const card =
            document.createElement("div");

        card.className = "card";

        const state = window.AdminUI.createState({

            type: "pending",

            title: "Module not connected yet",

            message:
                "This module will be implemented in its scheduled development phase."

        });

        card.appendChild(state);

        pageContent.replaceChildren(

            heading,
            card

        );

    }


    /* ===== 14. Hash-Based Page Routing ===== */

    /* ===== Dashboard Password Cleanup ===== */

    function clearProfilePasswords() {

        const passwordForm =
            document.getElementById("changePasswordForm");

        if (!passwordForm) {
            return;
        }

        passwordForm.dispatchEvent(
            new Event("admin:clear-passwords")
        );

    }

    function renderRoute(focusHeading = false) {

        clearProfilePasswords();

        if (!window.AdminSession.getProfile()) {
            return;
        }

        const requestedPage =
            window.location.hash.slice(1);

        const page = routes.has(requestedPage)

            ? requestedPage
            : defaultPage;


        /* Use Dashboard for missing or invalid routes */

        if (requestedPage !== page) {

            window.history.replaceState(

                null,
                "",
                `#${page}`

            );

        }

        if (!canAccessPage(page)) {
            renderAccessDenied();
            return;
        }

        const route = routes.get(page);


        /* Update Page Heading */

        pageTitle.textContent = route.title;

        pageContent.setAttribute(
            "aria-label",
            `${route.title} content`
        );


        /* Update Browser Title */

        document.title = page === defaultPage

            ? "Admin Dashboard | Nishant Enterprises"

            : `${route.title} | Nishant Enterprises Admin`;


        /* Update Active Menu */

        updateNavigation(page);


        /* Render Page Content */

        if (page === defaultPage) {

            renderDashboard();

        } else if (page === "enquiries") {

            window.AdminEnquiriesPage.render(pageContent);

        } else if (page === "bookings") {

            window.AdminBookingsPage.render(pageContent);

        } else if (page === "customers") {

            window.AdminCustomersPage.render(pageContent);

        } else if (page === "reviews") {

            window.AdminReviewsPage.render(pageContent);

        } else if (page === "gallery") {

            window.AdminGalleryPage.render(pageContent);

        } else if (page === "services") {

            window.AdminServicesPage.render(pageContent);

        } else if (page === "settings") {

            window.AdminSettingsPage.render(pageContent);

        } else if (page === "employees") {

            window.AdminEmployeesPage.render(pageContent);

        } else if (page === "reports") {

            window.AdminReportsPage.render(pageContent);

        } else if (page === "activity-logs") {

            window.AdminActivityLogsPage.render(pageContent);

        } else if (page === "profile") {

            window.AdminProfilePage.render(
                pageContent,
                handlePasswordChanged
            );

        } else {

            renderPendingModule(route.title);

        }


        const profileMenu = document.getElementById("profileMenu");
        if (profileMenu) profileMenu.open = false;
        if (page !== defaultPage && window.AdminPermissions.canPerform("dashboard.view")) {
            const activeProfile = window.AdminSession.getProfile();
            window.AdminUI.setPendingCounts(null);
            window.AdminSession.getProtected("/dashboard/summary").then(result => {
                if (window.AdminSession.getProfile() === activeProfile &&
                    window.location.hash === "#" + page && result?.success === true) {
                    window.AdminUI.setPendingCounts(result.data);
                }
            }).catch(() => {});
        }

        /* Close Mobile Sidebar after Navigation */

        closeSidebar(false);


        if (focusHeading) {

            window.scrollTo(0, 0);

            pageTitle.focus({
                preventScroll: true
            });

        }

    }


    /* ===== 15. Event Listeners ===== */

    menuToggle.addEventListener(

        "click",
        toggleSidebar

    );

    closeButton.addEventListener(

        "click",
        () => closeSidebar()

    );

    overlay.addEventListener(

        "click",
        () => closeSidebar()

    );

    document.addEventListener(

        "keydown",
        handleKeyboard

    );

    window.addEventListener(

        "hashchange",
        () => renderRoute(true)

    );


    /* Handle clicks on the same active route */

    navLinks.forEach(link => {

        link.addEventListener("click", event => {

            if (
                event.defaultPrevented ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            ) {

                return;

            }

            if (
                window.location.hash ===
                `#${link.dataset.page}`
            ) {

                event.preventDefault();

                renderRoute(true);

            }

        });

    });


    /* ===== 16. Screen Size Change ===== */

    mobileMedia.addEventListener("change", () => {

        closeSidebar(false);

    });


    /* ===== 17. Initialize Application ===== */

    layout.classList.add("mobile-nav-ready");

    menuToggle.hidden = false;

    closeSidebar(false);

    applyRoleNavigation();
    renderRoute();

    const profileName =
        document.getElementById("profileName");

    const profileRole =
        document.getElementById("profileRole");

    const notice =
        document.querySelector(".development-notice");

    /* ===== Dynamic Verified Profile ===== */

    const profileAvatar =
        document.getElementById("profileAvatar");

    const fullName =
        verifiedProfile.full_name.trim();

    const roleLabel =
        verifiedProfile.role === "owner"
            ? "Owner"
            : "Admin";

    const nameParts =
        fullName.split(/\s+/);

    const initials =
        nameParts.length > 1
            ? nameParts
                .slice(0, 2)
                .map(part => Array.from(part)[0])
                .join("")
                .toUpperCase()
            : Array.from(fullName)
                .slice(0, 2)
                .join("")
                .toUpperCase();

    if (profileName) {

        profileName.textContent = fullName;
        profileName.title = fullName;

    }

    if (profileRole) {

        profileRole.textContent = roleLabel;

    }

    if (profileAvatar) {

        profileAvatar.textContent = initials;

    }

    if (notice) {

        notice.textContent =
            window.AdminConfig.environment === "development"
                ? "Local testing · Authentication verified"
                : "Authentication verified";

    }

    /* ===== Dashboard Logout Handler ===== */

    const logoutButton =
        document.getElementById("logoutButton");

    const gateLoginLink =
        sessionGate.querySelector(".session-gate-link");

    if (!logoutButton || !gateLoginLink) {
        throw new Error("Required logout elements missing");
    }

    let logoutInProgress = false;

    /* ===== Automatic Session Monitoring ===== */

    let dashboardLocked = false;
    let checkingSession = false;
    let hiddenForCheck = false;
    let visibilityVersion = 0;
    let monitorTimer = null;
    let sessionChannel = null;


    function lockDashboard() {

        clearProfilePasswords();

        dashboardLocked = true;

        window.AdminSession.lockLocal();

        closeSidebar(false);

        window.AdminUI?.closeAllPanels?.();
        layout.hidden = true;
        layout.inert = true;

        sessionGate.hidden = false;

        if (monitorTimer !== null) {

            window.clearInterval(monitorTimer);

            monitorTimer = null;

        }

    }


    let pausedPanel=null;
    function pauseDetails(){
        const panel=layout.querySelector("dialog.ne-side-panel[open]");
        if(!panel)return;
        if(panel.classList.contains("ne-confirm-status"))window.AdminUI.closePanel(panel);
        else{pausedPanel=panel;panel.close();}
    }

    async function checkActiveSession() {

        if (
            dashboardLocked ||
            logoutInProgress ||
            checkingSession ||
            document.hidden
        ) {
            return;
        }

        checkingSession = true;

        const initialVisibility = visibilityVersion;

        let recheck = false;

        try {

            const profile =
                await window.AdminSession.revalidate();

            if (dashboardLocked || logoutInProgress) {
                return;
            }

            // Reload when the verified profile changes

            if (
                profile.full_name !== verifiedProfile.full_name ||
                profile.role !== verifiedProfile.role
            ) {

                lockDashboard();

                gateTitle.textContent =
                    "Refreshing your profile";

                gateMessage.textContent =
                    "Your account details have changed.";

                gateSpinner.hidden = false;

                window.location.reload();

                return;

            }

            // If visibility changed during verification,
            // perform a fresh check before revealing the UI.

            if (visibilityVersion !== initialVisibility) {

                recheck = !document.hidden;

                return;

            }

            if (hiddenForCheck && !document.hidden) {

                sessionGate.hidden = true;

                layout.inert = false;
                layout.hidden = false;

                hiddenForCheck = false;
                retryButton.hidden=true;
                retryAction=()=>window.location.reload();
                if(pausedPanel?.isConnected && !pausedPanel.hidden && !pausedPanel.open)pausedPanel.showModal();
                pausedPanel=null;

            }

        } catch (error) {

            if (dashboardLocked || logoutInProgress) {
                return;
            }

            if(["SERVICE_UNAVAILABLE","REQUEST_TIMEOUT","NETWORK_ERROR","RATE_LIMITED"].includes(error?.code)){
                hiddenForCheck=true;
                pauseDetails();
                layout.inert=true;
                layout.hidden=true;
                sessionGate.hidden=false;
                gateSpinner.hidden=true;
                gateTitle.textContent="Session check paused";
                gateMessage.textContent=error.code==="RATE_LIMITED"?"Too many requests. Wait a minute before retrying.":"Unable to verify your session. Check the connection and retry.";
                retryButton.textContent="Retry connection";
                retryButton.hidden=false;
                retryAction=()=>{void checkActiveSession();};
                return;
            }
            retryAction=()=>window.location.reload();
            retryButton.textContent="Try again";
            lockDashboard();

            if (
                [
                    "SESSION_REQUIRED",
                    "UNAUTHORIZED",
                    "SESSION_MISMATCH",
                    "SESSION_CHANGED"
                ].includes(error?.code)
            ) {

                gateTitle.textContent = "Session ended";

                gateMessage.textContent =
                    "Please sign in again.";

                window.location.replace(
                    window.AdminConfig.loginPath
                );

                return;

            }

            if (error?.code === "ACCESS_DENIED") {

                showGateError(
                    "Your admin access is no longer authorized."
                );

            } else {

                showGateError(
                    "Your session could not be verified. Please check your connection and try again."
                );

            }

        } finally {

            checkingSession = false;

            if (recheck && !dashboardLocked && !document.hidden) {

                void checkActiveSession();

            }

        }

    }


    function handleVisibilityChange() {

        if (document.hidden) {
            clearProfilePasswords();
        }

        if (dashboardLocked || logoutInProgress) {
            return;
        }

        if (document.hidden) {

            visibilityVersion++;

            hiddenForCheck = true;

            closeSidebar(false); pauseDetails();
            layout.hidden = true;
            layout.inert = true;

            sessionGate.hidden = false;

            gateTitle.textContent =
                "Checking your session";

            gateMessage.textContent =
                "Please wait while we verify your admin access.";

            gateSpinner.hidden = false;

            retryButton.hidden = true;

            return;

        }

        void checkActiveSession();

    }


    /* ===== Password Change Logout ===== */

    async function handlePasswordChanged() {

        if (logoutInProgress) {
            return;
        }

        const logoutPromise = performLogout();

        gateTitle.textContent =
            "Password Updated Successfully";

        gateMessage.textContent =
            "Signing out. Please sign in again with your new password.";

        await logoutPromise;
    }


    async function performLogout() {

        if (logoutInProgress) {
            return;
        }

        logoutInProgress = true;

        lockDashboard();

        logoutButton.disabled = true;

        gateTitle.textContent = "Signing out";

        gateMessage.textContent =
            "Please wait while we securely end your session.";

        gateSpinner.hidden = false;
        retryButton.hidden = true;
        gateLoginLink.hidden = true;

        try {

            await window.AdminSession.signOut();

            try {

                sessionChannel?.postMessage("signed-out");

            } catch {

                // Other tabs will detect logout on revalidation.

            }

            window.location.replace(
                window.AdminConfig.loginPath
            );

        } catch {

            gateTitle.textContent =
                "Sign-out not confirmed";

            gateMessage.textContent =
                "Your Dashboard has been locked, but the server could not confirm logout. Please retry.";

            gateSpinner.hidden = true;

            retryButton.textContent = "Retry Logout";

            retryAction = performLogout;

            retryButton.hidden = false;

        } finally {

            logoutInProgress = false;

        }

    }


    /* ===== Cross-tab Session Synchronization ===== */

    if (typeof window.BroadcastChannel === "function") {

        try {

            sessionChannel = new BroadcastChannel(
                "nishant-enterprises-admin-session"
            );

            sessionChannel.addEventListener("message", event => {

                if (
                    event.data !== "signed-out" ||
                    dashboardLocked ||
                    logoutInProgress
                ) {
                    return;
                }

                lockDashboard();

                gateTitle.textContent = "Session ended";

                gateMessage.textContent =
                    "You have signed out in another tab.";

                window.location.replace(
                    window.AdminConfig.loginPath
                );

            });

        } catch {

            sessionChannel = null;

        }

    }


    // Recheck active visible Dashboard every 60 seconds

    monitorTimer = window.setInterval(() => {

        if (!document.hidden) {

            void checkActiveSession();

        }

    }, 60000);


    document.addEventListener(
        "visibilitychange",
        handleVisibilityChange
    );

    window.addEventListener("focus", () => {

        void checkActiveSession();

    });


    // Stop monitoring when this page is left

    window.addEventListener("pagehide", () => {

        clearProfilePasswords();

        dashboardLocked = true;

        window.AdminSession.lockLocal();

        if (monitorTimer !== null) {

            window.clearInterval(monitorTimer);

            monitorTimer = null;

        }

        sessionChannel?.close();

    });


    logoutButton.addEventListener("click", performLogout);
    const profileMenu = document.getElementById("profileMenu");
    document.getElementById("profileLogoutShortcut")?.addEventListener("click", () => {
        if (profileMenu) profileMenu.open = false;
        logoutButton.click();
    });
    document.getElementById("profilePasswordShortcut")?.addEventListener("click", () => {
        if (profileMenu) profileMenu.open = false;
        window.AdminUI.navigateAction("profile","password");
    });
    document.addEventListener("click", event => {
        if (profileMenu?.open && !profileMenu.contains(event.target)) profileMenu.open = false;
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && profileMenu?.open) {
            profileMenu.open = false;
            profileMenu.querySelector("summary")?.focus();
        }
    });

    logoutButton.disabled = false;


    sessionGate.hidden = true;
    layout.inert = false;
    layout.hidden = false;

    console.log(
        "Nishant Enterprises Admin UI initialized."
    );

})().catch(() => {

    const layout = document.getElementById("adminLayout");
    const gate = document.getElementById("sessionGate");
    const title = document.getElementById("sessionGateTitle");
    const message = document.getElementById("sessionGateMessage");
    const spinner = document.getElementById("sessionGateSpinner");
    const retry = document.getElementById("sessionRetry");

    if (layout) {
        window.AdminUI?.closeAllPanels?.();
        layout.hidden = true;
        layout.inert = true;
    }

    if (gate) gate.hidden = false;
    if (spinner) spinner.hidden = true;

    if (title) {
        title.textContent = "Unable to open Dashboard";
    }

    if (message) {
        message.textContent =
            "An unexpected error occurred. Please try again.";
    }

    if (retry) {

        retry.hidden = false;

        retry.onclick = () => {
            window.location.reload();
        };

    }

});
/* NE Admin Save v1 */
