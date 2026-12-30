"use strict";

/* ========================================
   NISHANT ENTERPRISES
   SHARED ADMIN UI COMPONENTS
======================================== */

(function () {

    /* ===== Common Content States ===== */

    function createState({
        type = "empty",
        title = "",
        message = ""
    } = {}) {

        const stateClasses = new Map([
            ["empty", "empty-state"],
            ["loading", "loading-state"],
            ["error", "error-state"],
            ["pending", "empty-state"]
        ]);

        const container = document.createElement("div");

        container.className =
            stateClasses.get(type) || "empty-state";

        if (type === "loading") {

            container.setAttribute("role", "status");
            container.setAttribute("aria-busy", "true");

        }

        if (type === "error") {

            container.setAttribute("role", "alert");

        }

        if (title) {

            const heading = document.createElement("h3");

            heading.textContent = title;

            container.appendChild(heading);

        }

        if (message) {

            const paragraph = document.createElement("p");

            paragraph.textContent = message;

            container.appendChild(paragraph);

        }

        return container;

    }


    /* ===== Toast Notifications ===== */

    function showToast(message, type = "info") {

        const container =
            document.getElementById("toastContainer");

        if (!container || !message) {

            return null;

        }

        const allowedTypes = [
            "info",
            "success",
            "error",
            "warning"
        ];

        const safeType = allowedTypes.includes(type)
            ? type
            : "info";

        const toast = document.createElement("div");

        toast.className = `toast toast-${safeType}`;

        toast.textContent = String(message);

        container.appendChild(toast);

        window.setTimeout(() => {

            toast.remove();

        }, 6000);

        return toast;

    }


    // Compact records: display serial numbers without changing permanent IDs.
    function decorateTable(table, pagination = null, prefix = null) {
        const head = table.tHead?.rows[0];
        if (!head || table.classList.contains("ne-table-cards")) return;
        const offset = pagination && Number.isSafeInteger(pagination.page) && Number.isSafeInteger(pagination.limit) ? (pagination.page - 1) * pagination.limit : 0;
        const reference = Boolean(prefix && head.cells[0]?.textContent.trim() === "ID");
        const serial = document.createElement("th");
        serial.scope = "col";
        serial.textContent = "S.No.";
        head.insertBefore(serial, head.firstChild);
        if (reference) {
            head.cells[1].textContent = "Reference";
        }
        let index = 0;
        for (const body of table.tBodies) {
            for (const row of body.rows) {
                const cell = row.insertCell(0);
                cell.textContent = String(offset + (++index));
                if (reference && /^\d+$/.test(row.cells[1]?.textContent || "")) {
                    row.cells[1].textContent = "NE-" + prefix + "-" + row.cells[1].textContent.padStart(6, "0");
                }
                [...row.cells].forEach((c,i) => { c.dataset.label = head.cells[i]?.textContent || ""; });
            }
        }
        table.classList.add("ne-table-cards");
        table.setAttribute("role", "table");
        head.setAttribute("role", "row");
        for (const th of head.cells) th.setAttribute("role", "columnheader");
        for (const body of table.tBodies) {
            body.setAttribute("role", "rowgroup");
            for (const row of body.rows) {
                row.setAttribute("role", "row");
                for (const cell of row.cells) cell.setAttribute("role", "cell");
            }
        }
    }

    function addExport(heading, kind) {
        if (!window.AdminPermissions.canPerform("reports.export") ||
            !["enquiries","bookings","customers"].includes(kind)) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-secondary";
        button.textContent = "Download CSV";
                styleControl(button);
        const feedback = document.createElement("div");
        feedback.className = "ne-message ne-action-feedback";
        feedback.setAttribute("role","status");
        heading.append(button, feedback);
        button.addEventListener("click", async () => {
            if (button.disabled || !window.AdminPermissions.canPerform("reports.export")) return;
            const profile = window.AdminSession.getProfile();
            button.disabled = true;
            button.dataset.locked = "true";
            button.textContent = "Preparing CSV...";
            feedback.textContent = "";
            try {
                const base = new URL(window.AdminConfig.apiBaseUrl);
                if (base.origin !== window.location.origin) throw new Error("INVALID_ORIGIN");
                const res = await fetch(base.href.replace(/\/+$/, "") + "/export/" + kind, {
                    credentials:"same-origin", cache:"no-store", redirect:"error",
                    signal:AbortSignal.timeout(20000)
                });
                if (!res.ok || !(res.headers.get("content-type") || "").includes("text/csv"))
                    throw new Error("EXPORT_FAILED");
                const blob = await res.blob();
                if (!button.isConnected || window.AdminSession.getProfile() !== profile) return;
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url; link.download = kind + ".csv";
                document.body.appendChild(link); link.click(); link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 10000);
                feedback.className = "ne-message ne-action-feedback";
                feedback.textContent = "CSV ready. Check your downloads.";
            } catch {
                feedback.className = "ne-message ne-error ne-action-feedback";
                feedback.textContent = "Export failed. Check your session and try again.";
            } finally {
                button.dataset.locked = "false";
                button.disabled = false;
                button.textContent = "Download CSV";
                styleControl(button);
            }
        });
    }

    // A single heading layout for every management module.
    function prepareHeader(heading) {
        if (!heading || heading.classList.contains("ne-module-header")) return;
        const copy = document.createElement("div");
        copy.className = "ne-heading-copy";
        const side = document.createElement("div");
        side.className = "ne-heading-side";
        const actions = document.createElement("div");
        actions.className = "ne-heading-actions";
        for (const node of [...heading.children]) {
            if (["H2","H3","P"].includes(node.tagName)) copy.append(node);
            else if (node.matches("button,a.btn")) actions.append(node);
            else side.append(node);
        }
        side.prepend(actions);
        heading.classList.add("ne-module-header");
        heading.append(copy, side);
        if (!side.querySelector("button,a.btn")) side.hidden = true;
    }

    // Keep common search/status filters visible; optional fields stay available.
    function prepareFilters(form, visibleCount = 2) {
        if (!form || form.classList.contains("ne-filter-toolbar")) return;
        const fields = [...form.children].filter(node => node.classList.contains("ne-field"));
        const actions = [...form.children].find(node => node.classList.contains("ne-actions"));
        if (!actions || !fields.length) return;
        const main = document.createElement("div");
        main.className = "ne-filter-main";
        for (const field of fields.slice(0, visibleCount)) main.append(field);
        const advanced = document.createElement("div");
        advanced.className = "ne-filter-advanced";
        advanced.hidden = true;
        for (const field of fields.slice(visibleCount)) advanced.append(field);
        if (advanced.children.length) {
            const more = document.createElement("button");
            more.type = "button";
            more.className = "btn btn-secondary ne-more-filters";
            more.textContent = "More Filters";
            more.setAttribute("aria-expanded", "false");
            more.addEventListener("click", () => {
                advanced.hidden = !advanced.hidden;
                more.textContent = advanced.hidden ? "More Filters" : "Fewer Filters";
                more.setAttribute("aria-expanded", String(!advanced.hidden));
            });
            actions.append(more);
        }
        const strip = document.createElement("div");
        strip.className = "ne-filter-tools";
        const reset = [...actions.children].find(node => node.textContent.trim() === "Reset");
        const refresh = [...actions.children].find(node => node.textContent.trim() === "Refresh");
        const more = actions.querySelector(".ne-more-filters");
        if (reset) { reset.textContent = "Clear"; reset.title = "Reset filters"; strip.append(reset); }
        if (more) { more.textContent = "Filters"; more.addEventListener("click", () => {
            more.textContent = advanced.hidden ? "Filters" : "Hide filters";
        }); strip.append(more); }
        if (refresh) { refresh.title = "Refresh results"; strip.append(refresh); }
        for (const field of fields) {
            const search = field.querySelector('input[type="search"]');
            if (search) field.classList.add("ne-search-field");
        }
        form.classList.add("ne-filter-toolbar");
        form.append(main, actions, strip, advanced);
    }

    // Native dialog retains focus management, keyboard navigation, and background inertness.
    const panelValues = new WeakMap();
    function panelSnapshot(panel) {
        return JSON.stringify([...panel.querySelectorAll("input,select,textarea")].map(node =>
            node.type === "checkbox" || node.type === "radio" ? node.checked : node.value
        ));
    }
    function preparePanel(panel) {
        panel.classList.add("ne-side-panel");
        panel.setAttribute("aria-label", "Record details");
        panel.addEventListener("cancel", event => {
            event.preventDefault();
            const close = panel.querySelector(".ne-list-header button");
            if (close && !close.disabled) close.click();
        });
        panel.addEventListener("click", event => {
            const button = event.target.closest?.("button");
            if (button && button === panel.querySelector(".ne-list-header button") &&
                panelValues.has(panel) &&
                panelSnapshot(panel) !== panelValues.get(panel) &&
                !window.confirm("Discard unsaved changes?")) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, true);
    }
    function openPanel(panel) {
        panel.hidden = false;
        panelValues.set(panel, panelSnapshot(panel));
        panel.setAttribute("aria-label", panel.querySelector("h3")?.textContent || "Record details");
        if (!panel.open && typeof panel.showModal === "function") panel.showModal();
        panel.scrollTop = 0;
    }
    function closePanel(panel) {
        if (panel.open && typeof panel.close === "function") panel.close();
        panel.hidden = true;
        panelValues.delete(panel);
    }
    function placeFeedback(message, panel, fallback, text, error = false) {
        if (panel && !panel.hidden) {
            const quick = /status (updated|saved)/i.test(text) && panel.querySelector(".ne-quick-actions");
            const actions = quick || [...panel.querySelectorAll(".ne-actions")].pop();
            if (actions) actions.after(message);
            else {
                const form = panel.querySelector("form");
                (form || panel).append(message);
            }
        } else if (fallback) {
            fallback.after(message);
        }
        message.className = error ? "ne-message ne-error ne-local-feedback" : "ne-message ne-local-feedback";
        message.textContent = text || "";
    }
    // Contact actions use only the phone number returned for the current record.
    function contactActions(phone) {
        const raw = String(phone ?? "").replace(/[\s()-]/g, "");
        const local = raw.replace(/^\+91/, "");
        if (!/^[6-9]\d{9}$/.test(local)) return document.createDocumentFragment();
        const group = document.createElement("div");
        group.className = "ne-contact-actions";
        for (const [label, href, style] of [
            ["Call", "tel:+91" + local, "btn btn-secondary"],
            ["WhatsApp", "https://wa.me/91" + local, "btn btn-success"]
        ]) {
            const link = document.createElement("a");
            link.className = style;
            link.href = href;
            link.textContent = label;
            if (label === "WhatsApp") { link.target = "_blank"; link.rel = "noopener noreferrer"; }
            group.append(link);
        }
        const copy = document.createElement("button");
        copy.type = "button"; copy.className = "btn btn-secondary"; copy.textContent = "Copy Number";
        const note = document.createElement("span");
        note.className = "ne-message"; note.setAttribute("role", "status");
        copy.addEventListener("click", async () => {
            try { await navigator.clipboard.writeText("+91" + local); note.textContent = "Number copied."; }
            catch { note.textContent = "Unable to copy number."; }
        });
        group.append(copy, note);
        return group;
    }



    // Optional one-shot navigation actions, validated against existing permissions.
    let queuedAction = null;
    const pageActions = Object.freeze({
        "bookings:create":"bookings.create",
        "enquiries:new":"enquiries.view",
        "gallery:upload":"gallery.upload",
        "reviews:pending":"reviews.moderate",
        "profile:password":null
    });
    function navigateAction(page, action) {
        const key = page + ":" + action;
        if (!Object.hasOwn(pageActions,key)) return;
        if (pageActions[key] && !window.AdminPermissions.canPerform(pageActions[key])) return;
        const profile = window.AdminSession.getProfile();
        if (!profile) return;
        queuedAction = { key, profile };
        if (window.location.hash === "#" + page) window.dispatchEvent(new Event("hashchange"));
        else window.location.hash = page;
    }
    function consumeAction(page, action) {
        const request = queuedAction;
        if (!request) return false;
        queuedAction = null;
        const key = page + ":" + action;
        return request.key === key && request.profile === window.AdminSession.getProfile() &&
            (!pageActions[key] || window.AdminPermissions.canPerform(pageActions[key]));
    }
    function setPendingCounts(summary) {
        const counts = { enquiries: summary?.enquiry_status?.new,
            bookings: summary?.booking_status?.pending, reviews: summary?.pending_reviews };
        for (const [page,value] of Object.entries(counts)) {
            const link = document.querySelector('.nav-link[data-page="' + page + '"]');
            if (!link) continue;
            link.querySelector(".ne-nav-count")?.remove();
            if (!Number.isSafeInteger(value) || value <= 0 || link.closest("li")?.hidden) continue;
            const badge = document.createElement("span");
            badge.className = "ne-nav-count";
            badge.textContent = String(value);
            badge.title = "Pending count at last refresh";
            link.append(badge);
        }
    }
    function confirmStatus(root,name,before,after){
        return new Promise(resolve=>{
            const panel=document.createElement("dialog");
            panel.className="card ne-detail ne-confirm-status";
            panel.hidden=true;
            const header=document.createElement("div");
            header.className="ne-list-header";
            const title=document.createElement("h3");
            title.textContent="Change status";
            const cancel=document.createElement("button");
            cancel.type="button";cancel.className="btn btn-secondary";cancel.textContent="Close";styleControl(cancel);
            header.append(title,cancel);
            const who=document.createElement("strong");
            who.textContent=name;
            const info=document.createElement("p");
            info.className="ne-dirty-status";
            info.textContent=before+" → "+after+" (not saved)";
            const save=document.createElement("button");
            save.type="button";save.className="btn btn-primary";save.textContent="Save Changes";styleControl(save);
            panel.append(header,who,info,save);
            preparePanel(panel);
            root.append(panel);
            let done=false;
            function finish(ok){
                if(done)return;
                done=true;
                closePanel(panel);
                panel.remove();
                resolve(ok);
            }
            cancel.addEventListener("click",()=>finish(false));
            save.addEventListener("click",()=>finish(true));
            panel.addEventListener("close",()=>finish(false));
            openPanel(panel);
            cancel.focus();
        });
    }
    function closeAllPanels() {
        document.querySelectorAll("dialog.ne-side-panel[open]").forEach(closePanel);
    }

    function styleControl(node) {
        const label = node.textContent.trim();
        const kind = /^(Refresh|Load \/ Refresh Photos)$/.test(label) ? "refresh" : /^(View|Edit)/.test(label) ? "view" :
            /^(Download|Export)/.test(label) ? "export" :
            /^(Delete|Remove|Reject|Deactivate|Hide)( |$)/.test(label) ? "danger" :
            /^(Approve|Activate|Show)( |$)/.test(label) ? "positive" :
            /^(New|Add|Create|Invite)( |$)/.test(label) ? "create" :
            /^(Upload)( |$)/.test(label) ? "upload" :
            /^(Save|Update)( |$)/.test(label) ? "save" :
            /^(Apply Filters|Search)$/.test(label) ? "search" :
            /^(Close|Cancel|Reset|Refresh|Previous|Next)$/.test(label) ? label.toLowerCase() : "";
        if (kind) node.dataset.control = kind;
        return node;
    }
    function calendarDate(value) {
        if (!value) return "";
        const raw = String(value);
        if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
        const date = new Date(raw);
        if (!Number.isFinite(date.getTime())) return "";
        const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
            timeZone:"Asia/Kolkata", year:"numeric", month:"2-digit", day:"2-digit"
        }).formatToParts(date).map(p => [p.type,p.value]));
        return parts.year + "-" + parts.month + "-" + parts.day;
    }
    function calendarText(value) {
        const day = calendarDate(value);
        return day ? new Date(day+"T00:00:00Z").toLocaleDateString("en-IN", {
            timeZone:"UTC", day:"2-digit", month:"short", year:"numeric"
        }) : "-";
    }
    let queuedRecord = null;
    function navigateRecord(page, id) {
        if (!["bookings","enquiries"].includes(page) || !/^[1-9]\d{0,18}$/.test(String(id)) ||
            !window.AdminPermissions.canPerform(page+".view")) return;
        queuedRecord = {page, id:String(id), profile:window.AdminSession.getProfile()};
        if (window.location.hash === "#"+page) window.dispatchEvent(new Event("hashchange"));
        else window.location.hash = page;
    }
    function consumeRecord(page) {
        const value = queuedRecord;
        queuedRecord = null;
        return value?.page === page && value.profile === window.AdminSession.getProfile() &&
            window.AdminPermissions.canPerform(page+".view") ? value.id : null;
    }

    /* ===== Public Component Functions ===== */

    window.AdminUI = Object.freeze({

        confirmStatus, createState, styleControl, calendarDate, calendarText, navigateRecord, consumeRecord,
        showToast,
        decorateTable,
        addExport, prepareHeader, prepareFilters, preparePanel, openPanel, closePanel, placeFeedback, contactActions, navigateAction, consumeAction, setPendingCounts, closeAllPanels

    });

})();
/* NE Admin Save v1 */
