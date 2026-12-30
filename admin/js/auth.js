"use strict";

/* ========================================
   NISHANT ENTERPRISES
   ADMIN LOGIN CONTROLLER
======================================== */

(function () {

    /* ===== 1. Form Elements ===== */

    const form =
        document.getElementById("loginForm");

    const fields =
        document.getElementById("loginFields");

    const emailInput =
        document.getElementById("email");

    const passwordInput =
        document.getElementById("password");

    const passwordToggle =
        document.getElementById("passwordToggle");

    const loginButton =
        document.getElementById("loginButton");

    const messageBox =
        document.getElementById("loginMessage");

    const previewNotice =
        document.getElementById("authPreviewNotice");


    /* ===== 2. Required Elements Check ===== */

    if (
        !form ||
        !fields ||
        !emailInput ||
        !passwordInput ||
        !passwordToggle ||
        !loginButton ||
        !messageBox ||
        !previewNotice
    ) {

        return;

    }


    /* ===== 3. Login State ===== */

    let isSubmitting = false;


    /* ===== 4. Display Feedback ===== */

    function showMessage(message, type = "info") {

        messageBox.classList.remove(
            "is-info",
            "is-success",
            "is-error"
        );

        messageBox.classList.add(
            `is-${type}`
        );

        messageBox.hidden = false;

        messageBox.textContent = message;

    }


    /* ===== 5. Clear Feedback ===== */

    function clearMessage() {

        messageBox.hidden = true;

        messageBox.textContent = "";

        messageBox.classList.remove(
            "is-info",
            "is-success",
            "is-error"
        );

    }


    /* ===== 6. Loading State ===== */

    function setLoading(state) {

        isSubmitting = state;

        fields.disabled = state;

        form.setAttribute(
            "aria-busy",
            String(state)
        );

        loginButton.textContent = state
            ? "Signing In..."
            : "Sign In";

    }


    /* ===== 7. Password Visibility ===== */

    function setPasswordVisibility(visible) {

        passwordInput.type = visible
            ? "text"
            : "password";

        passwordToggle.textContent = visible
            ? "Hide"
            : "Show";

        passwordToggle.setAttribute(

            "aria-label",

            visible
                ? "Hide password"
                : "Show password"

        );

    }

    passwordToggle.addEventListener(
        "click",
        () => {

            setPasswordVisibility(
                passwordInput.type === "password"
            );

        }
    );


    /* ===== 8. Login Error Messages ===== */

    function getLoginError(error, stage) {
        if(["SERVICE_UNAVAILABLE","NETWORK_ERROR","REQUEST_TIMEOUT"].includes(error.code)){
            const step=stage==="authorization"?"Admin access check":"Sign-in service";
            return step+" temporarily unavailable ("+(error.status||error.code)+"). Check your connection and server, then re-enter your password and try again.";
        }

        switch (error.code) {

            case "UNAUTHORIZED":

                return stage === "authorization"

                    ? "The backend did not accept the authentication token."

                    : "Unable to sign in. Please check your email and password.";

            case "ACCESS_DENIED":

                return "This account is not authorized to access the Admin Panel.";

            case "RATE_LIMITED":

                return "Too many requests. Please wait before trying again.";

            case "SESSION_REQUIRED":

                return "The authentication session could not be established.";

            case "TOKEN_UNAVAILABLE":

                return "The authentication service did not provide a valid JWT.";

            case "SESSION_MISMATCH":

                return "The authentication session could not be verified.";

            case "NETWORK_ERROR":

                return "Connection failed. Please check your internet connection and backend server.";

            case "REQUEST_TIMEOUT":

                return "The request timed out. Please try again.";

            case "SERVICE_UNAVAILABLE":

                return "The authentication service is temporarily unavailable.";

            case "INVALID_PROFILE":

                return "The admin profile could not be verified.";

            case "SESSION_CLEANUP_FAILED":

                return "An incomplete session could not be cleared. Please reload before trying again.";

            case "SESSION_BUSY":

                return "A session operation is already in progress.";

            case "CONFIGURATION_DISABLED":

                return "Authentication is not available in this environment.";

            default:

                return "Unable to complete sign-in. Please try again.";

        }

    }


    /* ===== 9. Permanent Session Login ===== */

    async function handleLogin(event) {

        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        clearMessage();

        if (!form.reportValidity()) {
            return;
        }

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        let redirecting = false;
        let cleanupFailed = false;

        setLoading(true);

        setPasswordVisibility(false);

        passwordInput.value = "";

        showMessage(
            "Verifying your credentials and admin access...",
            "info"
        );

        try {

            await window.AdminSession.signIn(
                email,
                password
            );

            showMessage(
                "Sign-in successful. Opening Dashboard...",
                "success"
            );

            window.location.replace(
                window.AdminConfig.dashboardPath
            );

            redirecting = true;

        } catch (error) {

            cleanupFailed =
                error.code === "SESSION_CLEANUP_FAILED";

            showMessage(
                getLoginError(
                    error,
                    error.sessionStage || "authentication"
                ),
                "error"
            );

        } finally {

            passwordInput.value = "";

            setPasswordVisibility(false);

            if (!redirecting) {
                setLoading(false);
            }

            if (cleanupFailed) {
                fields.disabled = true;
            }

        }

    }


    /* ===== 10. Initialize Login Page ===== */

    form.addEventListener(
        "submit",
        handleLogin
    );


    async function initializeLogin() {

        if (
            !window.AdminConfig?.enabled ||
            typeof window.AdminSession?.signIn !== "function" ||
            typeof window.AdminSession?.restore !== "function" ||
            typeof window.AdminSession?.signOut !== "function"
        ) {

            fields.disabled = true;

            previewNotice.textContent =
                "Authentication is available only on the configured website.";

            return;

        }

        previewNotice.hidden = true;

        form.removeAttribute("aria-describedby");

        setPasswordVisibility(false);

        let redirecting = false;
        let cleanupFailed = false;

        setLoading(true);

        loginButton.textContent = "Checking Session...";

        showMessage(
            "Checking existing session...",
            "info"
        );

        try {

            const profile =
                await window.AdminSession.restore();

            if (profile) {

                showMessage(
                    "Session verified. Opening Dashboard...",
                    "success"
                );

                window.location.replace(
                    window.AdminConfig.dashboardPath
                );

                redirecting = true;

                return;

            }

            clearMessage();

        } catch (error) {

            if (
                ["ACCESS_DENIED", "UNAUTHORIZED", "INVALID_PROFILE"]
                    .includes(error.code)
            ) {

                try {

                    await window.AdminSession.signOut();

                } catch {

                    cleanupFailed = true;

                    showMessage(
                        "The existing session could not be cleared. Please reload before retrying.",
                        "error"
                    );

                    return;

                }

            }

            showMessage(
                getLoginError(error, "authorization"),
                "error"
            );

        } finally {

            if (!redirecting) {
                setLoading(false);
            }

            if (cleanupFailed) {
                fields.disabled = true;
            }

        }

    }


    /* ===== Login Password Cleanup ===== */

    function clearLoginPassword() {

        passwordInput.value = "";

        setPasswordVisibility(false);

    }

    window.addEventListener(
        "pagehide",
        clearLoginPassword
    );

    window.addEventListener("pageshow", event => {

        if (event.persisted) {
            window.location.reload();
        }

    });


    initializeLogin().catch(() => {

        fields.disabled = true;

        showMessage(
            "Login initialization failed. Please reload the page.",
            "error"
        );

    });

})();


/* ===== Forgot Password View Controller ===== */

(function () {

    const card = document.querySelector(".auth-card");

    const loginView =
        document.getElementById("loginView");

    const forgotView =
        document.getElementById("forgotView");

    const forgotButton =
        document.getElementById("forgotPasswordButton");

    const backButton =
        document.getElementById("backToLogin");

    const forgotForm =
        document.getElementById("forgotForm");

    const email =
        document.getElementById("email");

    const forgotEmail =
        document.getElementById("forgotEmail");

    const password =
        document.getElementById("password");

    const passwordToggle =
        document.getElementById("passwordToggle");

    const loginMessage =
        document.getElementById("loginMessage");

    const loginFields =
        document.getElementById("loginFields");

    if (
        !card ||
        !loginView ||
        !forgotView ||
        !forgotButton ||
        !backButton ||
        !forgotForm ||
        !email ||
        !forgotEmail ||
        !password ||
        !passwordToggle ||
        !loginFields ||
        !window.AdminConfig?.enabled
    ) {
        return;
    }

    const originalTitle = document.title;

    function openRecovery() {

        if (loginFields.disabled) {
            return;
        }

        password.value = "";
        password.type = "password";

        passwordToggle.textContent = "Show";

        passwordToggle.setAttribute(
            "aria-label",
            "Show password"
        );

        if (loginMessage) {
            loginMessage.hidden = true;
            loginMessage.textContent = "";
        }

        forgotEmail.value = email.value.trim();

        loginView.hidden = true;
        forgotView.hidden = false;

        card.setAttribute(
            "aria-labelledby",
            "forgotTitle"
        );

        document.title =
            "Forgot Password | Nishant Enterprises";

        forgotEmail.focus();

    }

    function openLogin() {

        forgotView.hidden = true;
        loginView.hidden = false;

        forgotForm.reset();

        card.setAttribute(
            "aria-labelledby",
            "loginTitle"
        );

        document.title = originalTitle;

        email.focus();

    }

    forgotButton.addEventListener(
        "click",
        openRecovery
    );

    backButton.addEventListener(
        "click",
        openLogin
    );

    /* ===== Password Recovery Submit Handler ===== */

    const sendButton =
        document.getElementById("sendResetButton");

    const recoveryMessage =
        document.getElementById("forgotMessage");

    const recoveryPreview =
        document.querySelector(".recovery-preview");

    // Enable after the reset page is ready
    const recoveryReady = true;

    let sending = false;
    let cooldownUntil = 0;
    let cooldownTimer = null;

    if (!sendButton || !recoveryMessage) {
        return;
    }

    function showRecoveryMessage(message, type) {

        recoveryMessage.classList.remove(
            "is-info",
            "is-error",
            "is-success"
        );

        recoveryMessage.classList.add("is-" + type);

        recoveryMessage.textContent = message;
        recoveryMessage.hidden = false;

    }

    function updateRecoveryButton() {

        const remaining = Math.max(
            0,
            Math.ceil((cooldownUntil - Date.now()) / 1000)
        );

        sendButton.disabled =
            !recoveryReady ||
            sending ||
            remaining > 0;

        sendButton.textContent = sending
            ? "Sending..."
            : remaining > 0
                ? "Resend in " + remaining + "s"
                : "Send Reset Link";

        if (!remaining && cooldownTimer !== null) {

            clearInterval(cooldownTimer);
            cooldownTimer = null;

        }

    }

    function startCooldown() {

        cooldownUntil = Date.now() + 60000;

        if (cooldownTimer !== null) {
            clearInterval(cooldownTimer);
        }

        cooldownTimer = setInterval(
            updateRecoveryButton,
            1000
        );

        updateRecoveryButton();

    }

    async function handleRecoverySubmit(event) {

        event.preventDefault();

        if (
            !recoveryReady ||
            sending ||
            Date.now() < cooldownUntil
        ) {
            return;
        }

        if (!forgotForm.reportValidity()) {
            return;
        }

        const emailValue = forgotEmail.value.trim();

        sending = true;

        backButton.disabled = true;
        forgotEmail.disabled = true;

        forgotForm.setAttribute("aria-busy", "true");

        updateRecoveryButton();

        showRecoveryMessage(
            "Processing your request...",
            "info"
        );

        try {

            await window.AdminAPI.requestPasswordReset(
                emailValue
            );

            showRecoveryMessage(
                "If an eligible account exists, a password reset link will be sent to your email. Please check your inbox and spam folder.",
                "success"
            );

            startCooldown();

        } catch (error) {

            switch (error.code) {

                case "INVALID_INPUT":

                    showRecoveryMessage(
                        "Please enter a valid email address.",
                        "error"
                    );

                    break;

                case "RATE_LIMITED":

                    showRecoveryMessage(
                        "Too many requests. Please wait before trying again.",
                        "error"
                    );

                    startCooldown();

                    break;

                case "NETWORK_ERROR":
                case "REQUEST_TIMEOUT":

                    showRecoveryMessage(
                        "Connection failed. Please check your internet connection and try again.",
                        "error"
                    );

                    break;

                default:

                    showRecoveryMessage(
                        "Unable to process the request. Please try again later.",
                        "error"
                    );

            }

        } finally {

            sending = false;

            backButton.disabled = false;
            forgotEmail.disabled = false;

            forgotForm.setAttribute("aria-busy", "false");

            updateRecoveryButton();

        }

    }

    forgotForm.addEventListener(
        "submit",
        handleRecoverySubmit
    );

    backButton.addEventListener("click", () => {

        recoveryMessage.hidden = true;
        recoveryMessage.textContent = "";

    });

    if (recoveryPreview) {

        recoveryPreview.hidden = recoveryReady;

        if (!recoveryReady) {

            recoveryPreview.textContent =
                "Password recovery is being configured.";

        }

    }

    updateRecoveryButton();

    forgotButton.disabled = false;

})();


/* ===== Employee Email Verification (OTP) ===== */
(function () {
    "use strict";

    const card = document.querySelector(".auth-card");
    const login = document.getElementById("loginView");
    const forgot = document.getElementById("forgotView");
    const fields = document.getElementById("loginFields");
    const loginEmail = document.getElementById("email");
    const loginPassword = document.getElementById("password");
    const passwordToggle = document.getElementById("passwordToggle");
    const loginMessage = document.getElementById("loginMessage");
    const options = login?.querySelector(".auth-options");

    if (!window.AdminConfig?.enabled || !card || !login || !forgot || !fields ||
        !loginEmail || !loginPassword || !passwordToggle || !options) return;

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    const open = el("button", "forgot-password", "Verify Email");
    open.type = "button";
    options.prepend(open);

    const view = el("div", "auth-content");
    view.hidden = true;
    const heading = el("div", "auth-heading");
    const title = el("h1", "", "Verify Email");
    title.id = "employeeVerifyTitle";
    heading.append(title, el("p", "", "Enter the code sent to your invited email address."));
    const message = el("div", "auth-message");
    message.hidden = true;
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");

    const form = el("form", "auth-form");
    form.method = "post";
    const fieldset = el("fieldset", "auth-fields");
    const legend = el("legend", "visually-hidden", "Email verification");
    const emailGroup = el("div", "form-group");
    const emailLabel = el("label", "form-label", "Email Address");
    emailLabel.htmlFor = "employeeVerifyEmail";
    const email = el("input", "form-control");
    email.id = "employeeVerifyEmail";
    email.type = "email";
    email.required = true;
    email.maxLength = 254;
    email.autocomplete = "email";
    email.placeholder = "Enter your invited email";
    emailGroup.append(emailLabel, email);

    const codeGroup = el("div", "form-group");
    const codeLabel = el("label", "form-label", "6-digit verification code");
    codeLabel.htmlFor = "employeeVerifyCode";
    const code = el("input", "form-control");
    code.id = "employeeVerifyCode";
    code.type = "text";
    code.inputMode = "numeric";
    code.autocomplete = "one-time-code";
    code.pattern = "[0-9]{6}";
    code.maxLength = 6;
    code.required = true;
    code.placeholder = "Enter verification code";
    codeGroup.append(codeLabel, code);

    const send = el("button", "forgot-password", "Send / Resend Code");
    send.type = "button";
    const sendGroup = el("div", "auth-options");
    sendGroup.append(send);
    const submit = el("button", "btn btn-primary auth-submit", "Verify Email");
    submit.type = "submit";
    fieldset.append(legend, emailGroup, codeGroup, sendGroup, submit);
    form.append(fieldset);

    const footer = el("footer", "auth-footer");
    const back = el("button", "back-to-login", "Back to Login");
    back.type = "button";
    footer.append(back);
    view.append(heading, message, form, footer);
    forgot.after(view);

    const originalTitle = document.title;
    let busy = false;
    let cooldown = 0;
    let timer = null;
    function show(text, type) {
        message.className = "auth-message is-" + type;
        message.hidden = false;
        message.textContent = text;
    }
    function refreshButtons() {
        const seconds = Math.max(0, Math.ceil((cooldown - Date.now()) / 1000));
        send.disabled = busy || seconds > 0;
        send.textContent = seconds ? "Resend in " + seconds + "s" : "Send / Resend Code";
        submit.disabled = busy;
        back.disabled = busy;
        email.disabled = busy;
        code.disabled = busy;
        if (!seconds && timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    }
    function startCooldown() {
        cooldown = Date.now() + 60000;
        if (timer !== null) clearInterval(timer);
        timer = setInterval(refreshButtons, 1000);
        refreshButtons();
    }
    async function request(path, payload) {
        const response = await fetch("/api/auth/verification/" + path, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            credentials: "omit",
            cache: "no-store",
            redirect: "error",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(45000),
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw Object.assign(new Error("REQUEST_FAILED"), { status: response.status });
        const result = await response.json();
        if (result?.success !== true) throw new Error("INVALID_RESPONSE");
    }

    open.addEventListener("click", () => {
        if (fields.disabled || busy) return;
        loginPassword.value = "";
        loginPassword.type = "password";
        passwordToggle.textContent = "Show";
        passwordToggle.setAttribute("aria-label", "Show password");
        if (loginMessage) { loginMessage.hidden = true; loginMessage.textContent = ""; }
        email.value = loginEmail.value.trim();
        code.value = "";
        message.hidden = true;
        login.hidden = true;
        forgot.hidden = true;
        view.hidden = false;
        card.setAttribute("aria-labelledby", title.id);
        document.title = "Verify Email | Nishant Enterprises";
        refreshButtons();
        email.focus();
    });
    back.addEventListener("click", () => {
        if (busy) return;
        loginEmail.value = email.value.trim();
        form.reset();
        message.hidden = true;
        view.hidden = true;
        login.hidden = false;
        card.setAttribute("aria-labelledby", "loginTitle");
        document.title = originalTitle;
        loginEmail.focus();
    });

    send.addEventListener("click", async () => {
        if (busy || Date.now() < cooldown || !email.reportValidity()) return;
        const address = email.value.trim();
        busy = true;
        code.value = "";
        refreshButtons();
        show("Requesting a new code...", "info");
        try {
            await request("send", { email: address });
            show("If an eligible account exists, a code will be sent. Check your inbox and spam.", "success");
            startCooldown();
        } catch (error) {
            if (error.status === 429) startCooldown();
            show("Unable to request a code right now. Please wait and try again.", "error");
        } finally {
            busy = false;
            refreshButtons();
        }
    });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (busy || !form.reportValidity()) return;
        const address = email.value.trim();
        const otp = code.value;
        busy = true;
        refreshButtons();
        code.value = "";
        show("Verifying email...", "info");
        try {
            await request("verify", { email: address, otp });
            show("Email verified. Return to login after the business owner activates your account.", "success");
        } catch (error) {
            show(error.status === 400 ? "Invalid or expired code. Request a fresh code." :
                error.status === 429 ? "Too many attempts. Please wait." :
                    "Verification is temporarily unavailable. Please try again.", "error");
        } finally {
            busy = false;
            refreshButtons();
        }
    });
    window.addEventListener("pagehide", () => { code.value = ""; });
    window.addEventListener("pageshow", event => { if (event.persisted) code.value = ""; });
})();
/* NE Admin Save v1 */
