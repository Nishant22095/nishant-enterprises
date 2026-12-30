"use strict";

/* ========================================
   NISHANT ENTERPRISES
   RESET PASSWORD CONTROLLER
======================================== */

(function () {

    /* ===== 1. Reset Link Parameters ===== */

    const url = new URL(window.location.href);

    const tokens = url.searchParams.getAll("token");

    const hasError = url.searchParams.has("error");

    let resetToken = tokens.length === 1
        ? tokens[0]
        : null;

    // Remove sensitive parameters from address bar

    url.search = "";
    url.hash = "";

    tokens.length = 0;

    try {

        window.history.replaceState(
            null,
            "",
            url.pathname
        );

    } catch {

        resetToken = null;

    }


    /* ===== 2. Page Elements ===== */

    const form =
        document.getElementById("resetForm");

    const fields =
        document.getElementById("resetFields");

    const message =
        document.getElementById("resetMessage");

    const title =
        document.getElementById("resetTitle");

    const description =
        document.getElementById("resetDescription");

    const preview =
        document.getElementById("resetPreviewNotice");

    const submitButton =
        document.getElementById("resetPasswordButton");


    /* ===== 3. Required Elements ===== */

    if (
        !form ||
        !fields ||
        !message ||
        !title ||
        !description ||
        !preview ||
        !submitButton
    ) {

        resetToken = null;
        return;

    }


    /* ===== 4. Default Locked State ===== */

    form.hidden = true;
    fields.disabled = true;
    submitButton.disabled = true;
    preview.hidden = true;


    /* ===== 5. Display Feedback ===== */

    function showMessage(text, type) {

        message.classList.remove(
            "is-error",
            "is-info",
            "is-success"
        );

        message.classList.add("is-" + type);

        message.textContent = text;
        message.hidden = false;

    }


    /* ===== 6. Invalid Reset Link ===== */

    function showInvalidLink() {

        resetToken = null;

        form.hidden = true;
        fields.disabled = true;

        title.textContent =
            "Invalid or Expired Link";

        description.textContent =
            "This password reset link cannot be used.";

        showMessage(
            "Please return to login and request a new password reset link.",
            "error"
        );

    }


    /* ===== 7. Clear Sensitive State ===== */

    window.addEventListener("pagehide", () => {

        resetToken = null;

        form.reset();
        form.hidden = true;
        fields.disabled = true;

    });

    window.addEventListener("pageshow", event => {

        if (event.persisted) {
            showInvalidLink();
        }

    });


    /* ===== 8. Prevent Normal Form Submission ===== */

    form.addEventListener("submit", event => {

        event.preventDefault();

    });


    /* ===== 9. Environment Check ===== */

    if (
        !window.AdminConfig?.enabled ||
        window.location.origin !== window.AdminConfig.origin
    ) {

        resetToken = null;

        title.textContent =
            "Password Reset Unavailable";

        description.textContent =
            "Password recovery is not enabled in this environment.";

        return;

    }


    /* ===== 10. Reset Link Structure Check ===== */

    if (
        hasError ||
        !resetToken ||
        !resetToken.trim() ||
        resetToken !== resetToken.trim() ||
        resetToken.length > 4096 ||
        /[\s\u0000-\u001F\u007F]/.test(resetToken)
    ) {

        showInvalidLink();

        return;

    }


    /* ===== 11. Password Validation Controller ===== */

    const newPassword =
        document.getElementById("newPassword");

    const confirmPassword =
        document.getElementById("confirmPassword");

    const newToggle =
        document.getElementById("newPasswordToggle");

    const confirmToggle =
        document.getElementById("confirmPasswordToggle");

    const strengthContainer =
        document.querySelector(".password-strength");

    const strengthLabel =
        document.getElementById("strengthLabel");

    const requirement =
        document.getElementById("passwordRequirement");

    const matchMessage =
        document.getElementById("passwordMatch");

    if (
        !newPassword ||
        !confirmPassword ||
        !newToggle ||
        !confirmToggle ||
        !strengthContainer ||
        !strengthLabel ||
        !requirement ||
        !matchMessage
    ) {

        showInvalidLink();

        return;

    }


    /* ===== 12. Password Visibility ===== */

    function setupVisibility(input, button, label) {

        button.addEventListener("click", () => {

            const visible = input.type === "password";

            input.type = visible ? "text" : "password";

            button.textContent = visible ? "Hide" : "Show";

            button.setAttribute(
                "aria-label",
                (visible ? "Hide " : "Show ") + label
            );

        });

    }

    setupVisibility(
        newPassword,
        newToggle,
        "new password"
    );

    setupVisibility(
        confirmPassword,
        confirmToggle,
        "confirm password"
    );


    /* ===== 13. Password Strength ===== */

    function calculateStrength(value) {

        const length = Array.from(value).length;

        if (!length) return "";

        if (length < 8 || !value.trim()) {
            return "weak";
        }

        let variety = 0;

        if (/[a-z]/.test(value)) variety++;
        if (/[A-Z]/.test(value)) variety++;
        if (/[0-9]/.test(value)) variety++;
        if (/[^a-zA-Z0-9\s]/.test(value)) variety++;

        const unique = new Set(value).size;

        if (unique < 4) return "weak";

        if (length >= 16 && unique >= 8) {
            return "strong";
        }

        if (length >= 12 && variety >= 3 && unique >= 8) {
            return "strong";
        }

        if (length >= 12 || variety >= 2) {
            return "medium";
        }

        return "weak";

    }


    /* ===== Password Reset Submission State ===== */

    const resetReady = true;

    let submitting = false;
    let resetCompleted = false;

    /* ===== 14. Field Validation ===== */

    function validatePasswords() {

        const password = newPassword.value;

        const confirmation = confirmPassword.value;

        const minimumLength =
            Array.from(password).length >= 8;

        const validPassword =
            minimumLength && Boolean(password.trim());

        const matched =
            validPassword &&
            confirmation.length > 0 &&
            password === confirmation;

        const strength = calculateStrength(password);

        strengthContainer.dataset.strength = strength;

        const labels = {
            weak: "Weak",
            medium: "Medium",
            strong: "Strong"
        };

        strengthLabel.textContent =
            labels[strength] || "Not entered";

        requirement.classList.toggle(
            "is-valid",
            validPassword
        );

        requirement.classList.toggle(
            "is-invalid",
            password.length > 0 && !validPassword
        );

        requirement.textContent =
            validPassword
                ? "Minimum 8 characters satisfied"
                : "At least 8 characters";

        newPassword.classList.toggle(
            "is-valid",
            validPassword
        );

        newPassword.classList.toggle(
            "is-invalid",
            password.length > 0 && !validPassword
        );

        confirmPassword.classList.toggle(
            "is-valid",
            matched
        );

        confirmPassword.classList.toggle(
            "is-invalid",
            confirmation.length > 0 && !matched
        );

        matchMessage.classList.remove(
            "is-match",
            "is-mismatch"
        );

        if (!confirmation) {

            matchMessage.textContent = "";

        } else if (!validPassword) {

            matchMessage.textContent =
                "Enter a valid new password first.";

            matchMessage.classList.add("is-mismatch");

        } else if (matched) {

            matchMessage.textContent =
                "Passwords match.";

            matchMessage.classList.add("is-match");

        } else {

            matchMessage.textContent =
                "Passwords do not match.";

            matchMessage.classList.add("is-mismatch");

        }

        newPassword.setAttribute(
            "aria-invalid",
            String(password.length > 0 && !validPassword)
        );

        confirmPassword.setAttribute(
            "aria-invalid",
            String(confirmation.length > 0 && !matched)
        );

        submitButton.disabled =
            !resetReady ||
            !matched ||
            submitting ||
            resetCompleted ||
            !resetToken;

        return matched;

    }


    /* ===== 15. Live Validation ===== */

    newPassword.addEventListener(
        "input",
        validatePasswords
    );

    confirmPassword.addEventListener(
        "input",
        validatePasswords
    );


    /* ===== 16. Password Reset Submission Controller ===== */

    function clearPasswordFields() {

        newPassword.value = "";
        confirmPassword.value = "";

        newPassword.type = "password";
        confirmPassword.type = "password";

        newToggle.textContent = "Show";
        confirmToggle.textContent = "Show";

        newToggle.setAttribute(
            "aria-label",
            "Show new password"
        );

        confirmToggle.setAttribute(
            "aria-label",
            "Show confirm password"
        );

    }


    function setSubmitting(value) {

        submitting = value;

        fields.disabled = value || resetCompleted;

        submitButton.disabled = true;

        form.setAttribute("aria-busy", String(value));

        submitButton.textContent = value
            ? "Resetting Password..."
            : "Reset Password";

    }


    function showResetSuccess() {

        resetCompleted = true;
        resetToken = null;

        clearPasswordFields();

        fields.disabled = true;
        submitButton.disabled = true;

        form.hidden = true;

        title.textContent =
            "Password Reset Successful";

        description.textContent =
            "Your password has been updated.";

        showMessage(
            "You can now sign in with your new password.",
            "success"
        );

    }


    async function handleResetSubmit(event) {

        event.preventDefault();

        if (
            !resetReady ||
            submitting ||
            resetCompleted ||
            !resetToken
        ) {
            return;
        }

        if (
            !form.reportValidity() ||
            !validatePasswords()
        ) {
            return;
        }

        const password = newPassword.value;

        setSubmitting(true);

        showMessage(
            "Updating your password...",
            "info"
        );

        try {

            const result =
                await window.AdminAPI.resetPassword(
                    resetToken,
                    password
                );

            if (result?.success !== true) {
                throw new Error("Reset not confirmed");
            }

            showResetSuccess();

        } catch (error) {

            clearPasswordFields();

            switch (error.code) {

                case "INVALID_RESET_TOKEN":

                    showInvalidLink();
                    break;

                case "INVALID_PASSWORD":

                    showMessage(
                        "Please enter a valid password of at least 8 characters.",
                        "error"
                    );

                    break;

                case "RATE_LIMITED":

                    showMessage(
                        "Too many attempts. Please wait before trying again.",
                        "error"
                    );

                    break;

                case "NETWORK_ERROR":
                case "REQUEST_TIMEOUT":

                    showMessage(
                        "The password update could not be confirmed. Check your connection and try signing in before requesting another link.",
                        "error"
                    );

                    break;

                case "REQUEST_FAILED":
                case "UNAUTHORIZED":
                case "ACCESS_DENIED":

                    showMessage(
                        "The reset request was rejected. Check your password requirements or request a new reset link.",
                        "error"
                    );

                    break;

                default:

                    showMessage(
                        "Password reset could not be confirmed. Please try signing in or request a new link.",
                        "error"
                    );

            }

        } finally {

            setSubmitting(false);

            if (!resetCompleted && resetToken) {

                validatePasswords();

            } else {

                fields.disabled = true;
                submitButton.disabled = true;

            }

        }

    }


    form.addEventListener(
        "submit",
        handleResetSubmit
    );


    /* ===== 17. Initialize Password Form ===== */

    if (
        typeof window.AdminAPI?.resetPassword !== "function"
    ) {

        showMessage(
            "Password reset service is unavailable.",
            "error"
        );

        return;

    }

    title.textContent = "Reset Password";

    description.textContent =
        "Create a new password for your admin account.";

    form.hidden = false;

    fields.disabled = false;

    validatePasswords();

    if (!resetReady) {

        showMessage(
            "Local testing only. Password submission is disabled.",
            "info"
        );

    } else {

        message.hidden = true;
        message.textContent = "";

    }

})();
