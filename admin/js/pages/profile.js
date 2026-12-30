"use strict";

/* ========================================
   NISHANT ENTERPRISES
   MY PROFILE MODULE
======================================== */

(function () {

    function createElement(tag, className, text) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;

    }


    function getInitials(name) {

        const parts = name.trim().split(/\s+/);

        return (
            parts.length > 1
                ? parts.slice(0, 2)
                    .map(part => Array.from(part)[0])
                    .join("")
                : Array.from(name.trim())
                    .slice(0, 2)
                    .join("")
        ).toUpperCase();

    }


    function createDetail(label, value) {

        const item = createElement(
            "div",
            "profile-detail"
        );

        item.appendChild(
            createElement(
                "dt",
                "profile-detail-label",
                label
            )
        );

        item.appendChild(
            createElement(
                "dd",
                "profile-detail-value",
                value
            )
        );

        return item;

    }


    function render(container, onPasswordChanged) {

        const profile =
            window.AdminSession?.getProfile();

        if (
            !container ||
            !profile ||
            typeof profile.full_name !== "string" ||
            !profile.full_name.trim() ||
            !["owner", "admin"].includes(profile.role)
        ) {
            throw new Error("Verified profile required");
        }

        const role = profile.role === "owner"
            ? "Owner"
            : "Admin";

        const heading = createElement(
            "div",
            "page-heading"
        );

        heading.appendChild(
            createElement("h2", "", "My Profile")
        );

        const card = createElement(
            "section",
            "card admin-profile-card"
        );

        card.setAttribute(
            "aria-label",
            "Your account details"
        );

        const identity = createElement(
            "div",
            "admin-profile-identity"
        );

        const avatar = createElement(
            "div",
            "admin-profile-avatar",
            getInitials(profile.full_name)
        );

        avatar.setAttribute("aria-hidden", "true");

        const identityInfo = createElement(
            "div",
            "admin-profile-identity-info"
        );

        identityInfo.appendChild(
            createElement(
                "h3",
                "admin-profile-name",
                profile.full_name
            )
        );

        identityInfo.appendChild(
            createElement(
                "span",
                "admin-profile-status",
                "Active Account"
            )
        );

        identity.append(avatar, identityInfo);
        const edit=createElement("button","btn ne-edit-profile","Edit Profile");
        edit.type="button";
        edit.setAttribute("aria-haspopup","dialog");
        identity.append(edit);
        const dialog=createElement("dialog","card ne-detail ne-enquiries ne-name-panel");
        dialog.hidden=true;
        const header=createElement("div","ne-list-header");
        const close=createElement("button","btn btn-secondary","Close");
        close.type="button";
        window.AdminUI.styleControl(close);
        header.append(createElement("h3","","Edit Profile"),close);
        const form=createElement("form","ne-editor");
        const label=createElement("label","ne-field");
        const input=createElement("input");
        input.required=true;
        input.minLength=2;
        input.maxLength=100;
        input.autocomplete="name";
        input.name="full_name";
        label.append(createElement("span","","Full Name"),input);
        const hint=createElement("p","ne-muted","This name appears in the admin panel. Your email and role stay the same.");
        const message=createElement("div","ne-message ne-error");
        message.setAttribute("role","alert");
        const save=createElement("button","btn btn-primary","Save Changes");
        save.type="submit";
        const footer=createElement("div","ne-actions ne-form-footer");
        footer.append(save);
        form.append(label,hint,message,footer);
        dialog.append(header,form);
        card.append(dialog);
        window.AdminUI.preparePanel(dialog);
        let saving=false;
        function syncName(){
            const name=input.value.trim();
            input.setCustomValidity(name.length<2 || /[\x00-\x1f\x7f]/.test(input.value) ? "Enter a valid name of at least two characters." : "");
            save.disabled=saving || name===profile.full_name.trim();
            close.disabled=input.disabled=saving;
        }
        edit.addEventListener("click",()=>{
            if(saving || window.AdminSession.getProfile()!==profile)return;
            input.value=profile.full_name;
            message.textContent="";
            syncName();
            window.AdminUI.openPanel(dialog);
            input.focus();
            input.select();
        });
        close.addEventListener("click",()=>{
            if(saving)return;
            window.AdminUI.closePanel(dialog);
            edit.focus();
        });
        input.addEventListener("input",()=>{message.textContent="";syncName();});
        form.addEventListener("submit",async event=>{
            event.preventDefault();
            if(saving || !dialog.open || window.AdminSession.getProfile()!==profile)return;
            syncName();
            if(save.disabled || !form.reportValidity())return;
            const name=input.value.trim();
            saving=true;
            syncName();
            save.textContent="Saving…";
            try{
                const result=await window.AdminSession.getProtected("/auth/me",{method:"PATCH",body:{full_name:name}});
                if(!result?.success || String(result.data?.id)!==String(profile.id) || result.data.full_name!==name)throw Error("UPDATE_UNCONFIRMED");
                if(dialog.isConnected && window.AdminSession.getProfile()===profile){
                    window.AdminUI.closePanel(dialog);
                    window.location.reload();
                }
            }catch(error){
                message.textContent=error.status===409?"Profile changed. Reload before trying again.":error.status===404?"Restart the updated backend and try again.":"Save not confirmed. Refresh your profile before retrying.";
            }finally{
                saving=false;
                save.textContent="Save Changes";
                syncName();
            }
        });


        const details = createElement(
            "dl",
            "admin-profile-details"
        );

        details.append(

            createDetail(
                "Full Name",
                profile.full_name
            ),

            createDetail(
                "Account Role",
                role
            )

        );

        card.append(identity, details);
        card.classList.add("ne-account-profile");
        if (window.AdminPermissions.canPerform("employees.view")) {
            window.AdminSession.getProtected("/employees").then(result => {
                if (!card.isConnected || window.AdminSession.getProfile() !== profile ||
                    result?.success !== true || !Array.isArray(result.data)) return;
                const self = result.data.find(item => String(item.id) === String(profile.id));
                if (!self) return;
                const pretty = value => {
                    const date = new Date(value);
                    return value && Number.isFinite(date.getTime()) ? date.toLocaleString("en-IN", {
                        timeZone:"Asia/Kolkata", day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"
                    }) : "Not available";
                };
                details.append(createDetail("Email Address",self.email || "Not available"),
                    createDetail("Email Verification",self.email_verified ? "Verified" : "Not verified"),
                    createDetail("Account Created",pretty(self.created_at)),
                    createDetail("Last Login (IST)",pretty(self.last_login_at)));
            }).catch(() => {});
        }

        window.AdminUI.prepareHeader(heading);
        container.replaceChildren(
            heading,
            card,
            createSecurityCard(onPasswordChanged)
        );
        if (window.AdminUI.consumeAction("profile","password")) {
            container.querySelector(".security-open-button")?.click();
        }

    }



    /* ===== Account Security Module ===== */

    function createSecurityCard(onPasswordChanged) {

        const security = createElement(
            "section",
            "card admin-profile-card profile-security"
        );

        const header = createElement(
            "div",
            "security-header"
        );

        const heading = createElement(
            "h3",
            "security-title",
            "Account Security"
        );

        const openButton = createElement(
            "button",
            "security-open-button",
            "Change Password"
        );

        openButton.type = "button";

        openButton.setAttribute(
            "aria-expanded", "false"
        );

        openButton.setAttribute(
            "aria-controls", "changePasswordForm"
        );

        header.append(heading, openButton);

        const form = createElement(
            "form",
            "change-password-form"
        );

        form.id = "changePasswordForm";
        form.method = "post";
        form.hidden = true;

        /* ===== Password Submission State ===== */

        const changePasswordReady = true;

        let passwordSubmitting = false;

        let passwordCompleted = false;

        let passwordRevision = 0;

        const notice = createElement(
            "p",
            "security-notice",
            "Local testing only. Password updates are disabled."
        );

        form.appendChild(notice);

        const inputs = [];
        const toggles = [];

        function createPasswordField(id, labelText, autocomplete) {

            const group = createElement(
                "div",
                "security-field"
            );

            const label = createElement(
                "label",
                "security-label",
                labelText
            );

            label.htmlFor = id;

            const wrapper = createElement(
                "div",
                "security-input-wrapper"
            );

            const input = createElement(
                "input",
                "security-input"
            );

            input.id = id;
            input.type = "password";
            input.required = true;
            input.autocomplete = autocomplete;

            input.placeholder =
                id === "changeConfirmPassword"
                    ? "Re-enter new password"
                    : "Enter " + labelText.toLowerCase();

            if (autocomplete === "new-password") {
                input.minLength = 8;
            }

            const toggle = createElement(
                "button",
                "security-toggle",
                "Show"
            );

            toggle.type = "button";

            function setVisibility(visible) {

                input.type = visible
                    ? "text"
                    : "password";

                toggle.textContent = visible
                    ? "Hide"
                    : "Show";

                toggle.setAttribute(
                    "aria-label",
                    (visible ? "Hide " : "Show ") +
                    labelText.toLowerCase()
                );
            }

            toggle.addEventListener("click", () => {
                setVisibility(input.type === "password");
            });

            setVisibility(false);

            inputs.push(input);
            toggles.push(setVisibility);

            wrapper.append(input, toggle);
            group.append(label, wrapper);
            form.appendChild(group);

            return input;
        }

        const currentPassword = createPasswordField(
            "currentPassword",
            "Current Password",
            "current-password"
        );

        const newPassword = createPasswordField(
            "changeNewPassword",
            "New Password",
            "new-password"
        );

        const strength = createElement(
            "div",
            "security-strength"
        );

        const strengthHeader = createElement(
            "div",
            "security-strength-header"
        );

        const strengthLabel = createElement(
            "span",
            "security-strength-label",
            "Not entered"
        );

        strengthHeader.append(
            createElement(
                "span", "", "Password Strength"
            ),
            strengthLabel
        );

        const track = createElement(
            "div",
            "security-strength-track"
        );

        const fill = createElement(
            "div",
            "security-strength-fill"
        );

        track.appendChild(fill);

        const requirement = createElement(
            "p",
            "security-requirement",
            "At least 8 characters"
        );

        strength.append(
            strengthHeader,
            track,
            requirement
        );

        form.appendChild(strength);

        const confirmPassword = createPasswordField(
            "changeConfirmPassword",
            "Confirm New Password",
            "new-password"
        );

        const feedback = createElement(
            "p",
            "security-feedback"
        );

        feedback.id = "changePasswordFeedback";
        feedback.setAttribute("role", "status");

        newPassword.setAttribute(
            "aria-describedby",
            feedback.id
        );

        confirmPassword.setAttribute(
            "aria-describedby",
            feedback.id
        );

        form.appendChild(feedback);

        const actions = createElement(
            "div",
            "security-actions"
        );

        const cancelButton = createElement(
            "button",
            "security-cancel",
            "Cancel"
        );

        cancelButton.type = "button";

        const updateButton = createElement(
            "button",
            "security-update",
            "Update Password"
        );

        updateButton.type = "submit";
        updateButton.disabled = true;

        actions.append(cancelButton, updateButton);
        form.appendChild(actions);

        /* ===== Password Strength ===== */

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

            if (
                unique >= 8 &&
                (
                    length >= 16 ||
                    (length >= 12 && variety >= 3)
                )
            ) {
                return "strong";
            }

            if (length >= 12 || variety >= 2) {
                return "medium";
            }

            return "weak";
        }

        /* ===== Live Validation ===== */

        function validatePasswords() {

            const current = currentPassword.value;
            const next = newPassword.value;
            const confirmation = confirmPassword.value;

            const valid =
                Array.from(next).length >= 8 &&
                Boolean(next.trim());

            const samePassword =
                Boolean(next) && current === next;

            const matched =
                valid &&
                Boolean(current) &&
                Boolean(confirmation) &&
                next === confirmation &&
                !samePassword;

            const level = calculateStrength(next);

            strength.dataset.strength = level;

            strengthLabel.textContent = {
                weak: "Weak",
                medium: "Medium",
                strong: "Strong"
            }[level] || "Not entered";

            requirement.textContent = valid
                ? "Minimum 8 characters satisfied"
                : "At least 8 characters";

            requirement.classList.toggle(
                "is-valid", valid
            );

            requirement.classList.toggle(
                "is-invalid", Boolean(next) && !valid
            );

            feedback.classList.remove(
                "is-valid",
                "is-invalid"
            );

            if (samePassword) {

                feedback.textContent =
                    "New password must be different from your current password.";

                feedback.classList.add("is-invalid");

            } else if (confirmation && !valid) {

                feedback.textContent =
                    "Enter a valid new password first.";

                feedback.classList.add("is-invalid");

            } else if (
                confirmation &&
                next !== confirmation
            ) {

                feedback.textContent =
                    "Passwords do not match.";

                feedback.classList.add("is-invalid");

            } else if (matched) {

                feedback.textContent =
                    "Passwords match.";

                feedback.classList.add("is-valid");

            } else {

                feedback.textContent = "";
            }

            newPassword.setAttribute(
                "aria-invalid",
                String(Boolean(next) && (!valid || samePassword))
            );

            confirmPassword.setAttribute(
                "aria-invalid",
                String(Boolean(confirmation) && next !== confirmation)
            );

            updateButton.disabled =
                !changePasswordReady ||
                !matched ||
                passwordSubmitting ||
                passwordCompleted;

            return matched;
        }

        inputs.forEach(input => {
            input.addEventListener(
                "input",
                validatePasswords
            );
        });

        /* ===== Sensitive Field Cleanup ===== */

        function clearPasswordFields() {

            inputs.forEach(input => {
                input.value = "";
            });

            toggles.forEach(setVisibility => {
                setVisibility(false);
            });

            validatePasswords();
        }

        /* ===== Expand and Collapse ===== */

        /* ===== Navigation Password Cleanup ===== */

        form.addEventListener(
            "admin:clear-passwords",
            () => {

                passwordRevision++;

                clearPasswordFields();

                if (
                    !passwordSubmitting &&
                    !passwordCompleted &&
                    changePasswordReady
                ) {

                    notice.hidden = true;
                    notice.textContent = "";

                }

            }
        );

        function setFormOpen(open) {

            if (passwordSubmitting) {
                return;
            }

            if (
                open &&
                changePasswordReady &&
                !passwordCompleted
            ) {
                notice.hidden = true;
                notice.textContent = "";
            }

            form.hidden = !open;

            openButton.setAttribute(
                "aria-expanded",
                String(open)
            );

            openButton.textContent = open
                ? "Close"
                : "Change Password";

            if (open) {

                currentPassword.focus();

            } else {

                clearPasswordFields();
            }
        }

        openButton.addEventListener("click", () => {
            setFormOpen(form.hidden);
        });

        cancelButton.addEventListener("click", () => {
            setFormOpen(false);
            openButton.focus();
        });

        form.addEventListener("keydown", event => {

            if (event.key === "Escape") {
                event.preventDefault();
                setFormOpen(false);
                openButton.focus();
            }
        });

        /* ===== Password Submission Controller ===== */

        function showPasswordMessage(text, type) {

            notice.hidden = false;
            notice.textContent = text;

            notice.classList.remove(
                "is-success",
                "is-error",
                "is-info"
            );

            notice.classList.add("is-" + type);

            notice.setAttribute(
                "role",
                type === "error" ? "alert" : "status"
            );
        }

        function setPasswordLoading(value) {

            passwordSubmitting = value;

            form.setAttribute(
                "aria-busy",
                String(value)
            );

            inputs.forEach(input => {
                input.disabled = value || passwordCompleted;
            });

            form.querySelectorAll(
                ".security-toggle"
            ).forEach(button => {
                button.disabled = value || passwordCompleted;
            });

            openButton.disabled = value;
            cancelButton.disabled = value;

            updateButton.disabled = true;

            updateButton.textContent = value
                ? "Updating Password..."
                : "Update Password";
        }

        function getPasswordError(error) {

            switch (error?.code) {

                case "CURRENT_PASSWORD_REQUIRED":
                    return "Please enter your current password.";

                case "INVALID_PASSWORD":
                    return "Please check your current password and new password requirements.";

                case "SAME_PASSWORD":
                    return "Your new password must be different.";

                case "UNAUTHORIZED":
                case "SESSION_REQUIRED":
                case "SESSION_MISMATCH":
                case "TOKEN_UNAVAILABLE":
                    return "Your session could not be verified. Please sign in again.";

                case "ACCESS_DENIED":
                    return "Password update is not permitted.";

                case "RATE_LIMITED":
                    return "Too many attempts. Please wait before trying again.";

                case "NETWORK_ERROR":
                case "REQUEST_TIMEOUT":
                    return "The password update could not be confirmed. Check your connection before trying again.";

                case "SERVICE_UNAVAILABLE":
                    return "The authentication service is temporarily unavailable.";

                case "SESSION_BUSY":
                    return "Session verification is in progress. Please wait.";

                case "REQUEST_FAILED":
                    return "Unable to update password. Check your current password and password requirements.";

                case "INVALID_RESPONSE":
                    return "The password update could not be confirmed. Please verify your login before retrying.";

                default:
                    return "Unable to complete the password update.";
            }
        }

        async function handlePasswordSubmit(event) {

            event.preventDefault();

            if (
                !changePasswordReady ||
                passwordSubmitting ||
                passwordCompleted ||
                form.hidden
            ) {
                return;
            }

            if (
                !window.AdminConfig?.enabled ||
                window.location.origin !== window.AdminConfig.origin
            ) {

                clearPasswordFields();

                showPasswordMessage(
                    "Password updates are unavailable in this environment.",
                    "error"
                );

                return;
            }

            if (
                typeof onPasswordChanged !== "function" ||
                typeof window.AdminAPI?.changePassword !== "function" ||
                typeof window.AdminSession?.revalidate !== "function"
            ) {

                clearPasswordFields();

                showPasswordMessage(
                    "Password update service is unavailable.",
                    "error"
                );

                return;
            }

            if (
                !form.reportValidity() ||
                !validatePasswords()
            ) {
                return;
            }

            const submissionRevision = passwordRevision;

            setPasswordLoading(true);

            toggles.forEach(setVisibility => {
                setVisibility(false);
            });

            showPasswordMessage(
                "Verifying your session...",
                "info"
            );

            try {

                const account =
                    window.AdminSession.getProfile();

                const verified =
                    await window.AdminSession.revalidate();

                if (
                    submissionRevision !== passwordRevision
                ) {

                    notice.hidden = true;
                    notice.textContent = "";

                    return;

                }

                if (
                    !account ||
                    !verified ||
                    !account.id ||
                    verified.id !== account.id ||
                    verified.role !== account.role ||
                    !["owner", "admin"].includes(verified.role) ||
                    !form.isConnected ||
                    form.hidden ||
                    document.hidden
                ) {

                    throw {
                        code: "SESSION_REQUIRED"
                    };
                }

                showPasswordMessage(
                    "Updating your password...",
                    "info"
                );

                const result =
                    await window.AdminAPI.changePassword(
                        currentPassword.value,
                        newPassword.value
                    );

                if (result?.success !== true) {
                    throw {
                        code: "INVALID_RESPONSE"
                    };
                }

                passwordCompleted = true;

                showPasswordMessage(
                    "Password updated successfully.",
                    "success"
                );

            } catch (error) {

                showPasswordMessage(
                    getPasswordError(error),
                    "error"
                );

            } finally {

                clearPasswordFields();

                setPasswordLoading(false);

                validatePasswords();
            }

            /* Logout only after confirmed success */

            if (passwordCompleted) {

                try {

                    await onPasswordChanged();

                } catch {

                    window.AdminSession.lockLocal();

                    showPasswordMessage(
                        "Password updated, but sign-out could not be confirmed. Please close all admin tabs and sign in again.",
                        "error"
                    );

                    openButton.disabled = true;
                    cancelButton.disabled = true;
                }
            }
        }

        form.addEventListener(
            "submit",
            handlePasswordSubmit
        );

        if (changePasswordReady) {
            notice.hidden = true;
            notice.textContent = "";
        }

        security.append(header, form);

        return security;
    }

    window.AdminProfilePage = Object.freeze({
        render
    });

})();
/* NE Compact v1 */
