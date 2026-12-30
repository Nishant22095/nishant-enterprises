(function dashboardModule() {
    "use strict";

    const number = new Intl.NumberFormat("en-IN");
    const compactNumber = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

    function element(tag, cls, value) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (value !== undefined) node.textContent = String(value);
        return node;
    }

    function count(value) {
        if (!Number.isSafeInteger(value) || value < 0) {
            throw new Error("Invalid dashboard count");
        }
        return value;
    }

    function label(value) {
        return String(value || "Unknown")
            .replace(/_/g, " ")
            .replace(/\b\w/g, x => x.toUpperCase());
    }

    function dateLabel(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) || !value
            ? "-"
            : date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata"
            });
    }

    function card(title) {
        const node = element("section", "card nd-card");
        node.appendChild(element("h3", "nd-card-title", title));
        return node;
    }

    function bar(value, max, secondary = false) {
        const row = element("div", "nd-bar-row");
        const track = element("div", "nd-track");
        const fill = element(
            "div",
            secondary ? "nd-fill nd-fill-alt" : "nd-fill"
        );

        fill.style.width =
            `${max ? value / max * 100 : 0}%`;

        track.appendChild(fill);
        row.append(track, element("strong", "", number.format(value)));

        return row;
    }

    function getPeriod() {
        const parts = new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const p = Object.fromEntries(
            parts.map(x => [x.type, x.value])
        );

        const months = Array.from({ length: 6 }, (_, i) => {
            return new Date(Date.UTC(
                Number(p.year),
                Number(p.month) - 6 + i,
                1
            )).toISOString().slice(0, 7);
        });

        return {
            months,
            from: months[0] + "-01",
            to: `${p.year}-${p.month}-${p.day}`
        };
    }

    async function request(route) {
        const result = await window.AdminSession.getProtected(route);

        if (result?.success !== true || !result.data) {
            throw new Error("Invalid dashboard response");
        }

        return result.data;
    }

    function statistics(summary) {
        const grid = element("div", "nd-stats");

        const items = [
            ["Total Enquiries", "total_enquiries", "enquiries"],
            ["Total Bookings", "total_bookings", "bookings"],
            ["Total Customers", "total_customers", "customers"],
            ["Pending Reviews", "pending_reviews", "reviews"],
            ["Active Services", "active_services", "services"],
            ["Gallery Images", "total_gallery_images", "gallery"]
        ];

        for (const [title, key, page] of items) {
            const node = element("a", "card nd-stat");
            node.href = "#" + page;
            if (page === "reviews" && window.AdminPermissions.canPerform("reviews.moderate")) {
                node.addEventListener("click", event => {
                    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    window.AdminUI.navigateAction("reviews", "pending");
                });
            }

            const caption = element("div", "nd-stat-caption");
            const icon = element("span", "nd-kpi-icon");
            icon.dataset.page = page;
            icon.setAttribute("aria-hidden", "true");
            caption.append(icon, element("span", "nd-muted", title));
            node.append(caption, element("strong", "nd-value",
                number.format(count(summary[key]))));

            grid.appendChild(node);
        }

        return grid;
    }

    function quickActions() {
        const group = element("div", "nd-quick-actions");
        group.setAttribute("aria-label", "Quick actions");
        for (const [text,page,action,permission] of [
            ["Create Booking","bookings","create","bookings.create"],
            ["View New Enquiries","enquiries","new","enquiries.view"],
            ["Upload Photo","gallery","upload","gallery.upload"],
            ["Moderate Reviews","reviews","pending","reviews.moderate"]
        ]) {
            if (!window.AdminPermissions.canPerform(permission)) continue;
            const button = element("button", "btn " + (action === "create" ? "btn-primary" : "btn-secondary"), text);
            button.type = "button";
            window.AdminUI.styleControl(button);
            button.dataset.quickAction = action;
            button.addEventListener("click", () => window.AdminUI.navigateAction(page,action));
            group.append(button);
        }
        return group;
    }

    function trend(rows, period) {
        if (!Array.isArray(rows)) {
            throw new Error("Invalid report data");
        }

        const node = card("Monthly Business Trends");
        node.classList.add("nd-trend-card");
        node.appendChild(element(
            "p", "nd-muted", period.description || "Last six calendar months"
        ));

        const legend = element("div", "nd-legend");

        legend.append(
            element("span", "nd-blue-label", "Enquiries"),
            element("span", "nd-orange-label", "Bookings")
        );

        node.appendChild(legend);

        const data = period.months.map(month =>
            rows.find(row => row.month === month) ||
            { month, enquiries: 0, bookings: 0 }
        );

        const max = Math.max(1, ...data.flatMap(row => [
            count(row.enquiries), count(row.bookings)
        ]));

        const plot = element("div", "nd-column-chart");
        plot.setAttribute("role", "group");
        plot.setAttribute("aria-label", "Monthly enquiries and bookings");
        const axis = element("div", "nd-column-axis");
        axis.setAttribute("aria-hidden", "true");
        axis.append(element("span", "", number.format(max)),
            element("span", "", "0"));
        const columns = element("div", "nd-columns");
        columns.style.gridTemplateColumns = "repeat(" + Math.max(1, data.length) + ",minmax(0,1fr))";
        for (const row of data) {
            const month = new Date(row.month + "-01T00:00:00Z")
                .toLocaleDateString("en-IN", {
                    month: "short", year: "2-digit", timeZone: "UTC"
                });
            const group = element("div", "nd-column-group");
            const bars = element("div", "nd-column-bars");
            for (const [key, name, style] of [
                ["enquiries", "Enquiries", ""],
                ["bookings", "Bookings", " nd-column-alt"]
            ]) {
                const value = count(row[key]);
                const slot = element("div", "nd-column-slot");
                const fill = element("div", "nd-column-fill" + style);
                fill.style.height = (value / max * 100) + "%";
                if (value > 0) fill.appendChild(element("span", "nd-column-number", value >= 1000 ? compactNumber.format(value) : number.format(value)));
                slot.title = month + ": " + name + " " + number.format(value);
                slot.appendChild(fill);
                slot.setAttribute("role", "img");
                slot.setAttribute("aria-label", month + ": " + name + " " + number.format(value));
                bars.appendChild(slot);
            }
            group.append(bars, element("span", "nd-column-month", month));
            columns.appendChild(group);
        }
        plot.append(axis, columns);
        node.appendChild(plot);

        return node;
    }

    function statusChart(title, data, keys) {
        const node = card(title);
        node.classList.add("nd-status-card");

        const list = element("div", "nd-status-list");
        keys.forEach(key => {
            const row = element("div", "nd-status-count");
            const status = element("span", "status-badge status-" + key, label(key));
            row.append(status, element("strong", "", number.format(count(data[key]))));
            row.dataset.status = key;
            list.appendChild(row);
        });
        node.appendChild(list);

        return node;
    }

    function serviceChart(rows) {
        if (!Array.isArray(rows)) {
            throw new Error("Invalid service report");
        }

        const node = card("Service-wise Activity");
        node.classList.add("nd-service-chart");

        node.appendChild(element(
            "p", "nd-muted",
            "Last six months: Enquiries / Bookings"
        ));

        const legend = element("div", "nd-legend");
        legend.append(element("span", "nd-blue-label", "Enquiries"),
            element("span", "nd-orange-label", "Bookings"));
        node.appendChild(legend);
        const max = Math.max(1, ...rows.flatMap(row => [
            count(row.enquiries), count(row.bookings)
        ]));

        if (!rows.length) {
            node.appendChild(element(
                "p", "nd-muted", "No services available."
            ));
        }

        for (const row of rows) {
            const group = element("div", "nd-chart-group nd-service-row");
            const bars = element("div", "nd-service-bars");
            bars.append(bar(row.enquiries, max), bar(row.bookings, max, true));
            group.append(element("span", "nd-month", row.service_name || "-"), bars);

            node.appendChild(group);
        }

        return node;
    }

    function recentTable(title, rows, page, review = false) {
        if (!Array.isArray(rows)) {
            throw new Error("Invalid activity response");
        }

        const node = card(title);
        node.classList.add("nd-recent");

        if (!rows.length) {
            node.appendChild(element(
                "p", "nd-empty", review ? "No reviews yet." : "No recent records."
            ));
        } else {
            const wrap = element("div", "table-container");
            const table = element("table", "data-table");
            table.setAttribute("aria-label", title);

            const head = element("thead");
            const header = element("tr");

            for (const text of [
                review ? "Reviewer" : "Customer",
                "Service",
                "Status",
                page === "enquiries" ? "Received" : "Created"
            ]) {
                const th = element("th", "", text);
                th.scope = "col";
                header.appendChild(th);
            }

            head.appendChild(header);
            const body = element("tbody");

            for (const item of rows.slice(0, 5)) {
                const row = element("tr");
                const status = element("td");
                const badge = element(
                    "span", "status-badge", label(item.status)
                );

                if (/^[a-z_]+$/.test(item.status || "")) {
                    badge.classList.add("status-" + item.status);
                }

                status.appendChild(badge);

                row.append(
                    element("td", "",
                        (review ? item.reviewer_name : item.full_name) || "-"
                    ),
                    element("td", "", item.service_name || "-"),
                    status,
                    element("td", "", dateLabel(item.created_at))
                );

                body.appendChild(row);
            }

            table.append(head, body);
            window.AdminUI.decorateTable(table);
            wrap.appendChild(table);
            node.appendChild(wrap);
        }

        const link = element("a", "nd-view-all", "View all");
        link.setAttribute("aria-label", "View all " + page);
        link.href = "#" + page;
        const cardHeader = element("div", "nd-recent-header");
        const heading = node.querySelector("h3");
        cardHeader.append(heading, link);
        node.prepend(cardHeader);
        return node;
    }

    function render(container) {
        const profile = window.AdminSession.getProfile();
        if (!profile) return;

        const root = element("div", "ne-dashboard");
        const header = element("div", "nd-heading");
        const title = element("div");

        title.append(element("h2", "", "Business Overview"));

        const refresh = element("button", "btn btn-secondary", "Refresh");
        window.AdminUI.styleControl(refresh);
        refresh.type = "button";

        const controls = element("div", "nd-refresh-controls");
        const message = element("div", "nd-message");
        message.setAttribute("role", "status");
        controls.append(refresh, message);
        header.append(title, controls);

        const content = element("div", "nd-content");

        root.append(header, content);
        container.replaceChildren(root);

        function attached() {
            return root.isConnected && container.contains(root);
        }

        function current() {
            return attached() &&
                window.AdminSession.getProfile() === profile;
        }

        let loading = false;

        async function load() {
            if (loading || !current()) return;

            loading = true;
            refresh.disabled = true;
            content.replaceChildren();
            content.setAttribute("aria-busy", "true");

            message.textContent = "Loading business data...";
            message.className = "nd-message";

            try {
                const period = getPeriod();

                const [summary, recent, reports] = await Promise.all([
                    request("/dashboard/summary"),
                    request("/dashboard/recent"),
                    request(
                        "/dashboard/reports?from=" +
                        period.from + "&to=" + period.to
                    )
                ]);

                if (!current()) {
                    if (attached()) window.location.reload();
                    return;
                }

                const charts = element("div", "nd-charts nd-business-charts");
                charts.append(trend(reports.monthly, period), serviceChart(reports.service_wise));
                const statusGrid = element("div", "nd-charts nd-status-grid");
                statusGrid.append(
                    statusChart(
                        "Enquiry Status",
                        summary.enquiry_status,
                        ["new", "contacted", "confirmed",
                         "completed", "cancelled"]
                    ),
                    statusChart(
                        "Booking Status",
                        summary.booking_status,
                        ["pending", "confirmed", "in_progress",
                         "completed", "cancelled"]
                    )
                );

                window.AdminUI.setPendingCounts(summary);
                const recentGrid = element("div", "nd-recent-grid");
                recentGrid.append(recentTable("Recent Enquiries", recent.enquiries, "enquiries"),
                    recentTable("Recent Bookings", recent.bookings, "bookings"));
                content.replaceChildren(statistics(summary), quickActions(), recentGrid, charts, statusGrid,
                    recentTable("Recent Reviews", recent.reviews, "reviews", true));

                message.textContent = "Last updated: " +
                    new Date().toLocaleTimeString("en-IN", {
                        timeZone: "Asia/Kolkata"
                    });

            } catch {
                if (!attached()) return;

                if (!current()) {
                    window.location.reload();
                    return;
                }

                content.replaceChildren();
                message.className = "nd-message nd-error";
                message.textContent =
                    "Unable to load dashboard data. Please try Refresh.";

            } finally {
                loading = false;
                refresh.disabled = false;
                content.setAttribute("aria-busy", "false");
            }
        }

        refresh.addEventListener("click", load);
        load();
    }

    window.AdminDashboardPage = Object.freeze({ render, trend });
})();
