(function activityModule() {
    "use strict";

    const actions = [
        ["create", "Create"],
        ["update", "Update"],
        ["delete", "Delete"],
        ["convert_enquiry", "Convert Enquiry"],
        ["hide_for_deletion", "Hide for Deletion"],
        ["export", "CSV Export"],
        ["login", "Login"],
        ["logout", "Logout"]
    ];

    const resources = [
        ["enquiry", "Enquiry"],
        ["booking", "Booking"],
        ["customer", "Customer"],
        ["service", "Service"],
        ["review", "Review"],
        ["gallery", "Gallery"],
        ["business_settings", "Business Settings"],
        ["employee", "Employee"],
        ["auth", "Authentication"]
    ];

    const actionLabels = Object.fromEntries(actions);
    const resourceLabels = Object.fromEntries(resources);

    function el(tag, cls, text) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = String(text);
        return node;
    }

    function btn(text, primary = false) {
        const node = el("button",
            primary ? "btn btn-primary" : "btn btn-secondary",
            text
        );

        node.type = "button";
        window.AdminUI.styleControl(node);
        return node;
    }

    function field(title, input) {
        const node = el("label", "ne-field");
        node.append(el("span", "", title), input);
        return node;
    }

    function select(items) {
        const node = el("select");

        for (const [value, title] of items) {
            const option = el("option", "", title);
            option.value = value;
            node.appendChild(option);
        }

        return node;
    }

    function dateText(value) {
        if (!value) return "-";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZone: "Asia/Kolkata"
        });
    }

    function actionBadge(action) {
        const style = {
            create: "status-active",
            update: "status-confirmed",
            delete: "status-rejected",
            convert_enquiry: "status-approved",
            hide_for_deletion: "status-pending",
            export: "status-contacted",
            login: "status-active",
            logout: "status-contacted"
        };

        return el(
            "span",
            "status-badge " + (style[action] || ""),
            actionLabels[action] || action
        );
    }

    function render(container) {
        const profile = window.AdminSession.getProfile();

        if (!profile ||
            !window.AdminPermissions.canPerform("activityLogs.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-activity-logs");

        const heading = el("div", "page-heading");

        heading.append(
            el("h2", "", "Activity Logs"),
            el("p", "", "Monitor recorded administrative activities.")
        );

        const filters = el("form", "card ne-filters");

        const search = el("input");
        search.type = "search";
        search.maxLength = 150;
        search.placeholder = "Admin name, action or module";

        const action = select([
            ["", "All actions"],
            ...actions
        ]);

        const resource = select([
            ["", "All modules"],
            ...resources
        ]);

        const limit = select([
            ["10", "10"],
            ["20", "20"],
            ["50", "50"]
        ]);

        limit.value = "20";

        const apply = btn("Apply Filters", true);
        apply.type = "submit";

        const reset = btn("Reset");
        const refresh = btn("Refresh");

        const actionsRow = el("div", "ne-actions");
        actionsRow.append(apply, reset, refresh);

        filters.append(
            field("Search", search),
            field("Module", resource),
            field("Action", action),
            field("Records per page", limit),
            actionsRow
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const detail = el("dialog", "card ne-detail");
        detail.hidden = true;

        const listing = el("section", "card ne-listing");

        root.append(
            heading,
            filters,
            message,
            detail,
            listing
        );

        window.AdminUI.prepareHeader(heading);
        window.AdminUI.prepareFilters(filters, 2);
        window.AdminUI.preparePanel(detail);
        const quick = el("div", "ne-panel-tabs");
        quick.setAttribute("role","group");
        quick.setAttribute("aria-label","Filter activity by action");
        function highlightAction() {
            [...quick.children].forEach(node => node.setAttribute("aria-pressed",String(node.dataset.value === action.value)));
        }
        for (const [key,label] of [["","All"],["create","Create"],["update","Update"],["delete","Delete"],["login","Login"],["logout","Logout"],["export","CSV Export"]]) {
            const tab = btn(label);
            delete tab.dataset.control;
            tab.title=key ? "Filter by " + label : "Show all actions";
            tab.dataset.value = key;
            tab.addEventListener("click", () => {
                action.value = key;
                highlightAction();
                filters.requestSubmit();
            });
            quick.append(tab);
        }
        action.addEventListener("change", highlightAction);
        filters.addEventListener("reset", () => queueMicrotask(highlightAction));
        filters.before(quick);
        highlightAction();
        container.replaceChildren(root);

        let busy = false;
        let page = 1;
        let applied = new URLSearchParams({ limit: "20" });

        function attached() {
            return root.isConnected && container.contains(root);
        }

        function current() {
            return attached() &&
                window.AdminSession.getProfile() === profile;
        }

        function ensureCurrent() {
            if (!current()) throw new Error("SESSION_CHANGED");
        }

        function note(text, error = false) {
            window.AdminUI.placeFeedback(message, detail, filters, text, error);
        }

        function closeDetails() {
            window.AdminUI.closePanel(detail);
            detail.replaceChildren();
        }

        function lock(node, value) {
            node.dataset.locked = String(value);
            node.disabled = value || busy;
        }

        function setBusy(value) {
            busy = value;

            root.querySelectorAll(
                "button,input,select"
            ).forEach(node => {
                node.disabled =
                    value || node.dataset.locked === "true";
            });

            listing.setAttribute("aria-busy", String(value));
        }

        async function run(task) {
            if (busy || !current()) return;

            setBusy(true);

            try {
                await task();
            } catch (error) {
                if (!attached()) return;

                if (!current()) {
                    window.location.reload();
                    return;
                }

                note(
                    error.status === 403
                        ? "Activity Logs are restricted to the business owner."
                        : "Unable to load activity logs. Please refresh.",
                    true
                );

            } finally {
                if (attached()) setBusy(false);
            }
        }

        function openDetails(item) {
            ensureCurrent();
            closeDetails();

            const header = el("div", "ne-list-header");

            const title = el(
                "h3", "", "Activity #" + item.id
            );

            title.tabIndex = -1;

            const close = btn("Close");

            close.addEventListener("click", closeDetails);

            header.append(title, close);

            const grid = el("div", "ne-details-grid");

            for (const [name, value] of [
                ["Performed By", item.admin_name || "Unknown account"],
                ["Role", item.admin_role ? item.admin_role.charAt(0).toUpperCase()+item.admin_role.slice(1) : "-"],
                ["Action", actionLabels[item.action] || item.action],
                ["Module", resourceLabels[item.resource_type] ||
                    item.resource_type],
                ["Record ID", item.resource_id ?? "-"],
                ["Date and Time (IST)", dateText(item.created_at)]
            ]) {
                const box = el("div", "ne-detail-item");

                box.append(
                    el("span", "ne-muted", name),
                    el("strong", "", value)
                );

                grid.appendChild(box);
            }

            const metadata = el("div", "ne-detail-item ne-activity-metadata");

            metadata.appendChild(
                el("strong", "", "Activity Details")
            );

            const allowed = [
                "updated_fields",
                "status",
                "previous_status",
                "booking_status",
                "enquiry_status",
                "enquiry_id",
                "service_id",
                "sort_order",
                "is_active",
                "is_featured",
                "storage_provider",
                "format",
                "record_count",
                "method",
                "active",
                "sessionsRevoked",
                "providerRemoved",
                "profileRetained",
                "field"
            ];

            let shown = 0;

            if (item.metadata &&
                typeof item.metadata === "object" &&
                !Array.isArray(item.metadata)) {

                for (const key of allowed) {
                    if (!Object.hasOwn(item.metadata, key)) continue;

                    const value = item.metadata[key];

                    if (value === null ||
                        !["string", "number", "boolean"]
                            .includes(typeof value) &&
                        !Array.isArray(value)) {
                        continue;
                    }

                    if (Array.isArray(value) &&
                        !value.every(entry => typeof entry === "string")) {
                        continue;
                    }

                    const name = key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/_/g, " ")
                        .replace(/\b\w/g, c => c.toUpperCase());

                    const text = key==="method" && value==="email_password" ? "Email and password" : typeof value==="boolean" ? (value?"Yes":"No") : Array.isArray(value)
                        ? value.join(", ")
                        : (["status","previous_status","booking_status","enquiry_status"].includes(key) ? String(value).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase()) : String(value));

                    const entry = el("div", "ne-activity-entry");
                    entry.append(el("span","ne-muted",name),el("strong","",text));
                    metadata.append(entry);

                    shown++;
                }
            }

            if (!shown) {
                metadata.appendChild(
                    el("p", "ne-muted", "No additional details available.")
                );
            }

            detail.replaceChildren(header, grid, metadata);
            window.AdminUI.openPanel(detail);

            title.focus();

        }

        async function load() {
            ensureCurrent();

            closeDetails();
            note("");

            listing.replaceChildren(
                el("p", "ne-empty", "Loading activity logs...")
            );

            const query = new URLSearchParams(applied);
            query.set("page", String(page));

            let result;

            try {
                result = await window.AdminSession.getProtected(
                    "/activity-logs?" + query.toString()
                );

            } catch (error) {
                if (current()) {
                    listing.replaceChildren(
                        el("p", "ne-empty", "Unable to load activity logs.")
                    );
                }

                throw error;
            }

            ensureCurrent();

            const p = result?.pagination;

            if (result?.success !== true ||
                !Array.isArray(result.data) ||
                !p ||
                !Number.isSafeInteger(p.total_records) ||
                !Number.isSafeInteger(p.total_pages)) {
                throw new Error("INVALID_ACTIVITY_LOGS");
            }

            const header = el("div", "ne-list-header");

            header.append(
                el("h3", "", applied.has("action") ? "Activity History · " + actionLabels[applied.get("action")] : "Activity History"),
                el("span", "ne-muted", p.total_records + (p.total_records === 1 ? " activity" : " activities"))
            );

            listing.replaceChildren(header);

            if (!result.data.length) {
                listing.appendChild(
                    el("p", "ne-empty", "No activity logs found.")
                );

            } else {
                const wrap = el("div", "table-container");
                const table = el("table", "data-table");

                table.setAttribute("aria-label", "Activity History");

                const head = el("thead");
                const tr = el("tr");

                for (const title of [
                    "Admin", "Action", "Module",
                    "Record ID", "Date and Time (IST)", "Details"
                ]) {
                    const th = el("th", "", title);
                    th.scope = "col";
                    tr.appendChild(th);
                }

                head.appendChild(tr);
                const body = el("tbody");

                for (const item of result.data) {
                    const row = el("tr");

                    const state = el("td");
                    state.appendChild(actionBadge(item.action));

                    const view = btn("View Details");
                    view.setAttribute("aria-label","View details for activity #" + item.id);

                    view.addEventListener("click", () => {
                        if (!busy && current()) openDetails(item);
                    });

                    const actionCell = el("td");
                    actionCell.appendChild(view);

                    row.append(
                        el("td", "", item.admin_name || "Unknown"),
                        state,
                        el("td", "",
                            resourceLabels[item.resource_type] ||
                            item.resource_type),
                        el("td", "", item.resource_id ?? "-"),
                        el("td", "", dateText(item.created_at)),
                        actionCell
                    );

                    body.appendChild(row);
                }

                table.append(head, body);
                window.AdminUI.decorateTable(table, p, null);
                wrap.appendChild(table);
                listing.appendChild(wrap);
            }

            const footer = el("div", "ne-pagination");

            const prev = btn("Previous");
            const next = btn("Next");

            lock(prev, !p.has_previous_page);
            lock(next, !p.has_next_page);

            prev.addEventListener("click", () => run(async () => {
                page--;
                await load();
            }));

            next.addEventListener("click", () => run(async () => {
                page++;
                await load();
            }));

            footer.append(
                prev,
                el("span", "ne-muted",
                    `Page ${page} of ${Math.max(1, p.total_pages)}`),
                next
            );

            if (p.total_pages > 1) listing.appendChild(footer);
        }

        filters.addEventListener("submit", event => {
            event.preventDefault();

            run(async () => {
                applied = new URLSearchParams({
                    limit: limit.value
                });

                for (const [key, value] of Object.entries({
                    search: search.value.trim(),
                    action: action.value,
                    resource_type: resource.value
                })) {
                    if (value) applied.set(key, value);
                }

                page = 1;
                await load();
            });
        });

        reset.addEventListener("click", () => {
            search.value = "";
            action.value = "";
            highlightAction();
            resource.value = "";
            limit.value = "20";

            run(async () => {
                applied = new URLSearchParams({ limit: "20" });
                page = 1;
                await load();
            });
        });

        refresh.addEventListener("click", () => run(load));

        run(load);
    }

    window.AdminActivityLogsPage = Object.freeze({ render });
})();
/* NE Admin 10-12 v1 */
