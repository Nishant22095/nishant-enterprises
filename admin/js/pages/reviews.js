(function reviewModule() {
    "use strict";

    const statuses = ["pending", "approved", "rejected"];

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

    function field(title, control) {
        const wrap = el("label", "ne-field");
        wrap.append(el("span", "", title), control);
        return wrap;
    }

    function option(value, text) {
        const node = el("option", "", text);
        node.value = value;
        return node;
    }

    function makeSelect(items) {
        const select = el("select");

        for (const [value, text] of items) {
            select.appendChild(option(value, text));
        }

        return select;
    }

    function label(value) {
        return String(value || "-")
            .replace(/\b\w/g, c => c.toUpperCase());
    }

    function validId(value) {
        return /^[1-9]\d{0,18}$/.test(String(value)) &&
            BigInt(String(value)) <= 9223372036854775807n;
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

    function ratingText(value) {
        const rating = Number(value);

        if (!Number.isInteger(rating) ||
            rating < 1 || rating > 5) {
            return "-";
        }

        return "★".repeat(rating) + "☆".repeat(5-rating) + "  " + rating + " / 5";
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
            !window.AdminPermissions.canPerform("reviews.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-reviews");

        const heading = el("div", "page-heading");

        heading.append(
            el("h2", "", "Review Management"),
            el("p", "", "Review and moderate customer feedback.")
        );

        const filters = el("form", "card ne-filters");

        const search = el("input");
        search.type = "search";
        search.maxLength = 150;
        search.placeholder = "Reviewer, comment or service";

        const status = makeSelect([
            ["", "All statuses"],
            ...statuses.map(value => [value, label(value)])
        ]);

        const rating = makeSelect([
            ["", "All ratings"],
            ...[5, 4, 3, 2, 1].map(value =>
                [String(value), value + " / 5"])
        ]);

        const service = makeSelect([["", "All services"]]);

        const limit = makeSelect([
            ["10", "10"],
            ["20", "20"],
            ["50", "50"]
        ]);

        limit.value = "20";

        const apply = btn("Apply Filters", true);
        apply.type = "submit";

        const reset = btn("Reset");
        const refresh = btn("Refresh");

        const actions = el("div", "ne-actions");
        actions.append(apply, reset, refresh);

        filters.append(
            field("Search", search),
            field("Rating", rating),
            field("Service", service),
            field("Records per page", limit),
            actions
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const listing = el("section", "card ne-listing");
        const detail = el("dialog", "card ne-detail");

        detail.hidden = true;

        root.append(heading, filters, message, detail, listing);
        window.AdminUI.prepareHeader(heading);
        window.AdminUI.prepareFilters(filters, 2);
        window.AdminUI.preparePanel(detail);
        const reviewTabs = el("div","ne-panel-tabs ne-review-tabs");
        reviewTabs.setAttribute("role","group");
        reviewTabs.setAttribute("aria-label","Filter by review status");
        function updateTabs() {
            [...reviewTabs.children].forEach(tab => tab.setAttribute("aria-pressed",String(tab.dataset.value === status.value)));
        }
        for (const [value,text] of [["","All Reviews"],["pending","Pending"],["approved","Approved"],["rejected","Rejected"]]) {
            const tab = btn(text);
            tab.dataset.value = value;
            tab.addEventListener("click", () => { status.value = value; updateTabs(); filters.requestSubmit(); });
            reviewTabs.append(tab);
        }
        status.addEventListener("change",updateTabs);
        filters.before(reviewTabs);
        updateTabs();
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
                    400: "Invalid review request.",
                    403: "You do not have permission for this action.",
                    404: "Review not found.",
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

        async function loadList(success = "") {
            ensureCurrent();
            closeDetails();

            note("");

            listing.replaceChildren(
                el("p", "ne-empty", "Loading reviews...")
            );

            const query = new URLSearchParams(applied);
            query.set("page", String(page));

            let result;

            try {
                await loadServices();

                result = await request(
                    "/reviews/admin?" + query.toString()
                );
            } catch (error) {
                if (current()) {
                    listing.replaceChildren(
                        el("p", "ne-empty", "Unable to load reviews.")
                    );
                }
                throw error;
            }

            ensureCurrent();

            const p = result.pagination;

            if (!Array.isArray(result.data) ||
                !p ||
                !Number.isSafeInteger(p.total_records) ||
                !Number.isSafeInteger(p.total_pages)) {
                throw new Error("INVALID_REVIEWS");
            }

            if (!result.data.length && page>1 && page>p.total_pages) {
                page=Math.max(1,p.total_pages);
                return loadList(success);
            }
            const header = el("div", "ne-list-header");

            header.append(
                el("h3", "", applied.has("status") ? label(applied.get("status")) + " Reviews" : "All Reviews"),
                el("span", "ne-muted", p.total_records + (p.total_records === 1 ? " review" : " reviews"))
            );

            listing.replaceChildren(header);

            if (result.data.length) {
                const wrap = el("div", "table-container");
                const table = el("table", "data-table");

                table.setAttribute("aria-label", "Customer Reviews");

                const head = el("thead");
                const tr = el("tr");

                for (const title of [
                    "Reviewer", "Service", "Rating",
                    "Status", "Date", "Action"
                ]) {
                    const th = el("th", "", title);
                    th.scope = "col";
                    tr.appendChild(th);
                }

                head.appendChild(tr);
                const body = el("tbody");

                for (const item of result.data) {
                    const row = el("tr");

                    const state = el("span", "status-badge",
                        label(item.status));

                    if (statuses.includes(item.status)) {
                        state.classList.add("status-" + item.status);
                    }

                    const stateCell = el("td");
                    stateCell.appendChild(state);

                    const action = el("td");
                    const view = btn("View Details");

                    lock(view,
                        !validId(item.id) ||
                        !statuses.includes(item.status)
                    );

                    view.addEventListener("click", () => {
                        if (!busy && current()) openDetails(item);
                    });

                    action.appendChild(view);
                    const reviewer = el("td","nr-person");
                    reviewer.append(el("strong","",item.reviewer_name || "Anonymous"));
                    if(item.comment) reviewer.append(el("span","nr-snippet",item.comment));

                    row.append(
                        reviewer,
                        el("td", "", item.service_name || "General"),
                        el("td", "ne-rating", ratingText(item.rating)),
                        stateCell,
                        el("td", "", dateText(item.created_at)),
                        action
                    );

                    body.appendChild(row);
                }

                table.append(head, body);
                window.AdminUI.decorateTable(table, p, "REV");
                wrap.appendChild(table);
                listing.appendChild(wrap);

            } else {
                const filtered = ["search","status","rating","service_id"].some(key=>applied.has(key));
                const empty = el("div","ne-review-empty");
                const star = el("span","nr-star","☆");
                star.setAttribute("aria-hidden","true");
                empty.append(star,el("strong","",filtered?"No matching reviews":"No reviews yet"),
                    el("p","ne-muted",filtered?"Try another rating, service or search term.":"Customer reviews will appear here for approval."));
                if(filtered){
                    const clear = btn("Clear Filters");
                    clear.addEventListener("click",()=>reset.click());
                    empty.append(clear);
                }
                listing.append(empty);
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

        function openDetails(item) {
            ensureCurrent();

            const id = String(item.id);

            if (!validId(id)) return;

            closeDetails();

            const head = el("div", "ne-list-header");
            const title = el("h3", "", "Review #" + id);

            title.tabIndex = -1;

            const close = btn("Close");
            close.addEventListener("click", closeDetails);

            head.append(title, close);

            const grid = el("div", "ne-details-grid");

            for (const [name, value] of [
                ["Reviewer", item.reviewer_name],
                ["Service", item.service_name || "General"],
                ["Rating", ratingText(item.rating)],
                ["Current Status", label(item.status)],
                ["Submitted", dateText(item.created_at)],
                ["Moderated", dateText(item.moderated_at)]
            ]) {
                const box = el("div", "ne-detail-item");

                box.append(
                    el("span", "ne-muted", name),
                    el("strong", "", value || "-")
                );

                grid.appendChild(box);
            }

            const comment = el("div", "ne-detail-item");

            comment.append(
                el("span", "ne-muted", "Customer Review"),
                el("p", "ne-review-comment", item.comment || "-")
            );

            const form = el("form", "ne-editor");

            const actions = el("div", "ne-actions ne-quick-actions");
            const picked=el("input");
            picked.type="hidden";
            picked.value=item.status;
            const summary=el("p","ne-draft-status","Choose a status, then press Save Changes.");
            summary.setAttribute("role","status");
            const save=btn("Save Changes",true);
            save.type="button";
            const footer=el("div","ne-actions ne-form-footer");
            footer.append(save);
            lock(save,true);
            form.addEventListener("submit",e=>e.preventDefault());
            const remove = btn("Delete Review");
            remove.classList.add("ne-delete");
            for (const [value, text, style] of [
                ["approved", "Approve", "btn-success"],
                ["rejected", "Reject", "ne-delete"],
                ["pending", "Mark Pending", ""]
            ]) {
                if (!window.AdminPermissions.canPerform("reviews.moderate")) continue;
                const change = btn(text);
                if (style) change.classList.add(style);
                change.setAttribute("aria-pressed", String(value === item.status));
                change.dataset.choice=value;
                change.type="button";
                change.addEventListener("click",()=>{
                    if(busy||!current()||!window.AdminPermissions.canPerform("reviews.moderate"))return;
                    picked.value=value;
                    for(const b of actions.children)b.setAttribute("aria-pressed",String(b.dataset.choice===value));
                    const dirty=value!==item.status;
                    summary.textContent=dirty?"Unsaved: "+label(item.status)+" → "+label(value):"Current status: "+label(value);
                    summary.classList.toggle("ne-dirty-status",dirty);
                    lock(save,!dirty);
                    lock(remove,dirty);
                    note("");
                });
                actions.appendChild(change);
            }

            if (window.AdminPermissions.canPerform("reviews.delete")) {
                const danger = el("div", "ne-review-danger");
                danger.append(remove);
                form.append(danger);

                remove.addEventListener("click", () => {
                    if (busy || !current() ||
                        !window.AdminPermissions.canPerform(
                            "reviews.delete"
                        )) return;

                    if (!window.confirm(
                        "Permanently delete review #" + id +
                        "? This action cannot be undone."
                    )) return;

                    run(async () => {
                        await request("/reviews/" + id, {
                            method: "DELETE",
                            body: {}
                        });

                        ensureCurrent();
                        closeDetails();
                        page = 1;

                        try {
                            await loadList("Review deleted successfully.");
                        } catch {
                            ensureCurrent();
                            note("Review deleted. Please refresh.", true);
                        }
                    });
                });
            }

            if(window.AdminPermissions.canPerform("reviews.moderate")){
                form.prepend(actions,picked,summary,footer);
                save.addEventListener("click",()=>run(async()=>{
                    const value=picked.value;
                    if(!window.AdminPermissions.canPerform("reviews.moderate")||!statuses.includes(value)||value===item.status)return;
                    await request("/reviews/"+id,{method:"PATCH",body:{status:value}});
                    ensureCurrent();
                    closeDetails();
                    try{
                        await loadList("Review status saved: "+label(value)+".");
                    }catch{
                        ensureCurrent();
                        note("Review saved. Refresh the list.",true);
                    }
                }));
            }

            detail.replaceChildren(head, grid, comment, form);
            window.AdminUI.openPanel(detail);

            title.focus();

        }

        filters.addEventListener("submit", event => {
            event.preventDefault();

            run(async () => {
                applied = new URLSearchParams({
                    limit: limit.value
                });

                const values = {
                    search: search.value.trim(),
                    status: status.value,
                    rating: rating.value,
                    service_id: service.value
                };

                for (const [key, value] of Object.entries(values)) {
                    if (value) applied.set(key, value);
                }

                page = 1;
                await loadList();
            });
        });

        reset.addEventListener("click", () => {
            search.value = "";
            status.value = "";
            updateTabs();
            rating.value = "";
            service.value = "";
            limit.value = "20";

            run(async () => {
                applied = new URLSearchParams({ limit: "20" });
                page = 1;
                await loadList();
            });
        });

        refresh.addEventListener("click", () => run(() => loadList()));

        if (window.AdminUI.consumeAction("reviews","pending")) {
            status.value = "pending";
            applied.set("status","pending");
            updateTabs();
        }
        run(() => loadList());
    }

    window.AdminReviewsPage = Object.freeze({ render });
})();
/* NE Admin 7-9 v1 */
/* NE Admin Save v1 */
/* NE Close After Save v1 */
