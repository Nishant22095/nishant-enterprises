(function reportsModule() {
    "use strict";

    const number = new Intl.NumberFormat("en-IN");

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

    function count(value) {
        if (!Number.isSafeInteger(value) || value < 0) {
            throw new Error("INVALID_REPORT_COUNT");
        }

        return value;
    }

    function defaultPeriod() {
        const parts = new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const p = Object.fromEntries(
            parts.map(part => [part.type, part.value])
        );

        const start = new Date(Date.UTC(
            Number(p.year),
            Number(p.month) - 6,
            1
        ));

        return {
            from: start.toISOString().slice(0, 10),
            to: `${p.year}-${p.month}-${p.day}`
        };
    }

    function validPeriod(from, to) {
        if (!from || !to || from > to) return false;

        const a = new Date(from);
        const b = new Date(to);

        if (Number.isNaN(a.getTime()) ||
            Number.isNaN(b.getTime())) return false;

        const months =
            (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
            b.getUTCMonth() - a.getUTCMonth() + 1;

        return months >= 1 && months <= 24;
    }

    function monthList(from, to) {
        const dates = [];
        const current = new Date(from.slice(0, 7) + "-01T00:00:00Z");
        const end = to.slice(0, 7);

        while (current.toISOString().slice(0, 7) <= end) {
            dates.push(current.toISOString().slice(0, 7));
            current.setUTCMonth(current.getUTCMonth() + 1);
        }

        return dates;
    }

    function bar(value, maximum, secondary = false) {
        const row = el("div", "nd-bar-row");
        const track = el("div", "nd-track");

        const fill = el(
            "div",
            secondary ? "nd-fill nd-fill-alt" : "nd-fill"
        );

        fill.style.width =
            `${maximum ? value / maximum * 100 : 0}%`;

        track.appendChild(fill);

        row.append(
            track,
            el("strong", "", number.format(value))
        );

        return row;
    }

    function chart(title, rows, labelKey) {
        const section = el("section", "card nd-card");

        section.appendChild(
            el("h3", "nd-card-title", title)
        );

        const legend = el("div", "nd-legend");

        legend.append(
            el("span", "nd-blue-label", "Enquiries"),
            el("span", "nd-orange-label", "Bookings")
        );

        section.appendChild(legend);

        const max = Math.max(1, ...rows.flatMap(row => [
            count(row.enquiries),
            count(row.bookings)
        ]));

        for (const row of rows) {
            const group = el("div", "nd-chart-group nd-service-row");
            const bars = el("div", "nd-service-bars");
            bars.append(bar(row.enquiries,max),bar(row.bookings,max,true));
            group.append(el("strong", "nd-month", row[labelKey]), bars);

            section.appendChild(group);
        }

        return section;
    }

    function reportTable(rows) {
        const card = el("section", "card ne-listing");

        card.appendChild(
            el("h3", "ne-list-header", "Service-wise Report")
        );

        if (!rows.length) {
            card.appendChild(
                el("p", "ne-empty", "No service data available.")
            );
            return card;
        }

        const wrap = el("div", "table-container");
        const table = el("table", "data-table");

        table.setAttribute("aria-label", "Service-wise Report");

        const head = el("thead");
        const tr = el("tr");

        for (const title of [
            "Service", "Enquiries", "Bookings"
        ]) {
            const th = el("th", "", title);
            th.scope = "col";
            tr.appendChild(th);
        }

        head.appendChild(tr);

        const body = el("tbody");

        for (const row of rows) {
            const tr = el("tr");

            tr.append(
                el("td", "", row.service_name || "-"),
                el("td", "", number.format(count(row.enquiries))),
                el("td", "", number.format(count(row.bookings)))
            );

            body.appendChild(tr);
        }

        table.append(head, body);
        window.AdminUI.decorateTable(table);
        const totals=el("tr","nr-totals");
        const title=el("th","","Total");
        title.scope="row";
        title.colSpan=tr.children.length-2;
        totals.append(title);
        for(const key of ["enquiries","bookings"]){
            const cell=el("td","",number.format(rows.reduce((sum,row)=>sum+count(row[key]),0)));
            cell.dataset.label=key==="enquiries"?"Enquiries":"Bookings";
            totals.append(cell);
        }
        const foot=el("tfoot");
        foot.append(totals);
        table.append(foot);
        wrap.appendChild(table);
        card.appendChild(wrap);

        return card;
    }

    function render(container) {
        const profile = window.AdminSession.getProfile();

        if (!profile ||
            !window.AdminPermissions.canPerform("reports.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-reports");

        const heading = el("div", "page-heading");

        heading.append(
            el("h2", "", "Business Reports"),
            el("p", "", "Analyse business performance and service activity.")
        );

        const filters = el("form", "card ne-filters ne-report-filters");

        const from = el("input");
        from.type = "date";
        from.required = true;

        const to = el("input");
        to.type = "date";
        to.required = true;

        const defaults = defaultPeriod();

        from.value = defaults.from;
        to.value = defaults.to;

        const generate = btn("Generate Report", true);
        generate.type = "submit";

        const reset = btn("Reset");

        const actions = el("div", "ne-actions");
        actions.append(generate, reset);

        const presets = el("div", "ne-period-presets");
        const refresh=btn("Refresh");
        refresh.classList.add("nr-refresh");
        refresh.addEventListener("click",()=>{ if(filters.reportValidity())run(loadReport); });
        const toolbar=el("div","nr-toolbar");
        toolbar.append(presets,refresh);
        const currentDate = () => new Date(defaultPeriod().to + "T00:00:00Z");
        function setPeriod(kind) {
            const end = currentDate();
            const start = new Date(end);
            if (kind === "This Week") start.setUTCDate(start.getUTCDate() - ((start.getUTCDay()+6)%7));
            if (kind === "This Month") start.setUTCDate(1);
            if (kind === "Last 6 Months") { start.setUTCDate(1); start.setUTCMonth(start.getUTCMonth()-5); }
            if (kind === "This Year") { start.setUTCDate(1); start.setUTCMonth(0); }
            from.value = start.toISOString().slice(0,10);
            to.value = end.toISOString().slice(0,10);
            run(loadReport);
        }
        const custom = el("div", "ne-custom-period");
        custom.append(field("From date", from), field("To date", to), actions);
        const choose = label => {
            custom.hidden = label !== "Custom";
            [...presets.children].forEach(node => node.setAttribute("aria-pressed",String(node.textContent === label)));
        };
        for (const label of ["Today","This Week","This Month","Last 6 Months","This Year","Custom"]) {
            const preset = btn(label);
            preset.addEventListener("click", () => {
                choose(label);
                if (label !== "Custom") setPeriod(label); else from.focus();
            });
            presets.append(preset);
        }
        filters.append(toolbar, custom);
        choose("Last 6 Months");

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const content = el("div", "nd-content");
        const displayedPeriod=el("p","nr-period");
        displayedPeriod.hidden=true;
        for(const input of [from,to])input.addEventListener("input",()=>{
            note("Select Generate Report to apply your dates.");
        });

        root.append(heading, filters, displayedPeriod, message, content);
        window.AdminUI.prepareHeader(heading);
        container.replaceChildren(root);

        let busy = false;
        let exportTarget = null;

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
            if (exportTarget) exportTarget.append(message); else filters.after(message);
            message.textContent = text;
            message.className = error
                ? "ne-message ne-error"
                : "ne-message";
        }

        function setBusy(value) {
            busy = value;

            root.querySelectorAll(
                "button,input,select"
            ).forEach(node => {
                node.disabled = value;
            });

            content.setAttribute("aria-busy", String(value));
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
                        ? "Permission denied."
                        : error.status === 400
                            ? "Invalid request or export limit exceeded."
                            : "Unable to complete request. Please try again.",
                    true
                );

            } finally {
                if (attached()) setBusy(false);
            }
        }

        async function loadReport() {
            const period = {
                from: from.value,
                to: to.value
            };

            if (!validPeriod(period.from, period.to)) {
                note("Select a valid date range of up to 24 calendar months.",
                    true);
                return;
            }

            content.replaceChildren();
            displayedPeriod.hidden=true;
            note("Generating report...");

            const query = new URLSearchParams(period);

            const result = await window.AdminSession.getProtected(
                "/dashboard/reports?" + query.toString()
            );

            ensureCurrent();

            const report = result?.data;

            if (result?.success !== true ||
                !Array.isArray(report?.monthly) ||
                !Array.isArray(report?.service_wise)) {
                throw new Error("INVALID_REPORT");
            }

            const monthly = monthList(
                period.from,
                period.to
            ).map(month => {
                const record = report.monthly.find(
                    item => item.month === month
                ) || { enquiries: 0, bookings: 0 };

                return {
                    month,
                    enquiries: count(record.enquiries),
                    bookings: count(record.bookings)
                };
            });

            const totalEnquiries = monthly.reduce(
                (sum, row) => sum + row.enquiries, 0
            );

            const totalBookings = monthly.reduce(
                (sum, row) => sum + row.bookings, 0
            );

            const stats = el("div", "nd-stats ne-report-stats");

            for (const [title, value] of [
                ["Enquiries in Period", totalEnquiries],
                ["Bookings Created", totalBookings],
                ["Services in Report", report.service_wise.length]
            ]) {
                const card = el("div", "card nd-stat");

                card.append(
                    el("span", "nd-muted", title),
                    el("strong", "nd-value", number.format(value))
                );

                stats.appendChild(card);
            }

            const charts = el("div", "nd-charts");

            charts.append(
                monthly.length <= 6 ? window.AdminDashboardPage.trend(monthly, { months: monthly.map(row => row.month), description:"Selected report period" }) : chart("Monthly Trends", monthly, "month"),
                chart("Service Performance",
                    report.service_wise, "service_name")
            );

            content.replaceChildren(stats, charts, reportTable(report.service_wise));

            displayedPeriod.textContent=window.AdminUI.calendarText(period.from)+" – "+window.AdminUI.calendarText(period.to)+" (IST)";
            displayedPeriod.hidden=false;
            note("");
        }

        async function exportCsv(resource) {
            if (!["enquiries", "bookings", "customers"].includes(resource)) {
                return;
            }

            if (!window.AdminPermissions.canPerform("reports.export")) {
                return;
            }

            const verified = await window.AdminSession.revalidate();

            ensureCurrent();

            if (verified?.id !== profile.id ||
                verified.role !== "owner") {
                throw new Error("EXPORT_DENIED");
            }

            const base = new URL(window.AdminConfig.apiBaseUrl);

            const url = new URL(
                base.href.replace(/\/+$/, "") +
                "/export/" + resource
            );

            if (url.origin !== window.location.origin ||
                url.origin !== base.origin) {
                throw new Error("INVALID_EXPORT_URL");
            }

            note("Preparing " + resource + " CSV...");

            const response = await fetch(url.href, {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store",
                redirect: "error",
                referrerPolicy: "no-referrer",
                signal: AbortSignal.timeout(30000)
            });

            ensureCurrent();

            if (response.status === 401) {
                window.AdminSession.lockLocal();
                window.location.reload();
                return;
            }

            if (!response.ok) {
                const error = new Error("EXPORT_FAILED");
                error.status = response.status;
                throw error;
            }

            const type = response.headers.get("content-type") || "";

            if (!/^text\/csv\b/i.test(type)) {
                throw new Error("INVALID_CSV");
            }

            const blob = await response.blob();

            ensureCurrent();

            const objectUrl = URL.createObjectURL(blob);

            const link = el("a");
            link.href = objectUrl;
            link.download = resource + ".csv";

            document.body.appendChild(link);

            try {
                link.click();
            } finally {
                link.remove();

                setTimeout(() => {
                    URL.revokeObjectURL(objectUrl);
                }, 1000);
            }

            note("CSV download requested successfully.");
        }

        if (window.AdminPermissions.canPerform("reports.export")) {
            const exports = el("details", "ne-export-menu");

            const exportSummary = el("summary", "btn btn-secondary ne-export-summary", "Export Data ▾");
            window.AdminUI.styleControl(exportSummary);
            exports.append(exportSummary);
            const menu = el("div", "ne-export-popup");
            menu.append(el("p", "ne-muted",
                    "Each CSV includes all dates. The report period applies only to the charts and table."));

            const buttons = el("div", "ne-export-items");

            for (const resource of [
                "enquiries", "bookings", "customers"
            ]) {
                const button = btn(
                    "Download " +
                    resource.charAt(0).toUpperCase() +
                    resource.slice(1) + " CSV"
                );

                button.addEventListener("click", () => {
                    if (busy || !current()) return;

                    if (!window.confirm(
                        "Download all " + resource +
                        " records as CSV? Keep the downloaded file private."
                    )) return;

                    exportTarget = buttons;
                    run(() => exportCsv(resource)).finally(() => { exportTarget = null; });
                });

                buttons.appendChild(button);
            }

            menu.appendChild(buttons);
            exports.append(menu);
            const side = heading.querySelector(".ne-heading-side");
            side.hidden = false;
            side.append(exports);
            exports.addEventListener("keydown",event=>{
                if(event.key==="Escape"){exports.open=false;exportSummary.focus();}
            });
            root.addEventListener("click",event=>{if(!exports.contains(event.target))exports.open=false;});
        }

        filters.addEventListener("submit", event => {
            event.preventDefault();
            run(loadReport);
        });

        reset.addEventListener("click", () => {
            const period = defaultPeriod();
            choose("Last 6 Months");
            from.value = period.from;
            to.value = period.to;

            run(loadReport);
        });

        run(loadReport);
    }

    window.AdminReportsPage = Object.freeze({ render });
})();
/* NE Admin 7-9 v1 */
