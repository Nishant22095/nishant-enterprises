(function enquiryModule() {
    "use strict";

    const statuses = [
        "new", "contacted", "confirmed",
        "completed", "cancelled"
    ];

    function el(tag, cls, text) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = String(text);
        return node;
    }

    function button(text, cls = "btn btn-secondary") {
        const node = el("button", cls, text);
        node.type = "button";
        window.AdminUI.styleControl(node);
        return node;
    }

    function field(label, control) {
        const wrap = el("label", "ne-field");
        wrap.append(el("span", "", label), control);
        return wrap;
    }

    function option(value, text) {
        const node = el("option", "", text);
        node.value = value;
        return node;
    }

    function statusLabel(value) {
        return String(value || "Unknown")
            .replace(/_/g, " ")
            .replace(/\b\w/g, c => c.toUpperCase());
    }

    function statusSelect(all = false) {
        const select = el("select");

        if (all) select.appendChild(option("", "All statuses"));

        for (const status of statuses) {
            select.appendChild(option(status, statusLabel(status)));
        }

        return select;
    }

    function dateText(value) {
        if (!value) return "-";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata"
        });
    }

    function validId(value) {
        return /^[1-9]\d{0,18}$/.test(String(value)) &&
            BigInt(String(value)) <= 9223372036854775807n;
    }

    async function request(route, options) {
        const result = await window.AdminSession.getProtected(
            route, options
        );

        if (result?.success !== true) {
            throw new Error("INVALID_RESPONSE");
        }

        return result;
    }

    function render(container) {

        const profile = window.AdminSession.getProfile();

        if (!profile ||
            !window.AdminPermissions.canPerform("enquiries.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-enquiries");

        const heading = el("div", "page-heading");
        heading.append(
            el("h2", "", "Enquiry Management"),
            el("p", "", "View and manage customer enquiries.")
        );

        const filters = el("form", "card ne-filters");

        const search = el("input");
        search.type = "search";
        search.placeholder = "Name, mobile or service";
        search.maxLength = 150;

        const status = statusSelect(true);

        const service = el("select");
        service.appendChild(option("", "All services"));

        const from = el("input");
        from.type = "date";

        const to = el("input");
        to.type = "date";

        const limit = el("select");

        for (const size of [10, 20, 50]) {
            limit.appendChild(option(String(size), String(size)));
        }

        limit.value = "20";

        const apply = button("Apply Filters", "btn btn-primary");
        apply.type = "submit";

        const reset = button("Reset");
        const refresh = button("Refresh");

        const filterActions = el("div", "ne-actions");
        filterActions.append(apply, reset, refresh);

        filters.append(
            field("Search", search),
            field("Status", status),
            field("Service", service),
            field("From date", from),
            field("To date", to),
            field("Records per page", limit),
            filterActions
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const listing = el("section", "card ne-listing");
        const detail = el("dialog", "card ne-detail");
        detail.hidden = true;

        root.append(heading, filters, message, detail, listing);
        window.AdminUI.addExport(heading, "enquiries");
        window.AdminUI.prepareHeader(heading);
        window.AdminUI.prepareFilters(filters, 2);
        window.AdminUI.preparePanel(detail);
        container.replaceChildren(root);

        let busy = false;
        let page = 1;
        let servicesLoaded = false;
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

        function setBusy(value) {
            busy = value;

            root.querySelectorAll(
                "button,input,select,textarea"
            ).forEach(node => {
                node.disabled =
                    value || node.dataset.locked === "true";
            });

            listing.setAttribute("aria-busy", String(value));
        }

        function lockButton(node, locked) {
            node.dataset.locked = String(locked);
            node.disabled = busy || locked;
        }

        function closeDetails() {
            detail.replaceChildren();
            window.AdminUI.closePanel(detail);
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

                const messages = {
                    400: "The request was not accepted. Check your input.",
                    403: "You do not have permission for this action.",
                    404: "This record is no longer available.",
                    409: "A booking already exists for this enquiry.",
                    429: "Too many requests. Please try again later."
                };

                note(
                    messages[error.status] ||
                    "Request failed. Refresh before retrying.",
                    true
                );

            } finally {
                if (attached()) setBusy(false);
            }
        }

        async function loadServices() {
            if (servicesLoaded) return;

            const result = await request("/services/admin");

            ensureCurrent();

            if (!Array.isArray(result.data)) {
                throw new Error("INVALID_SERVICES");
            }

            for (const item of result.data) {
                if (validId(item.id)) {
                    service.appendChild(
                        option(String(item.id), item.name)
                    );
                }
            }

            servicesLoaded = true;
        }

        function collectFilters() {
            if (from.value && to.value && from.value > to.value) {
                note("From date cannot be after To date.", true);
                return null;
            }

            const params = new URLSearchParams({
                limit: limit.value
            });

            const values = {
                search: search.value.trim(),
                status: status.value,
                service_id: service.value,
                from: from.value,
                to: to.value
            };

            for (const [key, value] of Object.entries(values)) {
                if (value) params.set(key, value);
            }

            return params;
        }

        async function loadList(successMessage) {
            ensureCurrent();
            closeDetails();

            listing.replaceChildren(
                el("p", "ne-empty", "Loading enquiries...")
            );

            note("");

            await loadServices();

            const query = new URLSearchParams(applied);
            query.set("page", String(page));

            const result = await request(
                "/enquiries?" + query.toString()
            );

            ensureCurrent();

            const rows = result.data;
            const pagination = result.pagination;

            if (!Array.isArray(rows) ||
                !pagination ||
                !Number.isSafeInteger(pagination.total_records) ||
                !Number.isSafeInteger(pagination.total_pages)) {
                throw new Error("INVALID_LIST");
            }

            const header = el("div", "ne-list-header");
            header.append(
                el("h3", "", "All Enquiries"),
                el("span", "ne-muted",
                    `${pagination.total_records} ${pagination.total_records === 1 ? "enquiry" : "enquiries"}`)
            );

            const wrap = el("div", "table-container");
            const table = el("table", "data-table");

            table.setAttribute("aria-label", "Customer enquiries");

            const thead = el("thead");
            const tr = el("tr");

            for (const name of [
                "ID", "Customer", "Mobile",
                "Service", "Status", "Received", "Action"
            ]) {
                const th = el("th", "", name);
                th.scope = "col";
                tr.appendChild(th);
            }

            thead.appendChild(tr);

            const tbody = el("tbody");

            for (const item of rows) {
                const row = el("tr");

                const badge = el(
                    "span", "status-badge", statusLabel(item.status)
                );

                if (statuses.includes(item.status)) {
                    badge.classList.add("status-" + item.status);
                }

                const statusCell = el("td");
                statusCell.appendChild(badge);

                const action = el("td");
                const view = button("View Details", "btn btn-secondary ne-enquiry-view");

                lockButton(view, !validId(item.id));

                view.addEventListener("click", () => {
                    run(() => openDetails(String(item.id)));
                });

                action.appendChild(view);

                row.append(
                    el("td", "", item.id),
                    el("td", "", item.full_name || "-"),
                    el("td", "", item.phone || "-"),
                    el("td", "", item.service_name || "-"),
                    statusCell,
                    el("td", "", dateText(item.created_at)),
                    action
                );

                tbody.appendChild(row);
            }

            table.append(thead, tbody);
                window.AdminUI.decorateTable(table, pagination, "ENQ");
            wrap.appendChild(table);

            const footer = el("div", "ne-pagination");

            const previous = button("Previous");
            const next = button("Next");

            lockButton(previous, !pagination.has_previous_page);
            lockButton(next, !pagination.has_next_page);

            previous.addEventListener("click", () => {
                run(async () => {
                    page--;
                    await loadList();
                });
            });

            next.addEventListener("click", () => {
                run(async () => {
                    page++;
                    await loadList();
                });
            });

            footer.append(
                previous,
                el("span", "ne-muted",
                    `Page ${page} of ${Math.max(1, pagination.total_pages)}`
                ),
                next
            );

            listing.replaceChildren(header);

            if (rows.length) {
                listing.appendChild(wrap);
            } else {
                listing.appendChild(
                    el("div", "ne-empty",
                        "No enquiries found.")
                );
            }

            if (pagination.total_pages > 1) listing.appendChild(footer);

            note(successMessage || "");
        }

        async function openDetails(id) {
            closeDetails();
            note("Loading enquiry details...");

            if (!validId(id)) {
                throw new Error("INVALID_ID");
            }

            const result = await request("/enquiries/" + id);

            ensureCurrent();

            const item = result.data;

            if (!item ||
                String(item.id) !== id ||
                !statuses.includes(item.status)) {
                throw new Error("INVALID_DETAILS");
            }

            const head = el("div", "ne-list-header");
            const close = button("Close");

            close.addEventListener("click", closeDetails);

            const title = el("h3", "", "NE-ENQ-" + id.padStart(6, "0"));
            title.tabIndex = -1;

            const identity = el("div", "ne-enquiry-identity");
            identity.append(title, el("span", "status-badge status-" + item.status, statusLabel(item.status)));
            head.append(identity, close);

            const grid = el("div", "ne-details-grid ne-record-information");

            const fields = [
                ["Customer", item.full_name],
                ["Mobile", item.phone],
                ["Email", item.email],
                ["Service", item.service_name],
                ["Location", item.service_location],
                ["Preferred Date", window.AdminUI.calendarText(item.preferred_date_text ?? item.preferred_date)],
                ["Received", dateText(item.created_at)],
                ["Current Status", item.status],
                ["Message", item.message]
            ];

            for (const [name, value] of fields) {
                const box = el("div", "ne-detail-item" + (["Message","Requirement"].includes(name) ? " ne-wide-detail" : ""));

                box.append(
                    el("span", "ne-muted", name),
                    name === "Current Status" ? el("span", "status-badge status-" + item.status, statusLabel(item.status)) : el("strong", "", value && value !== "-" ? value : name === "Preferred Date" ? "Not specified" : "Not provided")
                );

                grid.appendChild(box);
            }

            const editor = el("form", "ne-editor ne-record-editor");

            const editStatus = statusSelect();
            editStatus.value = item.status;

            const notes = el("textarea");
            notes.rows = 3;
            notes.maxLength = 2000;
            notes.placeholder = "Add internal notes";
            notes.value = item.admin_notes || "";

            const save = button("Save Changes", "btn btn-primary");
            save.type = "submit";

            const convert = button(
                "Convert to Booking", "btn btn-accent ne-enquiry-convert"
            );

            const actions = el("div", "ne-actions ne-form-footer");
            actions.append(save, convert);
            if (validId(item.linked_booking_id)) {
                convert.hidden = true;
                if (window.AdminPermissions.canPerform("bookings.view")) {
                    const linked = button("View Booking");
                    linked.addEventListener("click", () => {
                        if (!dirty()) window.AdminUI.navigateRecord("bookings", item.linked_booking_id);
                        else note("Save your changes first.", true);
                    });
                    actions.append(linked);
                }
            }

            const quickStatus = el("div", "ne-quick-actions");
            editor.addEventListener("keydown",event=>{
                if(event.key==="Enter" && !event.isComposing && event.target.matches("input"))event.preventDefault();
            });
            const draft=el("p","ne-draft-status","Current status: "+statusLabel(item.status));
            draft.setAttribute("role","status");
            editStatus.hidden=true;
            quickStatus.setAttribute("role", "group");
            quickStatus.setAttribute("aria-label", "Enquiry status");
            for (const value of statuses) {
                const action = button(statusLabel(value), "btn btn-secondary" + (value === "cancelled" ? " ne-delete" : ""));
                action.dataset.status = value;
                delete action.dataset.control;
                action.setAttribute("aria-pressed",String(value===item.status));
                action.type="button";
                lockButton(action,!window.AdminPermissions.canPerform("enquiries.update"));
                action.addEventListener("click",()=>{
                    if(busy||!current()||!window.AdminPermissions.canPerform("enquiries.update"))return;
                    editStatus.value=value;
                    for(const b of quickStatus.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.status===value));
                    draft.textContent=value===item.status?"Current status: "+statusLabel(item.status):"Unsaved: "+statusLabel(item.status)+" → "+statusLabel(value);
                    draft.classList.toggle("ne-dirty-status",value!==item.status);
                    note("");
                    permissions();
                });
                quickStatus.append(action);
            }
            editor.append(
                el("strong", "", "Enquiry Status"),
                el("p", "ne-enquiry-hint", "Select a status, then press Save Changes."),
                quickStatus, editStatus, draft,
                field("Admin Notes", notes),
                actions
            );

            function dirty() {
                return editStatus.value !== item.status ||
                    notes.value.trim() !==
                        (item.admin_notes || "").trim();
            }

            function permissions() {
                lockButton(
                    save,
                    !dirty() ||
                    !window.AdminPermissions.canPerform(
                        "enquiries.update"
                    )
                );

                lockButton(
                    convert,
                    dirty() ||
                    ["completed", "cancelled"].includes(item.status) ||
                    !window.AdminPermissions.canPerform(
                        "enquiries.convert"
                    )
                );
            }

            lockButton(notes, !window.AdminPermissions.canPerform("enquiries.update"));
            editor.addEventListener("input", permissions);

            editor.addEventListener("submit", event => {
                event.preventDefault();
                if(!event.submitter || event.submitter!==save || busy || !current())return;
                if(editStatus.value==="cancelled" && item.status!=="cancelled" && !window.confirm("Save this cancellation?"))return;

                run(async () => {
                    if (!dirty() ||
                        !window.AdminPermissions.canPerform(
                            "enquiries.update"
                        )) return;

                    await request("/enquiries/" + id, {
                        method: "PATCH",
                        body: {
                            status: editStatus.value,
                            admin_notes: notes.value.trim()
                        }
                    });

                    ensureCurrent();

                    closeDetails();

                    try {
                        await loadList("Enquiry updated successfully.");
                    } catch (error) {
                        ensureCurrent();
                        note("Enquiry saved. Please refresh the list.", true);
                    }
                });
            });

            convert.addEventListener("click", () => {
                if (busy || !current() || dirty() || validId(item.linked_booking_id) ||
                    ["completed", "cancelled"].includes(item.status) ||
                    !window.AdminPermissions.canPerform(
                        "enquiries.convert"
                    )) return;

                if (!window.confirm(
                    "Convert enquiry #" + id +
                    " into a new booking?"
                )) return;

                run(async () => {
                    await request(
                        "/bookings/from-enquiry/" + id,
                        { method: "POST", body: {} }
                    );

                    ensureCurrent();

                    closeDetails();

                    try {
                        await loadList(
                            "Enquiry converted into booking successfully."
                        );
                    } catch {
                        ensureCurrent();
                        note("Booking created. Please refresh the list.", true);
                    }
                });
            });

            detail.replaceChildren(head, el("h4", "ne-enquiry-section", "Customer & Service Details"), grid, window.AdminUI.contactActions(item.phone), editor);
            window.AdminUI.openPanel(detail);

            permissions();
            title.focus();


            note("");
        }

        filters.addEventListener("submit", event => {
            event.preventDefault();

            const params = collectFilters();

            if (!params) return;

            run(async () => {
                applied = params;
                page = 1;
                await loadList();
            });
        });

        reset.addEventListener("click", () => {
            filters.reset();

            search.value = "";
            status.value = "";
            service.value = "";
            from.value = "";
            to.value = "";
            limit.value = "20";

            run(async () => {
                applied = new URLSearchParams({ limit: "20" });
                page = 1;
                await loadList();
            });
        });

        refresh.addEventListener("click", () => {
            run(() => loadList());
        });

        if (window.AdminUI.consumeAction("enquiries","new")) {
            status.value = "new";
            applied.set("status","new");
        }
        run(async () => { await loadList(); const record = window.AdminUI.consumeRecord("enquiries"); if (record) await openDetails(record); });
    }

    window.AdminEnquiriesPage = Object.freeze({ render });

})();
/* NE Admin Save v1 */
/* NE Close After Save v1 */
