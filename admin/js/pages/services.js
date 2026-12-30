(function serviceModule() {
    /* NE Services Step 5 */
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

    function option(value, text) {
        const node = el("option", "", text);
        node.value = value;
        return node;
    }

    function validId(value) {
        return /^[1-9]\d{0,18}$/.test(String(value)) &&
            BigInt(String(value)) <= 9223372036854775807n;
    }

    function permitted(action) {
        return window.AdminPermissions.canPerform(action);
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

        if (!profile || !permitted("services.view")) return;

        const root = el("div", "ne-enquiries ne-module-services");

        const heading = el("div", "page-heading");

        heading.append(
            el("h2", "", "Service Management"),
            el("p", "", "Manage business services and availability.")
        );

        const create = btn("Add New Service", true);

        if (permitted("services.create")) {
            heading.appendChild(create);
        }

        const statistics = el("div", "nd-stats");

        const filters = el("form", "card ne-filters");

        const search = el("input");
        search.type = "search";
        search.maxLength = 150;
        search.placeholder = "Search by service name or URL slug";

        const filter = el("select");

        filter.append(
            option("", "All services"),
            option("true", "Active"),
            option("false", "Inactive")
        );

        const apply = btn("Apply Filters", true);
        apply.type = "submit";

        const reset = btn("Reset");
        const refresh = btn("Refresh");
        refresh.classList.add("ns-orange");
        create.classList.add("ns-orange");
        apply.classList.add("ns-navy");

        const actions = el("div", "ne-actions");

        actions.append(apply, reset, refresh);

        filters.append(
            field("Search", search),
            field("Availability", filter),
            actions
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const listing = el("section", "card ne-listing");

        const detail = el("dialog", "card ne-detail");
        detail.hidden = true;

        root.append(
            heading,
            statistics,
            filters,
            message,
            detail,
            listing
        );

        window.AdminUI.prepareHeader(heading);
        window.AdminUI.prepareFilters(filters, 2);
        window.AdminUI.preparePanel(detail);
        container.replaceChildren(root);

        let busy = false;
        let records = [];

        function attached() {
            return root.isConnected && container.contains(root);
        }

        function current() {
            return attached() &&
                window.AdminSession.getProfile() === profile;
        }

        function ensureCurrent() {
            if (!current()) {
                throw new Error("SESSION_CHANGED");
            }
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
                    400: "Invalid service details.",
                    403: "Only the business owner can manage services.",
                    404: "Service not found.",
                    409: "This service slug already exists.",
                    429: "Too many requests. Please try again later."
                };

                note(
                    messages[error.status] ||
                    "Request failed. Please refresh.",
                    true
                );

            } finally {
                if (attached()) setBusy(false);
            }
        }

        function renderStats() {
            const active = records.filter(
                item => item.is_active === true
            ).length;

            statistics.replaceChildren();

            for (const [name, value] of [
                ["Total Services", records.length],
                ["Active Services", active],
                ["Inactive Services", records.length - active]
            ]) {
                const card = el("div", "card nd-stat");

                card.append(
                    el("span", "nd-muted", name),
                    el("strong", "nd-value", value)
                );

                statistics.appendChild(card);
            }
        }

        function renderList() {
            ensureCurrent();

            closeDetails();

            const term = search.value.trim().toLowerCase();

            const rows = records.filter(item => {
                const matchesSearch =
                    item.name.toLowerCase().includes(term) ||
                    String(item.slug).toLowerCase().includes(term);

                const matchesStatus =
                    filter.value === "" ||
                    String(item.is_active) === filter.value;

                return matchesSearch && matchesStatus;
            });

            const header = el("div", "ne-list-header");

            header.append(
                el("h3", "", "Business Services"),
                el("span", "ne-muted", rows.length + (rows.length === 1 ? " service" : " services"))
            );

            listing.replaceChildren(header);

            if (!rows.length) {
                listing.appendChild(
                    el("p", "ne-empty", "No services found.")
                );
                return;
            }

            const grid = el("div", "ne-service-list");

            for (const item of rows) {
                const card = el("article", "card ng-card");
                card.dataset.recordId = String(item.id);
                const body = el("div", "ng-card-body");

                const state = el(
                    "span",
                    "status-badge " +
                        (item.is_active
                            ? "status-active"
                            : "status-inactive"),
                    item.is_active ? "Active" : "Inactive"
                );

                const badges = el("div", "ng-badges");
                badges.appendChild(state);

                const description = el(
                    "p",
                    "ns-description",
                    item.description || "No description available."
                );

                const edit = btn(
                    permitted("services.update")
                        ? "View / Edit"
                        : "View Details"
                );

                edit.classList.add("ns-blue");
                edit.setAttribute("aria-label", edit.textContent.trim() + " " + item.name);
                lock(edit, !validId(item.id));

                edit.addEventListener("click", () => {
                    if (!busy && current()) openEditor(item);
                });

                const rowActions = el("div", "ng-actions");
                rowActions.append(edit);
                if (permitted("services.availability")) {
                    const toggle = btn(item.is_active ? "Deactivate" : "Activate");
                    toggle.classList.add(item.is_active ? "ns-off" : "ns-on");
                    toggle.setAttribute("aria-label", (item.is_active ? "Deactivate " : "Activate ") + item.name);
                    lock(toggle, !validId(item.id));
                    toggle.addEventListener("click", async () => {
                        if (busy || !current() || !permitted("services.availability") ||
                            !await window.AdminUI.confirmStatus(root,item.name,item.is_active?"Active":"Inactive",item.is_active?"Inactive":"Active") || !current() || !permitted("services.availability")) return;
                        run(async () => {
                            await request("/services/" + item.id, {method:"PATCH",body:{is_active:!item.is_active}});
                            ensureCurrent();
                            await load(item.is_active ? "Service deactivated." : "Service activated.");
                            const updated = [...listing.querySelectorAll("[data-record-id]")].find(node => node.dataset.recordId === String(item.id));
                            if (updated) updated.querySelector(".ng-actions")?.after(message);
                        });
                    });
                    rowActions.append(toggle);
                }
                const info = el("div", "ne-service-info");
                info.append(el("h3", "", item.name), description);
                const index = el("span", "ns-index", String(grid.childElementCount + 1).padStart(2, "0"));
                index.setAttribute("aria-hidden", "true");
                body.append(index, info, badges, rowActions);

                card.appendChild(body);
                grid.appendChild(card);
            }

            listing.appendChild(grid);
        }

        async function load(success = "") {
            ensureCurrent();

            closeDetails();
            note("");

            records = [];
            statistics.replaceChildren();

            listing.replaceChildren(
                el("p", "ne-empty", "Loading services...")
            );

            let result;

            try {
                result = await request("/services/admin");
            } catch (error) {
                if (current()) {
                    listing.replaceChildren(
                        el("p", "ne-empty", "Unable to load services.")
                    );
                }

                throw error;
            }

            ensureCurrent();

            if (!Array.isArray(result.data) ||
                result.data.some(item =>
                    !validId(item.id) ||
                    typeof item.name !== "string" ||
                    typeof item.slug !== "string" ||
                    typeof item.is_active !== "boolean"
                )) {
                throw new Error("INVALID_SERVICES");
            }

            records = result.data;

            renderStats();
            renderList();
            note(success);
        }

        function openEditor(item = null) {
            ensureCurrent();

            const creating = item === null;

            if (creating && !permitted("services.create")) return;
            if (!creating && !validId(item.id)) return;

            closeDetails();

            const head = el("div", "ne-list-header");

            const title = el("h3", "",
                creating ? "Add New Service" :
                (permitted("services.update") || permitted("services.availability") ? "Edit Service" : "Service Details"));

            title.tabIndex = -1;

            const close = btn("Close");
            close.classList.add("ns-red");
            close.addEventListener("click", closeDetails);

            head.append(title, close);

            const form = el("form", "ne-editor");

            const name = el("input");
            name.required = true;
            name.minLength = 2;
            name.maxLength = 150;
            name.value = item?.name || "";

            const slug = el("input");
            slug.required = creating;
            slug.readOnly = !creating;
            slug.spellcheck = false;
            slug.autocapitalize = "none";
            slug.maxLength = 150;
            slug.pattern = "[a-z0-9]+(-[a-z0-9]+)*";
            slug.placeholder = "example-service";
            slug.value = item?.slug || "";

            const description = el("textarea");
            description.rows = 4;
            description.placeholder = "Briefly describe the work included in this service.";
            name.placeholder = "e.g. Gate & Grill Works";
            description.maxLength = 5000;
            description.value = item?.description || "";

            const active = el("select");

            active.append(
                option("true", "Active"),
                option("false", "Inactive")
            );

            active.value = String(item?.is_active ?? true);

            const save = btn(
                creating ? "Create Service" : "Save Changes",
                true
            );

            save.type = "submit";

            function changes() {
                const result = {};

                if (creating) {
                    return {
                        name: name.value.trim(),
                        slug: slug.value.trim(),
                        description: description.value.trim() || null,
                        is_active: active.value === "true"
                    };
                }

                if (permitted("services.update")) {
                    if (name.value.trim() !== item.name) {
                        result.name = name.value.trim();
                    }

                    const value = description.value.trim() || null;

                    if (value !== (item.description || null)) {
                        result.description = value;
                    }
                }

                if (permitted("services.availability") &&
                    (active.value === "true") !== item.is_active) {
                    result.is_active = active.value === "true";
                }

                return result;
            }

            function checkPermissions() {
                const editAllowed = creating
                    ? permitted("services.create")
                    : permitted("services.update");

                lock(name, !editAllowed);
                lock(description, !editAllowed);

                lock(slug, !creating || !editAllowed);

                lock(active, creating
                    ? !editAllowed
                    : !permitted("services.availability")
                );

                lock(save, creating
                    ? !editAllowed
                    : !Object.keys(changes()).length
                );
            }

            const slugField = field("URL Slug", slug);
            const help = el("p", "ns-help", creating
                ? "Generated from the name. Use lowercase letters, numbers and hyphens. Creating a service does not publish a webpage."
                : "This URL slug is locked to keep existing links working.");
            help.id = "ns-slug-hint";
            slug.setAttribute("aria-describedby", help.id);
            const count = el("small", "ns-count");
            function updateCount() {
                count.textContent = description.value.length + " / " + description.maxLength;
            }
            updateCount();
            description.addEventListener("input", updateCount);
            const details = field("Description (optional)", description);
            details.append(count);
            form.classList.add("ns-editor");
            form.append(field("Service Name", name), slugField, help, details, field("Availability", active));

            if (creating ||
                permitted("services.update") ||
                permitted("services.availability")) {
                save.classList.add(creating ? "ns-orange" : "ns-navy");
                const footer = el("div", "ne-actions ne-form-footer");
                footer.append(save);
                form.append(footer);
            }

            name.addEventListener("input", () => {
                if (creating && !slug.dataset.manual) {
                    slug.value = name.value.toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, "");
                }
            });

            slug.addEventListener("input", () => {
                slug.dataset.manual = "true";
            });

            form.addEventListener("input", () => {
                name.setCustomValidity(name.value && name.value.trim().length < 2 ? "Enter at least two characters." : "");
                if (creating) slug.setCustomValidity(slug.value === "admin" ? "Choose another slug. This one is reserved." : "");
                checkPermissions();
            });
            form.addEventListener("change", checkPermissions);

            form.addEventListener("submit", event => {
                event.preventDefault();

                if (busy || !current()) return;
                if (creating && !permitted("services.create")) return;

                const body = changes();

                if (!Object.keys(body).length) return;

                if (creating &&
                    (
                        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug) ||
                        body.slug === "admin"
                    )) {
                    note("Enter a valid URL slug.", true);
                    return;
                }

                if (body.name !== undefined &&
                    body.name.length < 2) {
                    note("Enter a valid service name.", true);
                    return;
                }

                if (creating &&
                    !window.confirm("Create this business service?")) {
                    return;
                }

                if (!creating &&
                    body.is_active !== undefined &&
                    !window.confirm(
                        "Change availability of this service?"
                    )) {
                    return;
                }

                run(async () => {
                    await request(
                        creating ? "/services" : "/services/" + item.id,
                        {
                            method: creating ? "POST" : "PATCH",
                            body
                        }
                    );

                    ensureCurrent();
                    closeDetails();

                    const success = creating
                        ? "Service created successfully."
                        : "Service updated successfully.";

                    try {
                        await load(success);
                    } catch {
                        ensureCurrent();
                        note(success + " Please refresh.", true);
                    }
                });
            });

            detail.replaceChildren(head, form);
            window.AdminUI.openPanel(detail);

            checkPermissions();

            title.focus();

        }

        create.addEventListener("click", () => {
            if (!busy && current()) openEditor();
        });

        filters.addEventListener("submit", event => {
            event.preventDefault();

            if (!busy && current()) renderList();
        });

        reset.addEventListener("click", () => {
            if (busy || !current()) return;

            search.value = "";
            filter.value = "";
            renderList();
        });

        refresh.addEventListener("click", () => run(() => load()));

        run(() => load());
    }

    window.AdminServicesPage = Object.freeze({ render });
})();
/* NE Admin Save v1 */
