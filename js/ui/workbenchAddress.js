import { assetTypes } from "../asset/assetTypeRegistry.js";

// Semantic names are independent of DOM ids and plural picker labels.
export function assetPathPart(type) {
    return ({ standards: "standard", examples: "example" })[type] ?? type;
}

const domainFields = new Map(["domainName", "capability", "purpose", "scope", "boundaries", "context"]
    .map(name => [name, "domain-field-" + name]));
const assetFields = new Map([["assetName", "asset-field-name"], ["description", "asset-field-description"]]);
const newName = "domain-new-name";
const fields = new Map([...domainFields, ...assetFields].map(([key, id]) => [id, key]));

// Only the Domain name is user-defined. Protect separators and wrapper characters.
function encodePath(parts) {
    return parts.map(part => part.replace(/[.%\[\]{}]/g,
        c => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join(".");
}

export function addressFor(parts) {
    return `[{ ${encodePath(parts)} }]`;
}

export function resolveAddress(text, domains, collections) {
    const raw = text.trim();
    const path = raw.startsWith("[{") && raw.endsWith("}]") ? raw.slice(2, -2).trim() : raw;
    const [root, name, segment, type, field, ...extra] = path.split(".");
    if (root !== "domain" || /[\[\]{}]/.test(path) || path.split(".").includes("") || extra.length) {
        throw new Error("Enter a Workbench address such as [{ domain.journeyAssist.capability }].");
    }
    if (!name) return { form: "workspace-heading" };
    if (name === "field" && segment === "newDomainName" && !type) {
        return { form: "workspace-heading", field: newName };
    }
    let decoded;
    try { decoded = decodeURIComponent(name); }
    catch { throw new Error("Invalid Domain name encoding. Copy its address from the registry."); }
    const matches = domains.filter(d => d.domainName === decoded);
    if (matches.length !== 1) throw new Error("Cannot identify this Domain. Check the name or refresh the Domain Registry.");
    const domain = matches[0];
    if (!segment || (domainFields.has(segment) && !type)) {
        return { domain, form: "domain-detail-heading", field: domainFields.get(segment) };
    }
    const collection = collections.find(c => c.pathPart === segment);
    if (!collection) throw new Error("Unknown Domain field or collection. Check the address.");
    const key = collection.key;
    if (!type) return { domain, key, form: key === "assets" ? "asset-heading" : "empty-collection-heading" };
    const entry = assetTypes.find(t => assetPathPart(t.assetType) === type);
    if (key !== "assets" || !entry) throw new Error("This collection has no such form.");
    if (field && !assetFields.has(field)) throw new Error("Use assetName or description for this preview.");
    return { domain, key, typeKey: entry.assetType, form: "asset-heading", field: assetFields.get(field) };
}

const summaries = {
    newDomainName: "A unique name for the draft.",
    domainName: "The permanent name used to address this Domain.",
    capability: "What the application enables someone to do.",
    purpose: "Why this capability is required.",
    scope: "Which responsibilities this Domain covers.",
    boundaries: "What falls outside the Domain’s responsibilities.",
    context: "The wider circumstances in which the capability operates.",
    assetName: "How this Asset will be identified within the Domain.",
    description: "What the proposed Asset contributes to this Domain.",
    asset: "Reusable material that shapes how the model interprets input.",
    text: "Source material to interpret in Experiments.",
    experiment: "Investigations of model behaviour under controlled conditions.",
    ontology: "The concepts in this Domain and how they relate.",
    semantics: "What properties and values mean and what may be inferred.",
    schema: "The structure and constraints of the expected JSON response.",
    standard: "Shared conventions for representing information.",
    taxonomy: "Domain vocabulary, classifications and alternative expressions.",
    policy: "Which behaviours are required, permitted or forbidden.",
    guidance: "How to approach interpretation and handle uncertainty.",
    example: "Illustrative inputs paired with intended responses."
};

export function assetTypeSummary(type) {
    return summaries[assetPathPart(type.assetType)] ?? type.description;
}

// Pure discovery over the same registry snapshot and path vocabulary as resolution.
// Each result carries a complete candidate so a caller can insert it without navigating.
export function addressContinuations(text, domains, collections) {
    const raw = text.trim();
    const wrapped = raw.startsWith("[{") && raw.endsWith("}]");
    const path = wrapped ? raw.slice(2, -2).trim() : raw;
    if (/[\[\]{}]/.test(path)) return [];
    const parts = path.split(".");
    const prefix = parts.pop().toLowerCase();
    const choices = [];
    function offer(name, summary, icon, segment = name) {
        if (!name.toLowerCase().startsWith(prefix) && !segment.toLowerCase().startsWith(prefix)) return;
        const candidate = [...parts, segment].join(".");
        choices.push({ name, summary, icon, value: wrapped ? "[{ " + candidate + " }]" : candidate });
    }
    const symbol = key => "./assets/icons/icon-concept-" + key + ".svg#glyph";
    if (!parts.length) {
        offer("domain", "Browse the Domain Registry.", symbol("domain"));
    } else if (parts[0] === "domain") {
        if (parts.length === 1) {
            const names = new Set(), duplicates = new Set();
            for (const { domainName } of domains) {
                if (names.has(domainName)) duplicates.add(domainName);
                names.add(domainName);
            }
            for (const { domainName, capability, status } of domains) {
                if (!duplicates.has(domainName)) offer(domainName, capability || status || "Domain",
                    symbol("domain"), encodePath([domainName]));
            }
            offer("field.newDomainName", summaries.newDomainName);
        } else {
            if (parts.length === 2 && parts[1] === "field") offer("newDomainName", summaries.newDomainName);
            let parent;
            try { parent = resolveAddress(parts.join("."), domains, collections); }
            catch { return choices; }
            if (parent.field) return choices;
            if (parent.typeKey) {
                for (const key of assetFields.keys()) offer(key, summaries[key]);
            } else if (parent.key === "assets") {
                for (const type of assetTypes) {
                    const key = assetPathPart(type.assetType);
                    offer(key, assetTypeSummary(type), type.icon);
                }
            } else if (parent.domain && !parent.key) {
                for (const key of domainFields.keys()) offer(key, summaries[key]);
                for (const c of collections) offer(c.pathPart, summaries[c.pathPart] ?? c.description, symbol(c.icon));
            }
        }
    }
    return choices;
}

export function createAddressBar({ document, window, navigate, getDomains, collections }) {
    const get = id => document.getElementById(id);
    // The form and the address picker explain each field in the same words.
    for (const [id, key] of [...fields, [newName, "newDomainName"]]) {
        get(id + "-hint").textContent = summaries[key].replace(/\.$/, "");
    }
    const bar = get("address-bar"), label = get("working-context-path");
    const input = get("address-input"), copy = get("copy-address"), status = get("address-status");
    let parts = [], pending = false, enabled = false, timer;
    function message(text = "", error = false) {
        window.clearTimeout?.(timer);
        status.textContent = text;
        status.dataset.state = error ? "error" : "success";
        if (text && !error) timer = window.setTimeout?.(() => message(), 1800);
    }
    function show(fieldId) {
        const key = fields.get(fieldId);
        const fieldPath = fieldId === newName ? "field.newDomainName" : key;
        const form = fieldId === newName ? ["domain"] : parts;
        const navigation = document.createElement("span");
        navigation.className = "address-navigation";
        navigation.textContent = encodePath(form);
        const segments = [navigation];
        if (fieldPath) {
            const field = document.createElement("span");
            field.className = "address-field";
            field.textContent = fieldPath;
            segments.push(".", field);
        }
        label.replaceChildren("[{ ", ...segments, " }]");
        message();
    }
    function edit() {
        if (pending) return;
        message();
        input.value = label.textContent;
        input.hidden = false;
        label.hidden = copy.hidden = true;
        input.focus();
        const end = input.value.length - 3;
        input.setSelectionRange?.(end, end);
    }
    function finish() {
        closeList();
        space.hidden = true;
        input.hidden = true;
        label.hidden = bar.hidden;
        copy.hidden = false;
        message();
    }
    label.addEventListener("click", edit);
    input.addEventListener("blur", () => { if (!pending) finish(); });
    const space = get("address-space"), list = get("address-options");
    let options = [], active = -1, source;
    function closeList() {
        active = -1;
        options = [];
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute?.("aria-activedescendant");
        list.replaceChildren();
    }
    function highlight(index) {
        list.children[active]?.setAttribute("aria-selected", "false");
        active = index;
        const row = list.children[index];
        row.setAttribute("aria-selected", "true");
        input.setAttribute("aria-activedescendant", row.id);
        if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
        else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
            list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
    function complete(index) {
        input.value = options[index].value;
        const end = input.value.length - (input.value.endsWith(" }]") ? 3 : 0);
        input.setSelectionRange?.(end, end);
        closeList();
    }
    function suggest() {
        closeList();
        message();
        source = input.value;
        const tail = source.slice(input.selectionStart ?? source.length);
        if (tail.trim() && tail.trim() !== "}]") return;
        options = addressContinuations(source, getDomains(), collections);
        if (!options.length) return;
        for (const [index, item] of options.entries()) {
            const row = document.createElement("div");
            row.id = "address-option-" + index;
            row.setAttribute("role", "option");
            row.setAttribute("aria-selected", "false");
            row.dataset.kind = item.icon ? "navigation" : "field";
            const name = document.createElement("strong"), summary = document.createElement("span");
            name.textContent = item.name;
            summary.className = "summary";
            summary.textContent = row.title = item.summary;
            let mark;
            if (item.icon) {
                const ns = "http://www.w3.org/2000/svg";
                mark = document.createElementNS(ns, "svg");
                mark.setAttribute("viewBox", "0 0 24 24");
                const use = document.createElementNS(ns, "use");
                use.setAttribute("href", item.icon);
                mark.append(use);
            } else {
                mark = document.createElement("span");
                mark.className = "field-mark";
                mark.textContent = "◇";
            }
            mark.setAttribute("aria-hidden", "true");
            row.append(mark, name, summary);
            row.addEventListener("click", () => {
                if (pending || input.value !== source) return;
                complete(index);
                void submit();
            });
            list.append(row);
        }
        if (space.hidden) {
            space.hidden = false;
            bar.scrollIntoView?.({ block: "nearest" });
        }
        list.hidden = false;
        list.scrollTop = 0;
        input.setAttribute("aria-expanded", "true");
        const exact = options.findIndex(item => item.value === source.trim());
        highlight(Math.max(0, exact));
    }
    list.addEventListener("mousedown", event => event.preventDefault());
    input.addEventListener("input", suggest);
    input.addEventListener("click", closeList);
    input.addEventListener("keydown", event => {
        if (event.isComposing || pending) return;
        if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return closeList();
        if (event.key === "Escape") {
            event.preventDefault();
            finish();
            label.focus();
            return;
        }
        if (source !== input.value) closeList();
        if (["ArrowUp", "ArrowDown"].includes(event.key)) {
            event.preventDefault();
            if (!options.length) return suggest();
            highlight((active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
            return;
        }
        if (event.key === "Tab" && !event.shiftKey && active >= 0) {
            event.preventDefault();
            complete(active);
            return;
        }
        if (event.key !== "Enter") return;
        event.preventDefault();
        if (active >= 0) complete(active);
        return submit();
    });
    async function submit() {
        closeList();
        pending = input.readOnly = true;
        try {
            const target = await navigate(input.value);
            if (bar.hidden) return;
            finish();
            if (!target) { label.focus(); return; }
            show(target.field);
            const node = get(target.field ?? target.form);
            node.focus({ preventScroll: true });
            node.scrollIntoView?.({ block: "center" });
        } catch (error) {
            if (!bar.hidden) {
                message(error.message, true);
                input.focus();
            }
        } finally {
            pending = input.readOnly = false;
        }
    }
    // Keep the source field focused while copying its address.
    copy.addEventListener("mousedown", event => event.preventDefault());
    copy.addEventListener("click", async () => {
        const value = label.textContent;
        try {
            await window.navigator.clipboard.writeText(value);
            if (label.textContent === value && input.hidden) message("Copied");
        } catch {
            if (label.textContent !== value || bar.hidden) return;
            edit();
            input.select?.();
            message("Clipboard unavailable. Press Ctrl+C to copy the selected address.", true);
        }
    });
    for (const id of [...fields.keys(), newName]) {
        const select = () => { if (!pending && !bar.hidden) show(id); };
        // Registry selection can focus the name while loading. Keep that a form address.
        get(id).addEventListener("focus", () => { if (enabled) select(); });
        get(id).addEventListener("click", select);
    }
    // Clicking unused form space returns to the enclosing form address.
    get("workspace-screen").addEventListener("click", event => {
        if (!event.target.closest("label, input, textarea, button, a, summary") && !pending) show();
    });
    return {
        update(path, canNavigate) {
            enabled = canNavigate;
            const next = path.map(item => item.pathPart);
            if (addressFor(next) !== addressFor(parts)) {
                parts = next;
                show();
            }
        },
        reset: () => show(),
        visible(value) {
            bar.hidden = !value;
            if (!value) finish();
            else label.hidden = !input.hidden;
        }
    };
}
