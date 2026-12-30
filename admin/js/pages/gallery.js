(function galleryModule() {
    "use strict";

    function el(tag, cls, value) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (value !== undefined) node.textContent = String(value);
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

    function select(items) {
        const node = el("select");

        for (const [value, title] of items) {
            node.appendChild(option(value, title));
        }

        return node;
    }

    function validId(id) {
        return /^[1-9]\d{0,18}$/.test(String(id)) &&
            BigInt(String(id)) <= 9223372036854775807n;
    }

    function permitted(action) {
        return window.AdminPermissions.canPerform(action);
    }

    function imageSource(value) {
        if (typeof value !== "string" || !value) return null;

        try {
            const url = new URL(
                value,
                window.location.origin + "/"
            );

            if (
                url.username || url.password ||
                !["https:", "http:"].includes(url.protocol)
            ) return null;

            if (
                (
                    url.origin === window.location.origin ||
                    (
                        url.protocol === "https:" &&
                        ["nishantenterprise.in",
                         "www.nishantenterprise.in"]
                            .includes(url.hostname)
                    )
                ) &&
                url.pathname.startsWith("/images/")
            ) {
                return new URL(
                    url.pathname, window.location.origin
                ).href;
            }

            if (url.protocol === "https:" &&
                url.hostname === "res.cloudinary.com") {
                return url.href;
            }

        } catch {}

        return null;
    }

    function preview(item) {
        const wrap = el("div", "ng-image");
        const src = imageSource(item.image_url);

        if (!src) {
            wrap.appendChild(
                el("span", "ne-muted", "Preview unavailable")
            );
            return wrap;
        }

        const image = el("img");
        image.alt = item.alt_text || "Gallery image";
        image.loading = "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";

        image.addEventListener("error", () => {
            wrap.replaceChildren(
                el("span", "ne-muted", "Preview unavailable")
            );
        }, { once: true });

        image.src = src;
        wrap.appendChild(image);

        return wrap;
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

        if (!profile || !permitted("gallery.view")) return;

        const root = el("div", "ne-enquiries ne-module-gallery"); /* NE Gallery Step 6 */

        const heading = el("div", "page-heading");

        heading.append(
            el("h2", "", "Gallery Management"),
            el("p", "", "Manage business photographs and gallery visibility.")
        );

        const upload = btn("Upload Photo", true);

        if (permitted("gallery.upload")) {
            heading.appendChild(upload);
        }

        const filters = el("form", "card ne-filters");

        const service = select([["", "All Services"]]);

        const visibility = select([
            ["", "All images"],
            ["true", "Visible"],
            ["false", "Hidden"]
        ]);

        const featured = select([
            ["", "All images"],
            ["true", "Featured"],
            ["false", "Not featured"]
        ]);

        const limit = select([
            ["12", "12"],
            ["24", "24"],
            ["48", "48"]
        ]);

        limit.value = "24";

        const apply = btn("Apply Filters", true);
        apply.type = "submit";

        const reset = btn("Reset");
        const refresh = btn("Refresh"); refresh.classList.add("gp-orange"); upload.classList.add("gp-orange");

        const actions = el("div", "ne-actions");
        actions.append(apply, reset, refresh);

        filters.append(
            field("Service", service),
            field("Visibility", visibility),
            field("Featured", featured),
            field("Images per page", limit),
            actions
        );

        const message = el("div", "ne-message");
        message.setAttribute("role", "status");

        const listing = el("section", "card ne-listing");
        const detail = el("dialog", "card ne-detail");

        detail.hidden = true;

        // Placement controls are independent of the paginated image list.
        const placement = el("section", "card ne-listing ne-placement");
        const placementBody = el("div", "gp-body");
        const placementNote = el("p", "ne-message");
        placementNote.setAttribute("role","status");
        const placementLoad = btn("Refresh");
        placementLoad.classList.add("gp-orange");
        const bar = el("div","gp-bar");
        bar.append(el("h3","","Website photos"),placementLoad);
        const choicesBar = el("div","gp-services");
        choicesBar.setAttribute("role","group");
        choicesBar.setAttribute("aria-label","Choose a service");
        function picker(group,id){
            const toggle=el("button","ng-pick");
            toggle.type="button";
            group.id=id;
            group.classList.add("ng-options");
            toggle.setAttribute("aria-controls",id);
            const caption=el("span","ng-current");
            toggle.append(el("span","ng-caption","Service"),caption);
            function expand(open){
                toggle.setAttribute("aria-expanded",String(open));
                group.classList.toggle("ng-expanded",open);
            }
            function sync(){
                const picked=group.querySelector('[aria-pressed="true"]');
                caption.textContent=picked?.textContent||"Choose a service";
                lock(toggle,!group.childElementCount);
                expand(false);
            }
            function close(){
                expand(false);
                if(toggle.getClientRects().length)toggle.focus({preventScroll:true});
            }
            toggle.setAttribute("aria-expanded","false");
            toggle.addEventListener("click",()=>expand(toggle.getAttribute("aria-expanded")!=="true"));
            group.addEventListener("click",e=>{
                if(toggle.getAttribute("aria-expanded")==="true"&&e.target.closest("button"))close();
            },true);
            for(const area of [toggle,group]){
                area.addEventListener("keydown",e=>{
                    if(e.key==="Escape"&&toggle.getAttribute("aria-expanded")==="true"){
                        e.preventDefault();close();
                    }
                    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
                        if(!toggle.getClientRects().length)return;
                        const options=[...group.querySelectorAll("button:not(:disabled)")];
                        if(!options.length)return;
                        e.preventDefault();expand(true);
                        const i=options.indexOf(e.target);
                        const j=i<0?options.findIndex(b=>b.getAttribute("aria-pressed")==="true"):(i+(e.key==="ArrowDown"?1:-1)+options.length)%options.length;
                        options[Math.max(0,j)].focus();
                    }
                });
                area.addEventListener("focusout",e=>{
                    if(e.relatedTarget&&!toggle.contains(e.relatedTarget)&&!group.contains(e.relatedTarget))expand(false);
                });
            }
            root.addEventListener("pointerdown",e=>{
                if(!toggle.contains(e.target)&&!group.contains(e.target))expand(false);
            });
            return {toggle,sync};
        }
        const websitePicker=picker(choicesBar,"ng-placement-services");
        placement.append(bar,websitePicker.toggle,choicesBar,placementNote,placementBody);
        let selectedService = "";
        let pending = () => false;
        function placementStatus(value,error=false){
            placementNote.textContent=value;
            placementNote.className=error?"ne-message ne-error":"ne-message";
            placementNote.hidden=!value;
        }
        function canLeave(){
            return !pending() || window.confirm("Discard unsaved photo selections?");
        }
        async function loadPlacements(id){
            await loadServices();
            ensureCurrent();
            const entry=services.find(s=>String(s.id)===id) || services[0];
            if(!entry){placementStatus("No services available.");return;}
            const serviceId=String(entry.id);
            selectedService=serviceId;
            pending=()=>false;
            choicesBar.replaceChildren();
            for(const s of services){
                const b=btn(s.name);
                const key=String(s.id);
                b.setAttribute("aria-pressed",String(key===serviceId));
                b.addEventListener("click",()=>{
                    if(key!==selectedService && canLeave()) run(()=>loadPlacements(key));
                });
                choicesBar.append(b);
            }
            websitePicker.sync();
            placementBody.replaceChildren();
            placementStatus("Loading photos...");
            let result;
            try {
                result=await request("/gallery/placements/"+serviceId);
                ensureCurrent();
                if(!Array.isArray(result.data)) throw Error("INVALID_PLACEMENTS");
            } catch(e){
                if(current()) placementStatus("Unable to load photos. Select Refresh to retry.",true);
                throw e;
            }
            const images=result.data.filter(x=>validId(x.id));
            placementStatus("");
            if(!images.length){
                placementBody.append(el("p","ne-empty","No photos available for this service. Upload a visible photo first."));
                return;
            }
            const byId=new Map(images.map(x=>[String(x.id),x]));
            const choices=[["","Choose a photo"],...images.map(x=>[String(x.id),(x.title||x.alt_text||"Photo")+" (#"+x.id+")"])];
            const dirty=[];
            pending=()=>dirty.some(check=>check());
            function group(cover, editable, slots){
                const section=el("section","gp-group");
                const top=el("div","gp-bar");
                const hint=el("span","gp-hint");
                hint.setAttribute("role","status");
                top.append(el("h4","",cover?"Cover photos":"Recent work"),hint);
                const grid=el("div",cover?"gp-grid gp-covers":"gp-grid");
                const footer=el("div","gp-foot");
                const save=btn(cover?"Save Covers":"Save Recent Work",true);
                save.classList.add("gp-navy");
                const response=el("span","gp-response");
                response.setAttribute("role","status");
                footer.append(response);
                if(editable) footer.append(save);
                const inputs=slots.map(([label,chosen])=>{
                    const card=el("article","gp-card");
                    const input=select(choices);
                    input.value=chosen?String(chosen.id):"";
                    input.required=cover;
                    lock(input,!editable);
                    const photo=el("div","gp-photo");
                    function redraw(){
                        const item=byId.get(input.value);
                        photo.replaceChildren(item?preview(item):el("span","ne-muted","No photo selected"));
                    }
                    input.addEventListener("change",()=>{redraw();sync();response.textContent="";});
                    redraw();
                    const control=field(label,input);
                    card.append(photo,control);
                    grid.append(card);
                    return input;
                });
                const values=()=>inputs.map(x=>x.value);
                let saved=values().join(",");
                const changed=()=>saved!==values().join(",");
                dirty.push(changed);
                function sync(){
                    hint.textContent=!editable?"View only":changed()?"Unsaved changes":"";
                    lock(save,!editable||!changed());
                }
                sync();
                save.addEventListener("click",()=>run(async()=>{
                    if(!editable||!changed())return;
                    const ids=values().filter(Boolean);
                    response.classList.add("gp-error");
                    if(cover && ids.length!==2){response.textContent="Choose both covers.";return;}
                    if(!cover && new Set(ids).size!==ids.length){response.textContent="Choose a different photo for each position.";return;}
                    if(!cover && !ids.length && !window.confirm("Clear all Recent Work photos for this service?"))return;
                    try{
                        await request("/gallery/placements/"+serviceId+(cover?"/covers":"/recent-work"),{
                            method:"PATCH",body:cover?{main_cover_id:ids[0],work_cover_id:ids[1]}:{image_ids:ids}
                        });
                        ensureCurrent();
                    }catch(e){
                        response.textContent="Save not confirmed. Check your selections and retry.";
                        throw e;
                    }
                    if(!cover) inputs.forEach((input,i)=>{
                        input.value=ids[i]||"";
                        input.dispatchEvent(new Event("change"));
                    });
                    saved=values().join(",");
                    sync();
                    response.classList.remove("gp-error");
                    response.textContent=cover?"Covers saved.":"Recent work saved.";
                    try{await loadList("",true);}
                    catch(e){if(current())response.textContent+=" Refresh All Photos to update the list.";}
                }));
                section.append(top,grid,footer);
                placementBody.append(section);
            }
            group(true,permitted("gallery.mainCover")&&permitted("gallery.workCover"),[
                ["Main Cover",images.find(x=>x.is_main_cover)],
                ["Our Work Cover",images.find(x=>x.is_work_cover)]
            ]);
            group(false,permitted("gallery.recentWork")&&permitted("gallery.reorder"),
                [1,2,3,4].map(i=>["Recent Work "+i,images.find(x=>Number(x.recent_work_order)===i)]));
        }
        placementLoad.addEventListener("click",()=>{if(canLeave())run(()=>loadPlacements(selectedService));});

        const tabs = el("div", "ne-gallery-tabs");
        const filterPicker=picker(tabs,"ng-filter-services");
        tabs.setAttribute("role", "group");
        tabs.setAttribute("aria-label", "Gallery service category");
        const counts = el("div", "ne-gallery-counts");
        counts.setAttribute("aria-live", "polite");
        const views = el("div", "ne-panel-tabs");
        const photos = btn("All Photos");
        const selections = btn("Website Photo Selections");
        function showMode(showSelections) {
            placement.hidden = !showSelections;
            upload.hidden = showSelections;
            filterPicker.toggle.hidden = tabs.hidden = filters.hidden = listing.hidden = showSelections;
            photos.setAttribute("aria-pressed", String(!showSelections));
            selections.setAttribute("aria-pressed", String(showSelections));
        }
        photos.addEventListener("click", () => { if (!placement.hidden && canLeave()) showMode(false); });
        selections.addEventListener("click", () => {
            if(!placement.hidden || busy)return;
            showMode(true);
            run(()=>loadPlacements(applied.get("service_id")||selectedService));
        });
        views.append(photos, selections);
        root.append(heading, counts, views, placement, filterPicker.toggle, tabs, filters, message, detail, listing);
        showMode(false);
        window.AdminUI.prepareHeader(heading);
        service.closest(".ne-field").hidden = true;
        window.AdminUI.prepareFilters(filters, 3);
        window.AdminUI.preparePanel(detail);
        container.replaceChildren(root);

        let busy = false;
        let page = 1;
        let services = null;
        let applied = new URLSearchParams({ limit: "24" });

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

        function lock(node, locked) {
            node.dataset.locked = String(locked);
            node.disabled = locked || busy;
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
                    400: "Invalid image or image details.",
                    403: "Permission denied.",
                    404: "Image or service not found.",
                    409: "Photo selection conflict. Replace or unselect the photo before hiding, moving or deleting it. Refresh and retry.",
                    413: "Image exceeds the allowed size.",
                    429: "Too many requests. Please try again later.",
                    502: "Storage operation failed. Refresh to check image status."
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
            if (services !== null) return;

            const result = await request("/services/admin");

            ensureCurrent();

            if (!Array.isArray(result.data)) {
                throw new Error("INVALID_SERVICES");
            }

            services = result.data.filter(item => validId(item.id));

            for (const item of services) {
                service.appendChild(
                    option(String(item.id), item.name)
                );

            }
        }

        function renderTabs() {
            tabs.replaceChildren();
            for (const [id, title] of [["", "All Services"], ...services.map(item => [String(item.id), item.name])]) {
                const tab = btn(title);
                tab.classList.add("ne-category-tab");
                tab.setAttribute("aria-pressed", String((applied.get("service_id") || "") === id));
                lock(tab, false);
                tab.addEventListener("click", () => {
                    if (busy || !current()) return;
                    service.value = id;
                    filters.requestSubmit();
                });
                tabs.append(tab);
            }
            filterPicker.sync();
        }

        async function loadCounts() {
            try {
                const [visible, hidden] = await Promise.all([
                    request("/gallery/admin?limit=1&is_active=true"),
                    request("/gallery/admin?limit=1&is_active=false")
                ]);
                ensureCurrent();
                const v = visible.pagination?.total_records;
                const h = hidden.pagination?.total_records;
                if (![v,h].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error("INVALID_COUNT");
                counts.replaceChildren();
                for (const [title, value] of [["Total Images", v+h], ["Visible",v],["Hidden",h]]) {
                    const block = el("div", "card ne-count-box");
                    block.append(el("span", "ne-muted", title), el("strong", "", value));
                    counts.append(block);
                }
            } catch {
                if (current()) counts.replaceChildren(el("span","ne-muted","Image totals unavailable. Refresh to retry."));
            }
        }

        async function loadList(success = "", keepSelections = false) {
            ensureCurrent();
            closeDetails();
            if(!keepSelections){ placementBody.replaceChildren(); pending=()=>false; placementStatus(""); }
            note("");

            listing.replaceChildren(
                el("p", "ne-empty", "Loading gallery images...")
            );

            const query = new URLSearchParams(applied);
            query.set("page", String(page));

            let result;

            try {
                await loadServices();
                renderTabs();

                result = await request(
                    "/gallery/admin?" + query.toString()
                );

            } catch (error) {
                if (current()) {
                    listing.replaceChildren(
                        el("p", "ne-empty", "Unable to load images.")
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
                throw new Error("INVALID_GALLERY");
            }

            const header = el("div", "ne-list-header");

            header.append(
                el("h3", "", "Gallery Images"),
                el("span", "ne-muted", p.total_records + (p.total_records === 1 ? " image" : " images"))
            );

            listing.replaceChildren(header);

            const grid = el("div", "ng-grid ne-gallery-grid");

            for (const item of result.data) {
                const card = el("article", "card ng-card");
                card.dataset.recordId = String(item.id);

                const body = el("div", "ng-card-body");

                const badges = el("div", "ng-badges");

                badges.appendChild(el(
                    "span",
                    "status-badge " +
                    (item.is_active ? "status-visible" : "status-hidden"),
                    item.is_active ? "Visible" : "Hidden"
                ));

                if (item.is_featured) {
                    badges.appendChild(
                        el("span", "status-badge status-confirmed",
                            "Featured")
                    );
                }

                for (const label of [
                    item.is_main_cover ? "Main Cover" : "",
                    item.is_work_cover ? "Our Work Cover" : "",
                    item.recent_work_order ? "Recent Work " + item.recent_work_order : ""
                ].filter(Boolean)) {
                    badges.appendChild(el("span", "status-badge status-confirmed", label));
                }

                const edit = btn("Edit Photo"); edit.classList.add("gp-blue");

                lock(edit, !validId(item.id));

                edit.addEventListener("click", () => {
                    if (!busy && current()) {
                        openEditor(item);
                    }
                });

                const rowActions = el("div", "ng-actions");
                rowActions.append(edit);
                if (permitted("gallery.visibility")) {
                    const selected = item.is_main_cover || item.is_work_cover || item.recent_work_order != null;
                    const toggle = btn(item.is_active ? "Hide" : "Show");
                    if(!item.is_active)toggle.classList.add("gp-green");
                    lock(toggle, !validId(item.id) || (item.is_active && selected));
                    if (selected) {
                        toggle.title = "Replace or unselect this photo before hiding";
                        badges.append(el("small","gp-protected","Change website selections before hiding."));
                    }
                    toggle.addEventListener("click", async () => {
                        if(busy||!current()||!permitted("gallery.visibility")||(item.is_active&&selected))return;
                        if(!await window.AdminUI.confirmStatus(root,item.title||item.alt_text||"Gallery photo",item.is_active?"Visible":"Hidden",item.is_active?"Hidden":"Visible"))return;
                        run(async () => {
                        if (!permitted("gallery.visibility") || (item.is_active && selected)) return;
                        await request("/gallery/" + item.id, {method:"PATCH",body:{is_active:!item.is_active}});
                        ensureCurrent();
                        await loadList(item.is_active ? "Photo hidden." : "Photo visible.");
                        const updated = [...listing.querySelectorAll("[data-record-id]")].find(node => node.dataset.recordId === String(item.id));
                        if (updated) updated.querySelector(".ng-actions")?.after(message);
                        });
                    });
                    rowActions.append(toggle);
                }
                const labels = el("div", "ne-photo-labels");
                labels.append(el("strong", "", item.title || item.alt_text), el("p", "ne-muted", item.service_name || "-"));
                body.append(labels, badges, rowActions);

                const image = preview(item);
                const imageUrl = imageSource(item.image_url);
                if (imageUrl) {
                    const link = el("a", "ne-photo-link");
                    link.href = imageUrl; link.target = "_blank"; link.rel = "noopener noreferrer";
                    link.setAttribute("aria-label", "View full-size photo: " + (item.title || item.alt_text || "Gallery image"));
                    link.append(image); card.append(link, body);
                } else card.append(image, body);
                grid.appendChild(card);
            }

            if (result.data.length) {
                listing.appendChild(grid);
            } else {
                listing.appendChild(
                    el("p", "ne-empty", "No gallery images found.")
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
            await loadCounts();
            note(success);
        }

        function openEditor(item = null) {
            ensureCurrent();

            const creating = item === null;

            if (creating && !permitted("gallery.upload")) return;
            if (!creating && !validId(item.id)) return;

            closeDetails();

            const head = el("div", "ne-list-header");

            const title = el("h3", "",
                creating ? "Upload Photo" : "Edit Photo");

            title.tabIndex = -1;

            const close = btn("Close"); close.classList.add("gp-red");
            close.addEventListener("click", closeDetails);

            head.append(title, close);

            const form = el("form", "ne-editor");

            const category = select([["", "Select service"]]);
            category.required = true;

            for (const entry of services || []) {
                if (entry.is_active === true ||
                    String(entry.id) === String(item?.service_id)) {
                    category.appendChild(
                        option(String(entry.id), entry.name)
                    );
                }
            }

            category.value = creating
                ? (service.value || "")
                : String(item.service_id);

            function input(value, maxLength) {
                const node = el("input");
                node.value = value || "";
                node.maxLength = maxLength;
                return node;
            }

            const imageTitle = input(item?.title, 150);
            imageTitle.required = creating;
            imageTitle.placeholder = "e.g. Steel gate installation";

            const alt = input(item?.alt_text, 255);
            alt.required = true;
            if (creating) {
                imageTitle.addEventListener("input", () => {
                    if (!alt.dataset.manual) alt.value = imageTitle.value.trim();
                });
                alt.addEventListener("input", () => { alt.dataset.manual = "true"; });
            }

            const description = el("textarea");
            description.rows = 3;
            description.maxLength = 2000;
            description.value = item?.description || "";

            const active = select([
                ["true", "Visible"],
                ["false", "Hidden"]
            ]);

            active.value = String(item?.is_active ?? true);

            const feature = select([
                ["false", "Not featured"],
                ["true", "Featured"]
            ]);

            feature.value = String(item?.is_featured ?? false);

            const order = el("input");
            order.type = "number";
            order.min = "0";
            order.max = "2147483647";
            order.step = "1";
            order.required = !creating;
            order.value = creating ? "" : String(item.sort_order);
            order.placeholder = creating ? "Automatic (last in service)" : "Sort order";

            const file = el("input");
            file.type = "file";
            file.accept = "image/jpeg,image/png,image/webp";

            if (creating) {
                file.required = true;
                const pendingPreview = el("div", "ne-upload-preview ng-image");
                pendingPreview.hidden = true;
                file.addEventListener("change", () => {
                    pendingPreview.replaceChildren();
                    pendingPreview.hidden = true;
                    const selected = file.files[0];
                    file.setCustomValidity("");
                    if(selected && (!["image/jpeg","image/png","image/webp"].includes(selected.type) || !selected.size || selected.size>5*1024*1024)){
                        file.setCustomValidity("Choose a non-empty JPG, PNG or WebP up to 5 MB.");
                        file.reportValidity();
                        return;
                    }
                    if (!selected) return;
                    const reader = new FileReader();
                    reader.addEventListener("load", () => {
                        if (file.files[0] !== selected || !form.isConnected) return;
                        const img = el("img"); img.alt = "Selected image preview";
                        img.src = reader.result;
                        pendingPreview.replaceChildren(img);
                        pendingPreview.hidden = false;
                    });
                    reader.readAsDataURL(selected);
                });
                form.append(field("Choose Photo (JPG, PNG, WebP; up to 5 MB)", file),pendingPreview);
            }

            const save = btn(
                creating ? "Upload Photo" : "Save Changes",
                true
            );

            save.type = "submit";

            const formActions = el("div", "ne-actions");
            formActions.classList.add("ne-form-footer");
            save.classList.add(creating?"gp-orange":"gp-navy");
            formActions.appendChild(save);

            function values() {
                return {
                    service_id: category.value,
                    title: imageTitle.value.trim() || null,
                    alt_text: alt.value.trim(),
                    description: description.value.trim() || null,
                    is_active: active.value === "true",
                    is_featured: feature.value === "true",
                    ...(creating && order.value === "" ? {} : {sort_order: Number(order.value)})
                };
            }

            function allowedField(key) {
                if (creating) return permitted("gallery.upload");

                if (key === "is_active") {
                    return permitted("gallery.visibility");
                }

                if (key === "is_featured") {
                    return permitted("gallery.recentWork");
                }

                if (key === "sort_order") {
                    return permitted("gallery.reorder");
                }

                return permitted("gallery.update");
            }

            function changes() {
                const result = {};

                for (const [key, value] of Object.entries(values())) {
                    if (!allowedField(key)) continue;

                    const before = key === "service_id"
                        ? String(item?.[key] ?? "")
                        : item?.[key];

                    if (creating || value !== before) {
                        result[key] = value;
                    }
                }

                return result;
            }

            function updateControls() {
                const controls = [
                    [category, "service_id"],
                    [imageTitle, "title"],
                    [alt, "alt_text"],
                    [description, "description"],
                    [active, "is_active"],
                    [feature, "is_featured"],
                    [order, "sort_order"]
                ];

                for (const [node, key] of controls) {
                    lock(node, !allowedField(key));
                }

                lock(save, creating
                    ? !permitted("gallery.upload")
                    : !Object.keys(changes()).length
                );
            }

            const advanced = el("details", "ne-advanced-options");
            advanced.append(el("summary", "", "Advanced options"),
                field("Alt Text", alt), field("Description", description),
                field("Featured", feature), field("Sort Order", order));
            advanced.addEventListener("invalid", () => { advanced.open = true; }, true);
            form.append(field("Service", category), field("Photo Name", imageTitle),
                field("Visibility", active), advanced, formActions);

            form.addEventListener("input", updateControls);

            form.addEventListener("submit", event => {
                event.preventDefault();

                if (busy || !current()) return;

                if (!validId(category.value) ||
                    !alt.value.trim() ||
                    (!creating && order.value === "") ||
                    (order.value !== "" && (!Number.isInteger(Number(order.value)) ||
                    Number(order.value) < 0 ||
                    Number(order.value) > 2147483647))) {
                    note("Check image details before saving.", true);
                    return;
                }

                const body = changes();

                if (!Object.keys(body).length) return;

                if (creating) {
                    const selected = file.files[0];

                    if (!selected ||
                        !["image/jpeg", "image/png", "image/webp"]
                            .includes(selected.type) ||
                        selected.size > 5 * 1024 * 1024 ||
                        selected.size === 0) {
                        note("Select a JPG, PNG or WebP image under 5 MB.", true);
                        return;
                    }

                    if (!window.confirm(
                        "Upload this image to gallery storage?"
                    )) return;
                }

                run(async () => {
                    if (creating) {
                        const formData = new FormData();

                        formData.append("image", file.files[0]);

                        for (const [key, value] of Object.entries(body)) {
                            if (value !== null) {
                                formData.append(key, String(value));
                            }
                        }

                        try {
                            await request("/gallery", {
                                method: "POST",
                                body: formData
                            });
                        } catch (error) {
                            if (!error.status || error.status >= 500) {
                                lock(save, true);
                            }
                            throw error;
                        }

                    } else {
                        await request("/gallery/" + item.id, {
                            method: "PATCH",
                            body
                        });
                    }

                    ensureCurrent();
                    closeDetails();

                    if (creating) page = 1;

                    const success = creating
                        ? "Image uploaded successfully."
                        : "Image updated successfully.";

                    try {
                        await loadList(success);
                        if (creating) heading.querySelector(".ne-heading-side")?.append(message);
                    } catch {
                        ensureCurrent();
                        note(success + " Please refresh.", true);
                    }
                });
            });

            if (!creating && permitted("gallery.delete")) {
                const remove = btn("Delete Image");
                remove.classList.add("ne-delete");

                formActions.appendChild(remove);

                remove.addEventListener("click", () => {
                    if (busy || !current() ||
                        !permitted("gallery.delete")) return;

                    if (!window.confirm(
                        "Permanently remove this gallery image? " +
                        "Cloudinary images will also be deleted from storage."
                    )) return;

                    run(async () => {
                        await request("/gallery/" + item.id, {
                            method: "DELETE",
                            body: {}
                        });

                        ensureCurrent();
                        closeDetails();
                        page = 1;

                        try {
                            await loadList("Image deleted successfully.");
                        } catch {
                            ensureCurrent();
                            note("Image deleted. Please refresh.", true);
                        }
                    });
                });
            }

            detail.replaceChildren(head);

            if (!creating) {
                const photo = preview(item);
                photo.classList.add("ne-editor-photo");
                detail.appendChild(photo);
                const originalUrl = imageSource(item.image_url);
                if (originalUrl) {
                    const original = el("a","btn btn-secondary ne-original-photo","View Original");
                    original.href = originalUrl; original.target = "_blank"; original.rel = "noopener noreferrer";
                    detail.append(original);
                }
            }

            detail.appendChild(form);
            window.AdminUI.openPanel(detail);

            updateControls();
            title.focus();

        }

        upload.addEventListener("click", () => run(async () => {
            await loadServices();
            ensureCurrent();
            openEditor();
        }));

        filters.addEventListener("submit", event => {
            event.preventDefault();

            run(async () => {
                applied = new URLSearchParams({
                    limit: limit.value
                });

                for (const [key, value] of Object.entries({
                    service_id: service.value,
                    is_active: visibility.value,
                    is_featured: featured.value
                })) {
                    if (value) applied.set(key, value);
                }

                page = 1;
                await loadList();
            });
        });

        reset.addEventListener("click", () => {
            service.value = "";
            visibility.value = "";
            featured.value = "";
            limit.value = "24";

            run(async () => {
                applied = new URLSearchParams({ limit: "24" });
                page = 1;
                await loadList();
            });
        });

        refresh.addEventListener("click", () => run(() => loadList()));

        const quickUpload = window.AdminUI.consumeAction("gallery","upload");
        run(async () => { await loadList(); if (quickUpload) openEditor(); });
    }

    window.AdminGalleryPage = Object.freeze({ render });
})();
/* NE Admin Save v1 */
/* NE Gallery Mobile v1 */
/* NE Gallery Picker v2 */
