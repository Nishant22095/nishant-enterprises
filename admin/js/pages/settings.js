(function settingsModule() {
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

    const fields = [
        ["business_name", "Business Name", "text", 150],
        ["tagline", "Tagline", "text", 255],
        ["address", "Business Address", "textarea", 1000],
        ["opening_hours", "Opening Hours", "textarea", 500],
        ["phone", "Primary Mobile Number", "tel", 13],
        ["alternate_phone", "Alternate Mobile Number", "tel", 13],
        ["whatsapp_number", "WhatsApp Number", "tel", 13],
        ["email", "Business Email", "email", 255],
        ["website_url", "Website URL", "url", 2048],
        ["google_maps_url", "Google Maps URL", "url", 2048]
    ];

    const platforms = {
        facebook: ["facebook.com"],
        instagram: ["instagram.com"],
        youtube: ["youtube.com", "youtu.be"],
        linkedin: ["linkedin.com"],
        twitter: ["twitter.com", "x.com"]
    };

    const platformLabels = {
        facebook: "Facebook",
        instagram: "Instagram",
        youtube: "YouTube",
        linkedin: "LinkedIn",
        twitter: "X / Twitter"
    };

    function validUrl(value, domains = null) {
        if (!value) return true;

        try {
            const url = new URL(value);

            if (url.protocol !== "https:" ||
                url.username || url.password ||
                value.length > 2048) {
                return false;
            }

            return !domains || domains.some(domain =>
                url.hostname === domain ||
                url.hostname.endsWith("." + domain)
            );
        } catch {
            return false;
        }
    }

    async function request(options) {
        const result = await window.AdminSession.getProtected(
            "/business-settings", options
        );

        if (result?.success !== true ||
            !result.data ||
            typeof result.data.business_name !== "string" ||
            !result.data.business_name.trim() ||
            !result.data.social_links ||
            typeof result.data.social_links !== "object" ||
            Array.isArray(result.data.social_links)) {
            throw new Error("INVALID_SETTINGS");
        }

        return result.data;
    }

    function render(container) {
        const profile = window.AdminSession.getProfile();

        if (!profile ||
            !window.AdminPermissions.canPerform("settings.view")) {
            return;
        }

        const root = el("div", "ne-enquiries ne-module-settings");

        const heading = el("div", "page-heading");

        heading.append(
            el("h2", "", "Business Settings"),
            el("p", "", "Manage business information and contact details.")
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const form = el("form", "ne-enquiries");
        const controls = new Map();
        const socialControls = new Map();

        function section(title) {
            const node = el("section", "card ne-listing");

            node.appendChild(
                el("h3", "ne-list-header", title)
            );

            const grid = el("div", "nsettings-grid");
            node.appendChild(grid);

            return { node, grid };
        }

        function createInput(key, label, type, maxLength) {
            const wrap = el("label", "ne-field");

            const input = el(type === "textarea" ? "textarea" : "input");

            if (type === "textarea") {
                input.rows = key==="opening_hours" ? 2 : 3;
            } else {
                input.type = type;
            }

            input.maxLength = maxLength;

            if (key === "business_name") {
                input.required = true;
            }

            if (type === "tel") {
                input.pattern = "(\\+91)?[6-9][0-9]{9}";
                input.placeholder = "10 digits or +91 followed by 10 digits";
                input.title = "Enter an Indian mobile number with or without +91";
            }

            if (type === "url") {
                input.placeholder = "https://...";
            }

            controls.set(key, input);

            wrap.append(el("span", "", label), input);

            return wrap;
        }

        const business = section("Business Information");
        const contact = section("Contact Information");
        const website = section("Website & Location");
        const social = section("Social Media Links");
        business.node.classList.add("ne-settings-business");
        contact.node.classList.add("ne-settings-contact");
        website.node.classList.add("ne-settings-website");

        for (const definition of fields) {
            const [key] = definition;
            const control = createInput(...definition);

            if ([
                "business_name", "tagline",
                "address", "opening_hours"
            ].includes(key)) {
                business.grid.appendChild(control);

            } else if ([
                "phone", "alternate_phone",
                "whatsapp_number", "email"
            ].includes(key)) {
                contact.grid.appendChild(control);

            } else {
                website.grid.appendChild(control);
            }
        }

        for (const [platform, label] of Object.entries(platformLabels)) {
            const input = el("input");
            input.type = "url";
            input.maxLength = 2048;
            input.placeholder = "https://...";

            const wrap = el("label", "ne-field");
            wrap.append(el("span", "", label), input);

            socialControls.set(platform, input);
            social.grid.appendChild(wrap);
        }

        const socialExtra = el("details", "card ne-listing ne-advanced-options");
        socialExtra.append(el("summary", "", "Social Media Links"), social.grid);
        socialExtra.addEventListener("invalid", () => { socialExtra.open = true; }, true);
        const actions = el("div", "card ne-listing ne-actions ne-settings-actions");

        const save = btn("Save Changes", true);
        save.type = "submit";

        const reset = btn("Discard Changes");
        const refresh = btn("Refresh");

        const progress=el("span","ns-change-state");
        progress.setAttribute("role","status");
        actions.append(progress,save,reset,refresh);
        const usePhone=btn("Use primary number");
        usePhone.classList.add("ns-copy-phone");
        usePhone.type="button";
        contact.grid.append(usePhone);
        usePhone.addEventListener("click",()=>{
            if(!current() || busy || !window.AdminPermissions.canPerform("settings.update"))return;
            const phone=controls.get("phone"), wa=controls.get("whatsapp_number");
            if(!phone.value.trim() || !phone.reportValidity())return;
            if(wa.value.trim() && wa.value!==phone.value && !window.confirm("Replace the WhatsApp number with the primary mobile number?"))return;
            wa.value=phone.value.trim();
            wa.dispatchEvent(new Event("input",{bubbles:true}));
            wa.focus();
        });
        usePhone.textContent="Use primary number for WhatsApp";
        const help=el("p","ns-info","Use 10 digits with or without +91.");
        contact.grid.append(help);
        const linksLabel=socialExtra.querySelector("summary");

        form.classList.add("ne-settings-form");
        form.append(business.node, contact.node, website.node, socialExtra, actions);

        form.hidden = true;

        root.append(heading, message, form);
        window.AdminUI.prepareHeader(heading);
        container.replaceChildren(root);

        let original = null;
        let busy = false;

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
            if (!form.hidden) actions.appendChild(message);
            else heading.after(message);
            message.classList.add("ne-action-feedback");
            message.textContent = text;
            message.className = error
                ? "ne-message ne-action-feedback ne-error"
                : "ne-message ne-action-feedback";
        }

        function values() {
            const body = {};

            for (const [key, control] of controls) {
                body[key] = control.value.trim() || null;
            }

            const links = {};

            for (const [key, control] of socialControls) {
                const value = control.value.trim();
                if (value) links[key] = value;
            }

            body.social_links = links;

            return body;
        }

        function sameLinks(a, b) {
            return JSON.stringify(
                Object.entries(a).sort()
            ) === JSON.stringify(
                Object.entries(b).sort()
            );
        }

        function changes() {
            if (!original) return {};

            const changed = {};
            const body = values();

            for (const [key, value] of Object.entries(body)) {
                if (key === "social_links") {
                    if (!sameLinks(value, original.social_links)) {
                        changed.social_links = value;
                    }
                } else if (value !== original[key]) {
                    changed[key] = value;
                }
            }

            return changed;
        }

        function updateControls() {
            const editable =
                window.AdminPermissions.canPerform("settings.update");

            for (const control of [
                ...controls.values(),
                ...socialControls.values()
            ]) {
                control.disabled = busy || !editable;
            }

            const keys=Object.keys(changes());
            const dirty=keys.length>0;
            progress.textContent=busy?"Please wait…":!editable?"View only":dirty?"Unsaved changes":"No unsaved changes";
            progress.classList.toggle("ns-dirty",dirty);
            usePhone.hidden=!editable;
            usePhone.disabled=busy || !controls.get("phone").value.trim() || controls.get("phone").value.trim()===controls.get("whatsapp_number").value.trim();
            linksLabel.textContent="Social Media Links (" + [...socialControls.values()].filter(c=>c.value.trim()).length + " of " + socialControls.size + ")";
            for(const [k,input] of controls)input.classList.toggle("ns-changed",keys.includes(k));
            for(const [k,input] of socialControls)input.classList.toggle("ns-changed",!!original && input.value.trim()!==(original.social_links[k]||""));

            save.disabled = busy || !editable || !dirty;
            reset.disabled = busy || !dirty;
            refresh.disabled = busy;

            form.setAttribute("aria-busy", String(busy));
        }

        function fill() {
            for (const [key, control] of controls) {
                control.value = original[key] || "";
            }

            for (const [key, control] of socialControls) {
                control.value = original.social_links[key] || "";
            }

            updateControls();
        }

        function normalise(data) {
            const result = {};

            for (const [key] of fields) {
                result[key] = data[key] == null
                    ? null : String(data[key]);
            }

            result.social_links = {};

            for (const [key, value] of Object.entries(data.social_links)) {
                if (!Object.hasOwn(platforms, key)) {
                    throw new Error("UNSUPPORTED_SOCIAL_FIELD");
                }

                if (typeof value !== "string") {
                    throw new Error("INVALID_SOCIAL_LINK");
                }

                if (value.trim()) {
                    result.social_links[key] = value.trim();
                }
            }

            return result;
        }

        async function run(task) {
            if (busy || !current()) return;

            busy = true;
            updateControls();

            try {
                await task();
            } catch (error) {
                if (!attached()) return;

                if (!current()) {
                    window.location.reload();
                    return;
                }

                const messages = {
                    400: "Invalid business information. Check your input.",
                    403: "Only the business owner can update settings.",
                    404: "Business settings not found.",
                    429: "Too many requests. Please try again later."
                };

                note(
                    error.message === "UNSUPPORTED_SOCIAL_FIELD"
                        ? "Unsupported stored social link. Settings were not changed."
                        : messages[error.status] ||
                          "Unable to complete request. Please try again.",
                    true
                );

            } finally {
                if (attached()) {
                    busy = false;
                    updateControls();
                }
            }
        }

        async function load() {
            note("Loading business settings...");

            const data = await request();
            ensureCurrent();

            original = normalise(data);

            fill();
            form.hidden = false;
            note("");
        }

        function validate(body) {
            if (!body.business_name ||
                body.business_name.length > 150) {
                return "Business name is required.";
            }

            for (const key of [
                "phone", "alternate_phone", "whatsapp_number"
            ]) {
                if (body[key] &&
                    !/^(?:\+91)?[6-9]\d{9}$/.test(body[key])) {
                    return "Enter a valid Indian mobile number.";
                }
            }

            if (body.email &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
                return "Enter a valid email address.";
            }

            if (!validUrl(body.website_url)) {
                return "Enter a valid HTTPS website URL.";
            }

            if (!validUrl(body.google_maps_url, [
                "google.com",
                "google.co.in",
                "maps.app.goo.gl",
                "goo.gl"
            ])) {
                return "Enter a valid Google Maps URL.";
            }

            for (const [platform, value] of Object.entries(
                body.social_links
            )) {
                if (!validUrl(value, platforms[platform])) {
                    return "Invalid " + platformLabels[platform] + " URL.";
                }
            }

            return null;
        }

        form.addEventListener("input", () => { if(message.textContent)note(""); updateControls(); });

        form.addEventListener("submit", event => {
            event.preventDefault();

            if (busy || !current() ||
                !window.AdminPermissions.canPerform("settings.update")) {
                return;
            }

            const error = validate(values());

            if (error) {
                note(error, true);
                return;
            }

            const body = changes();

            if (!Object.keys(body).length) return;

            if (!window.confirm(
                "Save these business information changes?"
            )) return;

            run(async () => {
                const data = await request({
                    method: "PATCH",
                    body
                });

                ensureCurrent();

                original = normalise(data);

                fill();
                note("Business settings saved successfully.");
            });
        });

        reset.addEventListener("click", () => {
            if (!current() || busy || !original) return;

            if(!window.confirm("Discard all unsaved changes?")) return;
            fill();
            note("Unsaved changes discarded.");
        });

        refresh.addEventListener("click", () => {
            if (busy || !current()) return;

            if (Object.keys(changes()).length &&
                !window.confirm("Discard unsaved changes and reload?")) {
                return;
            }

            run(load);
        });

        run(load);
    }

    window.AdminSettingsPage = Object.freeze({ render });
})();
/* NE Admin 7-9 v1 */
