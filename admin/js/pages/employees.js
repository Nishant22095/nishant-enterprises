(function employeeModule() {
    "use strict";

    function el(tag, cls, value) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (value !== undefined) node.textContent = String(value);
        return node;
    }

    function dateText(value, includeTime = false) {
        if (!value) return "Not recorded";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "Not recorded" : date.toLocaleDateString("en-IN", {
            day: "2-digit", month: "short", year: "numeric", ...(includeTime ? { hour: "2-digit", minute: "2-digit", second: "2-digit" } : {}), timeZone: "Asia/Kolkata"
        });
    }

    function button(label, primary, handler) {
        const node = el("button", "btn " + (primary ? "btn-primary" : "btn-secondary"), label);
        node.type = "button";
        window.AdminUI.styleControl(node);
        node.addEventListener("click", handler);
        return node;
    }

    function field(label, type, value = "") {
        const wrap = el("label", "ne-field");
        const input = el("input", "");
        input.type = type;
        input.value = value;
        input.required = true;
        input.maxLength = type === "email" ? 254 : 100;
        if (type === "text") input.minLength = 2;
        wrap.append(el("span", "", label), input);
        return { wrap, input };
    }

    function render(container) {
        const profile = window.AdminSession.getProfile();
        const can = action => window.AdminPermissions.canPerform(action);
        if (!profile || !can("employees.view")) return;

        const root = el("div", "ne-enquiries ne-module-employees");
        const heading = el("div", "page-heading");
        heading.append(el("h2", "", "Employee Management"),
            el("p", "", "Manage authorized business accounts and roles."));
        const notice = el("div", "development-notice",
            "New employees remain inactive until their email is verified and access is approved.");
        const stats = el("div", "nd-stats");
        const card = el("section", "card ne-listing");
        const message = el("div", "ne-message");
        message.setAttribute("role", "status");
        const refresh = button("Refresh", false, () => load());
        heading.appendChild(refresh);

        const inviteCard = el("section", "card ne-employee-invite");
        const inviteForm = el("form", "ne-filters ne-invite-form");
        const fullName = field("Full name", "text");
        const email = field("Email address", "email");
        fullName.input.autocomplete = "off";
        email.input.autocomplete = "off";
        const inviteButton = el("button", "btn btn-primary", "Send Invitation");
        window.AdminUI.styleControl(inviteButton);
        inviteButton.type = "submit";
        inviteForm.append(fullName.wrap, email.wrap, inviteButton);
        const inviteHead=el("div","ne-list-header");
        inviteHead.append(el("h3","","Invite Employee"));
        inviteCard.id="neInvitePanel";
        fullName.input.placeholder="Employee full name";
        email.input.placeholder="name@example.com";
        fullName.input.addEventListener("input",()=>{
            fullName.input.setCustomValidity(fullName.input.value.trim().length<2?"Enter at least two characters.":"");
        });
        inviteCard.append(inviteHead,inviteForm);
        inviteCard.hidden = true;
        if (can("employees.invite")) {
            const toggleInvite = button("Invite Employee", true, () => {
                if (busy) return;
                inviteCard.hidden = !inviteCard.hidden;
                toggleInvite.setAttribute("aria-expanded", String(!inviteCard.hidden));
                if (!inviteCard.hidden) fullName.input.focus();
            });
            toggleInvite.setAttribute("aria-expanded", "false");
            toggleInvite.setAttribute("aria-controls",inviteCard.id);
            const close=button("Close",false,()=>{
                if(busy)return;
                inviteCard.hidden=true;
                toggleInvite.setAttribute("aria-expanded","false");
                toggleInvite.focus();
            });
            inviteHead.append(close);
            heading.prepend(toggleInvite);
        }
        root.append(heading, stats, notice, inviteCard, message, card);
        window.AdminUI.prepareHeader(heading);
        container.replaceChildren(root);

        let busy = false;
        function attached() { return root.isConnected && container.contains(root); }
        function current() { return attached() && window.AdminSession.getProfile() === profile; }
        function setBusy(value) {
            busy = value;
            for (const node of root.querySelectorAll("button, input")) node.disabled = value;
            card.setAttribute("aria-busy", String(value));
        }
        // After a reload, render again to restore intentionally disabled controls.
        function showMessage(text, error = false) {
            message.className = "ne-message " + (error ? "ne-error" : "ne-success");
            message.textContent = text;
        }

        function invitationText(result) {
            return result.verificationRequested && result.passwordSetupRequested
                ? "Account invitation requests accepted. Confirm the employee receives the messages."
                : "Account remains inactive. One or more email requests failed; use Resend Invitation.";
        }

        async function mutate(path, method, body, resultMessage, after) {
            if (busy || !current()) return;
            setBusy(true);
            let feedback;
            let error = false;
            try {
                const options = { method };
                if (body !== undefined) options.body = body;
                const result = await window.AdminSession.getProtected(path, options);
                if (result?.success !== true) throw new Error("INVALID_RESPONSE");
                if (!current()) return;
                feedback = resultMessage(result);
                if (after) after();
            } catch (err) {
                error = true;
                feedback = err?.status === 409
                    ? "Request rejected. Check employee details or Auth verification status."
                    : "Operation could not be confirmed. Refresh and check the account before retrying.";
            } finally {
                if (attached()) {
                    busy = false;
                    await load();
                    if (current() && feedback) {
                        const id = path.match(/^\/employees\/(\d+)/)?.[1];
                        const target = id ? [...card.querySelectorAll("[data-record-id]")]
                            .find(node => node.dataset.recordId === id) : inviteCard;
                        if (target) target.append(message); else card.before(message);
                        showMessage(feedback, error);
                    }
                }
            }
        }

        inviteForm.addEventListener("submit", event => {
            event.preventDefault();
            if (!can("employees.invite") || busy || !current()) return;
            if (!window.confirm("Create this inactive employee account and request verification and password setup emails?")) return;
            mutate("/employees", "POST", { full_name: fullName.input.value.trim(), email: email.input.value.trim() },
                invitationText, () => inviteForm.reset());
        });

        function renderStats(records) {
            const active = records.filter(item => item.is_active && item.provider_exists).length;
            const live = records.filter(item => item.provider_exists).length;
            stats.replaceChildren();
            for (const [title, value] of [["Total Accounts", live], ["Active Accounts", active], ["Inactive Accounts", live - active]]) {
                const node = el("div", "card nd-stat");
                node.append(el("span", "nd-muted", title), el("strong", "nd-value", value));
                stats.appendChild(node);
            }
        }

        function renderList(records) {
            const title = el("div", "ne-list-header");
            title.append(el("h3", "", "Business Accounts"), el("span", "ne-muted", records.length + (records.length===1 ? " account" : " accounts")));
            card.replaceChildren(title);
            if (!records.length) { card.append(el("p", "ne-empty", "No accounts found.")); return; }
            const grid = el("div", "ng-grid ne-account-grid");
            for (const item of records) {
                const node = el("article", "card ng-card");
                node.dataset.recordId = String(item.id);
                const body = el("div", "ng-card-body");
                const badges = el("div", "ng-badges");
                const status = !item.provider_exists ? "Removed" : item.is_active ? "Active" : "Inactive";
                badges.append(el("span", "status-badge status-confirmed", item.role === "owner" ? "Owner" : "Admin"),
                    el("span", "status-badge " + (status === "Active" ? "status-active" : "status-inactive"), status));

                const header=el("div","na-identity");
                const initials=item.full_name.trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join("").toUpperCase();
                const avatar=el("span","na-avatar",initials);
                avatar.setAttribute("aria-hidden","true");
                const info=el("div","na-person");
                info.append(el("h3","",item.full_name+(String(item.id)===String(profile.id)?" (You)":"")),
                    el("p","ne-muted",item.email || "Auth account unavailable"));
                header.append(avatar,info,badges);
                const facts=el("dl","na-facts");
                for(const [label,value] of [
                    ["Email",item.email_verified?"Verified":"Not verified"],
                    ["Account ID",item.id],["Created",dateText(item.created_at)],
                    ["Last login (IST)",dateText(item.last_login_at,true)]
                ]){
                    const pair=el("div");
                    pair.append(el("dt","ne-muted",label),el("dd","",value));
                    facts.append(pair);
                }
                body.append(header,facts);
                if (item.role === "owner") {
                    body.append(el("span", "na-protected", "Protected owner account"));
                } else if (!item.provider_exists) {
                    body.append(el("span", "ne-muted", "Access removed; history retained."));
                } else if (!item.provider_manageable) {
                    body.append(el("span", "ne-muted", "Protected Auth account. Actions unavailable."));
                } else {
                    const path = "/employees/" + encodeURIComponent(String(item.id));
                    const actions = el("div", "ng-actions");
                    if (can("employees.update")) {
                        const edit = field("Display name", "text", item.full_name);
                        const form = el("form", "ne-filters ne-account-edit");
                        const save = el("button", "btn btn-secondary", "Save Name");
                        save.type = "submit";
                        form.append(edit.wrap, save);
                        form.addEventListener("submit", event => {
                            event.preventDefault();
                            if (!can("employees.update")) return;
                            mutate(path, "PATCH", { full_name: edit.input.value.trim() }, () => "Employee display name updated.");
                        });
                        const editPanel = el("details","ne-advanced-options ne-employee-edit");
                        editPanel.append(el("summary","","Edit Name"),form);
                        body.append(editPanel);
                    }
                    const accessAction = item.is_active ? "employees.deactivate" : "employees.activate";
                    if (can(accessAction) && (item.is_active || item.email_verified)) {
                        actions.append(button(item.is_active ? "Deactivate" : "Activate", false, async () => {
                            if(busy||!current()||!can(accessAction)||!await window.AdminUI.confirmStatus(root,item.full_name,item.is_active?"Active":"Inactive",item.is_active?"Inactive":"Active")||!current()||!can(accessAction))return;
                            mutate(path, "PATCH", { is_active: !item.is_active },
                                result => item.is_active && result.sessionsRevoked === false
                                    ? "Application access blocked. Auth session revocation could not be confirmed."
                                    : item.is_active ? "Employee deactivated." : "Employee activated.");
                        }));
                    }
                    if (!item.is_active && can("employees.invite")) {
                        actions.append(button("Resend Invitation", false, () => {
                            if (!can("employees.invite") || !window.confirm("Request employee email setup again?")) return;
                            mutate(path + "/invite", "POST", {}, invitationText);
                        }));
                    }
                    if (can("employees.remove")) {
                        actions.append(button("Remove Access", false, () => {
                            if (!can("employees.remove") || !window.confirm("Permanently remove this employee's Auth account? Activity history will be retained.")) return;
                            mutate(path, "DELETE", {}, result => result.providerRemoved
                                ? "Employee Auth account removed; history retained."
                                : "Application access blocked. Auth account removal not confirmed.");
                        }));
                    }
                    if(actions.children.length)body.append(actions);
                }
                node.append(body);
                grid.append(node);
            }
            card.append(grid);
        }

        async function load() {
            if (busy || !current()) return;
            setBusy(true);
            stats.replaceChildren();
            card.before(message);
            card.replaceChildren(el("p", "ne-empty", "Loading accounts..."));
            try {
                const response = await window.AdminSession.getProtected("/employees");
                if (!current()) return;
                if (response?.success !== true || !Array.isArray(response.data) ||
                    response.data.some(item => !["owner", "admin"].includes(item.role) ||
                        typeof item.full_name !== "string" || typeof item.is_active !== "boolean" ||
                        typeof item.provider_exists !== "boolean")) throw new Error("INVALID_RESPONSE");
                renderStats(response.data);
                renderList(response.data.filter(item => item.provider_exists));
            } catch {
                if (!current()) return;
                card.replaceChildren(el("p", "ne-empty", "Unable to load accounts."));
                showMessage("Unable to load employee directory. Please refresh.", true);
            } finally {
                if (attached()) setBusy(false);
            }
        }

        load();
    }

    window.AdminEmployeesPage = Object.freeze({ render });
})();
/* NE Admin 10-12 v1 */
/* NE Admin Save v1 */
