(function bookingModule() {
    "use strict";

    const statuses = [
        "pending", "confirmed", "in_progress",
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
            !window.AdminPermissions.canPerform("bookings.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-bookings");

        const heading = el("div", "page-heading");
        heading.append(
            el("h2", "", "Booking Management"),
            el("p", "", "View and manage customer bookings.")
        );

        const create = button("New Booking", "btn btn-primary");

        if (window.AdminPermissions.canPerform("bookings.create")) {
            heading.appendChild(create);
        }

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
            field("Booking date from", from),
            field("Booking date to", to),
            field("Records per page", limit),
            filterActions
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const listing = el("section", "card ne-listing");
        const detail = el("dialog", "card ne-detail");
        detail.hidden = true;

        root.append(heading, filters, message, detail, listing);
        window.AdminUI.addExport(heading, "bookings");
        window.AdminUI.prepareHeader(heading);
        window.AdminUI.prepareFilters(filters, 2);
        window.AdminUI.preparePanel(detail);
        container.replaceChildren(root);

        let busy = false;
        let page = 1;
        let servicesLoaded = false;
        let availableServices = [];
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
                    409: "A conflicting booking already exists.",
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

            availableServices = result.data.filter(item => item.is_active === true);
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
                el("p", "ne-empty", "Loading bookings...")
            );

            note("");

            await loadServices();

            const query = new URLSearchParams(applied);
            query.set("page", String(page));

            const result = await request(
                "/bookings?" + query.toString()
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
                el("h3", "", "All Bookings"),
                el("span", "ne-muted",
                    `${pagination.total_records} ${pagination.total_records === 1 ? "booking" : "bookings"}`)
            );

            const wrap = el("div", "table-container");
            const table = el("table", "data-table");

            table.setAttribute("aria-label", "Customer bookings");

            const thead = el("thead");
            const tr = el("tr");

            for (const name of [
                "ID", "Customer", "Mobile",
                "Service", "Status", "Booking Date", "Action"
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
                const view = button("View Details");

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
                    el("td", "", window.AdminUI.calendarText(item.booking_date_text ?? item.booking_date)),
                    action
                );

                tbody.appendChild(row);
            }

            table.append(thead, tbody);
                window.AdminUI.decorateTable(table, pagination, "BKG");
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
                        "No bookings found.")
                );
            }

            if (pagination.total_pages > 1) listing.appendChild(footer);

            note(successMessage || "");
        }

        async function openDetails(id) {
            closeDetails();
            note("Loading booking details...");

            if (!validId(id)) {
                throw new Error("INVALID_ID");
            }

            const result = await request("/bookings/" + id);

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

            const title = el("h3", "", "NE-BKG-" + id.padStart(6, "0"));
            title.tabIndex = -1;

            head.append(title, close);

            const grid = el("div", "ne-details-grid ne-record-information");

            const fields = [
                ["Customer", item.full_name],
                ["Mobile", item.phone],
                ["Email", item.email],
                ["Service", item.service_name],
                ["Booking Date", window.AdminUI.calendarText(item.booking_date_text ?? item.booking_date)],
                ["Received", dateText(item.created_at)]
            ];

            for (const [name, value] of fields) {
                const box = el("div", "ne-detail-item" + (["Message","Requirement"].includes(name) ? " ne-wide-detail" : ""));

                box.append(
                    el("span", "ne-muted", name),
                    el("strong", "", value && value !== "-" ? value : "Not provided")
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

            const bookingDate = el("input");
            bookingDate.type = "date";
            bookingDate.value = window.AdminUI.calendarDate(item.booking_date_text ?? item.booking_date);

            const location = el("input");
            location.maxLength = 500;
            location.value = item.service_location || "";

            const requirement = el("textarea");
            requirement.rows = 3;
            requirement.maxLength = 2000;
            requirement.value = item.requirement || "";

            const save = button("Save Changes", "btn btn-primary");
            save.type = "submit";

            const actions = el("div", "ne-actions ne-form-footer");
            actions.append(save);

            const quickStatus = el("div", "ne-quick-actions");
            editor.addEventListener("keydown",event=>{
                if(event.key==="Enter" && !event.isComposing && event.target.matches("input"))event.preventDefault();
            });
            const draft=el("p","ne-draft-status","Current status: "+statusLabel(item.status));
            draft.setAttribute("role","status");
            editStatus.hidden=true;
            quickStatus.setAttribute("role", "group");
            quickStatus.setAttribute("aria-label", "Booking status");
            for (const value of statuses) {
                const action = button(statusLabel(value), "btn btn-secondary" + (value === "cancelled" ? " ne-delete" : ""));
                action.dataset.status = value;
                delete action.dataset.control;
                action.setAttribute("aria-pressed",String(value===item.status));
                action.type="button";
                lockButton(action,!window.AdminPermissions.canPerform("bookings.update"));
                action.addEventListener("click",()=>{
                    if(busy||!current()||!window.AdminPermissions.canPerform("bookings.update"))return;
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
                el("strong", "", "Booking Status"),
                el("p", "ne-booking-hint", "Select a status, then press Save Changes."),
                quickStatus, editStatus, draft,
                el("strong", "ne-section-title", "Booking Information"),
                field("Booking Date", bookingDate),
                field("Service Location", location),
                field("Requirement", requirement),
                field("Admin Notes", notes),
                actions
            );

            function dirty() {
                return editStatus.value !== item.status ||
                    notes.value.trim() !== (item.admin_notes || "").trim() ||
                    bookingDate.value !== (
                        window.AdminUI.calendarDate(item.booking_date_text ?? item.booking_date)
                    ) ||
                    location.value.trim() !==
                        (item.service_location || "").trim() ||
                    requirement.value.trim() !==
                        (item.requirement || "").trim();
            }

            function permissions() {
                lockButton(
                    save,
                    !dirty() ||
                    !window.AdminPermissions.canPerform("bookings.update")
                );
            }

            for (const control of [bookingDate, location, requirement, notes]) lockButton(control, !window.AdminPermissions.canPerform("bookings.update"));
            editor.addEventListener("input", permissions);

            editor.addEventListener("submit", event => {
                event.preventDefault();
                if(!event.submitter || event.submitter!==save || busy || !current())return;
                if(editStatus.value==="cancelled" && item.status!=="cancelled" && !window.confirm("Save this cancellation?"))return;

                run(async () => {
                    if (!dirty() ||
                        !window.AdminPermissions.canPerform(
                            "bookings.update"
                        )) return;

                    await request("/bookings/" + id, {
                        method: "PATCH",
                        body: Object.fromEntries([
                            ["status", editStatus.value, item.status],
                            ["admin_notes", notes.value.trim(), (item.admin_notes || "").trim()],
                            ["booking_date", bookingDate.value || null, window.AdminUI.calendarDate(item.booking_date_text ?? item.booking_date) || null],
                            ["service_location", location.value.trim() || null, (item.service_location || "").trim() || null],
                            ["requirement", requirement.value.trim() || null, (item.requirement || "").trim() || null]
                        ].filter(([,after,before]) => after !== before).map(([key,after]) => [key,after]))
                    });

                    ensureCurrent();

                    closeDetails();

                    try {
                        await loadList("Booking updated successfully.");
                    } catch (error) {
                        ensureCurrent();
                        note("Booking saved. Please refresh the list.", true);
                    }
                });
            });

            detail.replaceChildren(head, el("h4", "ne-booking-section", "Customer Information"), grid, window.AdminUI.contactActions(item.phone), editor);
            window.AdminUI.openPanel(detail);

            permissions();
            title.focus();


            note("");
        }


        async function openCreate() {
            if (!window.AdminPermissions.canPerform("bookings.create")) {
                return;
            }

            await loadServices();
            ensureCurrent();

            closeDetails();

            const head = el("div", "ne-list-header");
            const title = el("h3", "", "Create New Booking");
            title.tabIndex = -1;

            const close = button("Cancel");
            close.addEventListener("click", closeDetails);
            head.append(title, close);

            const form = el("form", "ne-editor ne-booking-create");

            function input(type, maxLength, required = false) {
                const node = el("input");
                node.type = type;
                node.maxLength = maxLength;
                node.required = required;
                return node;
            }

            const name = input("text", 150, true);
            name.minLength = 2;

            const phone = input("tel", 10, true);
            phone.pattern = "[6-9][0-9]{9}";
            phone.inputMode = "numeric";

            const email = input("email", 255);

            const selectedService = el("select");
            selectedService.required = true;
            selectedService.appendChild(option("", "Select service"));

            for (const item of availableServices) {
                if (validId(item.id)) {
                    selectedService.appendChild(
                        option(String(item.id), item.name)
                    );
                }
            }

            const date = el("input");
            date.type = "date";

            const location = input("text", 500);

            const requirement = el("textarea");
            requirement.rows = 4;
            requirement.maxLength = 2000;

            name.placeholder = "Enter full name";
            phone.placeholder = "10-digit number";
            phone.title = "Enter a valid 10-digit Indian mobile number";
            email.placeholder = "Enter email address";
            location.placeholder = "Enter work or service location";
            requirement.placeholder = "Describe the customer requirements...";
            const phoneField = field("Mobile Number", phone);
            const phoneWrap = el("div", "ne-booking-phone");
            const prefix = el("span", "ne-phone-prefix", "+91");
            prefix.setAttribute("aria-hidden", "true");
            phoneWrap.append(prefix, phone);
            phoneField.append(phoneWrap);
            const submit = button("Create Booking", "btn btn-primary");
            submit.type = "submit";

            form.append(
                el("h4", "ne-section-title", "Customer Information"),
                field("Customer Name", name),
                phoneField,
                field("Email (optional)", email),
                el("h4", "ne-section-title", "Booking Information"),
                field("Service", selectedService),
                field("Booking Date", date),
                field("Service Location", location),
                field("Requirement", requirement),
                (() => { const footer = el("div", "ne-actions ne-form-footer"); footer.append(submit); return footer; })()
            );

            const errors = new WeakMap();
            function fieldError(control) {
                const label = control.closest(".ne-field");
                if (!label) return;
                let error = errors.get(control);
                if (control.validity.valid) {
                    if (error) error.remove();
                    errors.delete(control);
                    control.removeAttribute("aria-invalid");
                    control.removeAttribute("aria-describedby");
                    return;
                }
                if (!error) {
                    error = el("span", "ne-booking-field-error");
                    error.id = "booking-error-" + [...form.querySelectorAll("input,select,textarea")].indexOf(control);
                    error.setAttribute("aria-live", "polite");
                    errors.set(control, error);
                    label.append(error);
                    control.setAttribute("aria-describedby", error.id);
                }
                control.setAttribute("aria-invalid","true");
                error.textContent = control.validationMessage;
            }
            form.addEventListener("invalid", event => fieldError(event.target), true);
            for (const type of ["input","change"]) form.addEventListener(type, event => { if(errors.has(event.target)) fieldError(event.target); });
            form.addEventListener("submit", event => {
                event.preventDefault();

                if (busy || !current() ||
                    !window.AdminPermissions.canPerform("bookings.create")) {
                    return;
                }

                if (!form.reportValidity() ||
                    !validId(selectedService.value)) {
                    return;
                }

                if (!window.confirm(
                    "Create this booking? Configured booking notifications may also be sent."
                )) {
                    return;
                }

                run(async () => {
                    let created;
                    submit.textContent = "Creating booking...";
                    try {
                        created = await request("/bookings", {
                            method: "POST",
                            body: {
                                full_name: name.value.trim(),
                                phone: phone.value.trim(),
                                email: email.value.trim() || null,
                                service_id: selectedService.value,
                                booking_date: date.value || null,
                                service_location: location.value.trim() || null,
                                requirement: requirement.value.trim() || null
                            }
                        });
                    } catch (error) {
                        // Avoid duplicate creation after uncertain network errors.
                        if (!error.status || error.status >= 500) {
                            lockButton(submit, true);
                        }
                        throw error;
                    } finally { submit.textContent = "Create Booking"; }

                    ensureCurrent();
                    closeDetails();
                    page = 1;

                    try {
                        await loadList(validId(created?.data?.id) ? "Booking created successfully: NE-BKG-" + String(created.data.id).padStart(6,"0") : "Booking created successfully.");
                        heading.querySelector(".ne-heading-side")?.append(message);
                    } catch {
                        ensureCurrent();
                        note("Booking created. Please refresh the list.", true);
                    }
                });
            });

            detail.replaceChildren(head, form);
            window.AdminUI.openPanel(detail);

            if (!availableServices.length) {
                lockButton(submit, true);
                note("No active services available.", true);
            } else {
                note("");
            }

            title.focus();

        }

        create.addEventListener("click", () => run(openCreate));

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

        const quickCreate = window.AdminUI.consumeAction("bookings","create");
        run(async () => { await loadList(); const record = window.AdminUI.consumeRecord("bookings"); if (record) await openDetails(record); else if (quickCreate) await openCreate(); });
    }

    window.AdminBookingsPage = Object.freeze({ render });

})();
/* NE Admin Save v1 */
/* NE Close After Save v1 */
