(function customerModule() {
    "use strict";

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

    function validId(id) {
        return /^[1-9]\d{0,18}$/.test(String(id)) &&
            BigInt(String(id)) <= 9223372036854775807n;
    }

    function dateText(value) {
        if (!value) return "-";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "-"
            : date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata"
            });
    }

    function badge(value) {
        const status = String(value || "unknown");

        const node = el(
            "span",
            "status-badge",
            status.replace(/_/g, " ")
                .replace(/\b\w/g, c => c.toUpperCase())
        );

        if (/^[a-z_]+$/.test(status)) {
            node.classList.add("status-" + status);
        }

        return node;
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

    function table(headers, rows, title, pagination = null, prefix = null) {
        const wrap = el("div", "table-container");
        const node = el("table", "data-table");

        node.setAttribute("aria-label", title);

        const head = el("thead");
        const header = el("tr");

        for (const value of headers) {
            const cell = el("th", "", value);
            cell.scope = "col";
            header.appendChild(cell);
        }

        head.appendChild(header);

        const body = el("tbody");

        for (const values of rows) {
            const row = el("tr");

            for (const value of values) {
                const cell = el("td");

                if (value instanceof Node) {
                    cell.appendChild(value);
                } else {
                    cell.textContent = String(value ?? "-");
                }

                row.appendChild(cell);
            }

            body.appendChild(row);
        }

        node.append(head, body);
        window.AdminUI.decorateTable(node, pagination, prefix);
        wrap.appendChild(node);
        return wrap;
    }

    function history(title, rows, bookings = false) {
        const section = el("section", "card ne-customer-history");
        section.append(el("h3", "ne-list-header", title + " (" + rows.length + ")"));
        if (!rows.length) { section.append(el("p", "ne-empty", "No records available.")); return section; }
        const resource = bookings ? "bookings" : "enquiries";
        for (const item of rows) {
            const entry = el("article", "ne-customer-history-item");
            const top = el("div", "ne-customer-history-top");
            const reference = validId(item.id) ? "NE-" + (bookings ? "BKG" : "ENQ") + "-" + String(item.id).padStart(6,"0") : "Reference unavailable";
            top.append(el("strong", "ne-customer-reference", reference), badge(item.status));
            const dates = el("div", "ne-customer-history-dates");
            const appointment = window.AdminUI.calendarText(bookings ? (item.booking_date_text ?? item.booking_date) : (item.preferred_date_text ?? item.preferred_date));
            dates.append(el("span", "", (bookings ? "Booking Date: " : "Preferred Date: ") + (appointment === "-" ? "Not specified" : appointment)), el("span", "", "Received: " + dateText(item.created_at)));
            const view = btn(bookings ? "View Booking" : "View Enquiry");
            const permitted = () => validId(item.id) && window.AdminPermissions.canPerform(resource + ".view");
            view.dataset.locked = String(!permitted());
            view.disabled = !permitted();
            view.addEventListener("click", () => {
                if (view.disabled || !permitted()) return;
                const panel = view.closest("dialog");
                if (panel?.querySelector("form button[type=submit]:not(:disabled)") && !window.confirm("Leave without saving customer changes?")) return;
                window.AdminUI.navigateRecord(resource, item.id);
            });
            const actions = el("div", "ne-customer-history-actions"); actions.append(view);
            entry.append(top,el("strong", "ne-customer-history-service", item.service_name || "Not provided"),dates,actions);
            section.append(entry);
        }
        return section;
    }

    function render(container) {
        const profile = window.AdminSession.getProfile();

        if (!profile ||
            !window.AdminPermissions.canPerform("customers.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-customers");

        const heading = el("div", "page-heading");
        heading.append(
            el("h2", "", "Customer Management"),
            el("p", "", "Manage customer information and service history.")
        );

        const filters = el("form", "card ne-filters");

        const search = el("input");
        search.type = "search";
        search.placeholder = "Name, mobile or email";
        search.maxLength = 150;

        const limit = el("select");

        for (const size of [10, 20, 50]) {
            const option = el("option", "", size);
            option.value = String(size);
            limit.appendChild(option);
        }

        limit.value = "20";

        const searchButton = btn("Search", true);
        searchButton.type = "submit";

        const reset = btn("Reset");
        const refresh = btn("Refresh");

        const actions = el("div", "ne-actions");
        actions.append(searchButton, reset, refresh);

        filters.append(
            field("Search customers", search),
            field("Records per page", limit),
            actions
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const listing = el("section", "card ne-listing");
        const detail = el("dialog", "card ne-enquiries ne-detail");

        detail.hidden = true;

        root.append(heading, filters, message, detail, listing);
        window.AdminUI.addExport(heading, "customers");
        window.AdminUI.prepareHeader(heading);
        window.AdminUI.prepareFilters(filters, 1);
        window.AdminUI.preparePanel(detail);
        container.replaceChildren(root);

        let busy = false;
        let page = 1;
        let appliedSearch = "";
        let appliedLimit = "20";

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

        function lock(node, value) {
            node.dataset.locked = String(value);
            node.disabled = value || busy;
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

        function closeDetails() {
            window.AdminUI.closePanel(detail);
            detail.replaceChildren();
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
                    400: "Invalid customer details. Check your input.",
                    403: "You do not have permission for this action.",
                    404: "Customer not found.",
                    409: "This mobile number already belongs to another customer.",
                    429: "Too many requests. Please try again later."
                };

                note(
                    messages[error.status] ||
                    "Request failed. Please refresh and try again.",
                    true
                );

            } finally {
                if (attached()) setBusy(false);
            }
        }

        async function loadList(success = "") {
            ensureCurrent();
            closeDetails();
            note("");

            listing.replaceChildren(
                el("p", "ne-empty", "Loading customers...")
            );

            const query = new URLSearchParams({
                page: String(page),
                limit: appliedLimit
            });

            if (appliedSearch) {
                query.set("search", appliedSearch);
            }

            let result;

            try {
                result = await request(
                    "/customers?" + query.toString()
                );
            } catch (error) {
                if (current()) {
                    listing.replaceChildren(
                        el("p", "ne-empty",
                            "Unable to load customers.")
                    );
                }
                throw error;
            }

            ensureCurrent();

            if (!Array.isArray(result.data) ||
                !result.pagination ||
                !Number.isSafeInteger(result.pagination.total_records) ||
                !Number.isSafeInteger(result.pagination.total_pages)) {
                throw new Error("INVALID_CUSTOMERS");
            }

            const p = result.pagination;
            const header = el("div", "ne-list-header");

            header.append(
                el("h3", "", "All Customers"),
                el("span", "ne-muted",
                    p.total_records + (p.total_records === 1 ? " customer" : " customers"))
            );

            listing.replaceChildren(header);

            if (result.data.length) {
                const rows = result.data.map(item => {
                    const view = btn("View Details");

                    lock(view, !validId(item.id));

                    view.addEventListener("click", () => {
                        run(() => openDetails(String(item.id)));
                    });

                    return [
                        item.id,
                        item.full_name || "-",
                        item.phone || "-",
                        item.email || "Not provided",
                        dateText(item.created_at),
                        view
                    ];
                });

                listing.appendChild(table(
                    ["ID", "Customer", "Mobile", "Email", "Joined", "Action"],
                    rows,
                    "All Customers", p, "CUS"
                ));

            } else {
                listing.appendChild(
                    el("p", "ne-empty", "No customers found.")
                );
            }

            const footer = el("div", "ne-pagination");

            const prev = btn("Previous");
            const next = btn("Next");

            lock(prev, !p.has_previous_page);
            lock(next, !p.has_next_page);

            prev.addEventListener("click", () => run(async () => {
                page--;
                await loadList();
            }));

            next.addEventListener("click", () => run(async () => {
                page++;
                await loadList();
            }));

            footer.append(
                prev,
                el("span", "ne-muted",
                    `Page ${page} of ${Math.max(1, p.total_pages)}`),
                next
            );

            if (p.total_pages > 1) listing.appendChild(footer);
            note(success);
        }

        async function openDetails(id) {
            if (!validId(id)) throw new Error("INVALID_ID");

            closeDetails();
            note("Loading customer information...");

            const result = await request("/customers/" + id);

            ensureCurrent();

            const data = result.data;
            const customer = data?.customer;

            if (!customer || String(customer.id) !== id ||
                !Array.isArray(data.enquiries) ||
                !Array.isArray(data.bookings)) {
                throw new Error("INVALID_CUSTOMER");
            }

            const card = el("section", "card ne-detail");
            const head = el("div", "ne-list-header");
            const close = btn("Close");

            close.addEventListener("click", closeDetails);

            const title = el("h3", "", customer.full_name);
            title.tabIndex = -1;

            const headIdentity = el("div", "ne-customer-head");
            const initials = String(customer.full_name || "Customer").trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0)).join("").toUpperCase() || "C";
            const avatar = el("span", "ne-customer-avatar", initials);
            avatar.setAttribute("aria-hidden","true");
            const headCopy = el("div", "ne-customer-head-copy");
            headCopy.append(title, el("span", "ne-customer-reference", "NE-CUS-" + id.padStart(6,"0")));
            headIdentity.append(avatar,headCopy);
            head.append(headIdentity, close);

            const overview = el("div", "ne-details-grid ne-customer-stats");

            for (const [name, value] of [
                ["Customer Since", dateText(customer.created_at)],
                ["Total Enquiries", data.enquiries.length],
                ["Total Bookings", data.bookings.length]
            ]) {
                const box = el("div", "ne-detail-item " + (name === "Customer Since" ? "ne-customer-since" : name === "Total Enquiries" ? "ne-customer-enquiries" : "ne-customer-bookings"));
                box.append(
                    el("span", "ne-muted", name),
                    el("strong", "", value)
                );
                overview.appendChild(box);
            }

            const form = el("form", "ne-editor ne-customer-edit");

            function input(type, value, maxLength, required = false) {
                const node = el("input");
                node.type = type;
                node.value = value || "";
                node.maxLength = maxLength;
                node.required = required;
                return node;
            }

            const name = input("text", customer.full_name, 150, true);
            name.minLength = 2;

            const phone = input("tel", customer.phone, 10, true);
            phone.pattern = "[6-9][0-9]{9}";
            phone.inputMode = "numeric";

            const email = input("email", customer.email, 255);

            const address = el("textarea");
            address.rows = 3;
            address.maxLength = 500;
            address.value = customer.address || "";

            name.placeholder = "Enter full name";
            phone.placeholder = "10-digit number";
            phone.title = "Enter a valid 10-digit Indian mobile number.";
            email.placeholder = "Enter email address";
            address.placeholder = "Enter customer address";
            const phoneField = field("Mobile Number", phone);
            const phoneWrap = el("div", "ne-customer-phone");
            const prefix = el("span", "ne-customer-phone-prefix", "+91");
            prefix.setAttribute("aria-hidden","true");
            phoneWrap.append(prefix,phone); phoneField.append(phoneWrap);
            const save = btn("Save Changes", true);
            save.type = "submit";

            function changes() {
                const values = {
                    full_name: name.value.trim(),
                    phone: phone.value.trim(),
                    email: email.value.trim() || null,
                    address: address.value.trim() || null
                };

                return Object.fromEntries(
                    Object.entries(values).filter(([key, value]) =>
                        value !== (customer[key] || null)
                    )
                );
            }

            function updatePermission() {
                const allowed = window.AdminPermissions.canPerform(
                    "customers.update"
                );

                for (const node of [name, phone, email, address]) {
                    lock(node, !allowed);
                }

                lock(save, !allowed ||
                    !Object.keys(changes()).length);
            }

            const cancel = btn("Cancel");
            const footer = el("div", "ne-actions ne-form-footer");
            footer.append(cancel,save);
            form.append(el("h4", "ne-section-title", "Edit Customer Details"),
                field("Full Name", name), phoneField,
                field("Email (optional)", email),
                field("Address (optional)", address), footer);


            form.addEventListener("input", updatePermission);

            form.addEventListener("submit", event => {
                event.preventDefault();

                run(async () => {
                    if (!window.AdminPermissions.canPerform(
                        "customers.update"
                    )) return;

                    const body = changes();

                    if (!Object.keys(body).length) return;

                    await request("/customers/" + id, {
                        method: "PATCH",
                        body
                    });

                    ensureCurrent();
                    closeDetails();

                    try {
                        await loadList("Customer updated successfully.");
                    } catch {
                        ensureCurrent();
                        note("Customer saved. Please refresh.", true);
                    }
                });
            });

            card.className = "ne-customer-overview";
            const identity = el("div", "ne-customer-identity");
            const contactHead = el("div", "ne-customer-contact-head");
            contactHead.append(el("h4", "", "Contact Information"));
            identity.append(contactHead);
            for (const [label,value] of [["Mobile Number",customer.phone],["Email Address",customer.email],["Address",customer.address]]) {
                const line = el("div", "ne-customer-contact-line");
                line.append(el("span", "ne-muted", label), el(value ? "strong" : "span", value ? "" : "ne-muted", value || "Not provided"));
                identity.append(line);
            }
            const edit = btn("Edit Details");
            edit.setAttribute("aria-expanded","false");
            form.hidden = true;
            const canEdit = window.AdminPermissions.canPerform("customers.update");
            if (canEdit) {
                function cancelEdit() {
                    if (Object.keys(changes()).length && !window.confirm("Discard unsaved customer changes?")) return;
                    name.value = customer.full_name || ""; phone.value = customer.phone || "";
                    email.value = customer.email || ""; address.value = customer.address || "";
                    form.hidden = true; edit.textContent = "Edit Details";
                    edit.setAttribute("aria-expanded","false");
                    updatePermission(); note(""); edit.focus();
                }
                cancel.addEventListener("click", cancelEdit);
                edit.addEventListener("click", () => {
                    if (!form.hidden) { cancelEdit(); return; }
                    form.hidden = false;
                    edit.textContent = "Close Editor"; edit.setAttribute("aria-expanded","true");
                    name.focus();
                });
                contactHead.append(edit);
            }
            card.append(overview, identity, window.AdminUI.contactActions(customer.phone), form);
            const histories = [
                card, history("Enquiry History", data.enquiries),
                history("Booking History", data.bookings, true)
            ];
            const tabs = el("div", "ne-panel-tabs");
            ["Overview", "Enquiries ("+data.enquiries.length+")", "Bookings ("+data.bookings.length+")"].forEach((label,index) => {
                const tab = btn(label);
                tab.setAttribute("aria-pressed", String(index === 0));
                histories[index].hidden = index !== 0;
                tab.addEventListener("click", () => {
                    histories.forEach((node,i) => { node.hidden = i !== index; });
                    [...tabs.children].forEach((node,i) => node.setAttribute("aria-pressed",String(i === index)));
                });
                tabs.append(tab);
            });
            detail.replaceChildren(head, tabs, ...histories);

            window.AdminUI.openPanel(detail);
            updatePermission();
            title.focus();


            note("");
        }

        filters.addEventListener("submit", event => {
            event.preventDefault();

            run(async () => {
                appliedSearch = search.value.trim();
                appliedLimit = limit.value;
                page = 1;
                await loadList();
            });
        });

        reset.addEventListener("click", () => {
            search.value = "";
            limit.value = "20";

            run(async () => {
                appliedSearch = "";
                appliedLimit = "20";
                page = 1;
                await loadList();
            });
        });

        refresh.addEventListener("click", () => run(() => loadList()));

        run(() => loadList());
    }

    window.AdminCustomersPage = Object.freeze({ render });
})();
/* NE Close After Save v1 */
