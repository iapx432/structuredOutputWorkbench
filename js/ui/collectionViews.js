import { addressFor } from "./workbenchAddress.js";

// Use the same children, order, descriptions and actions as the breadcrumb.
// Graph metadata belongs to Domain instances. Asset Types are registry entries.
export function createCollectionViews(document, window) {
    const get = id => document.getElementById(id);
    const domainRows = get("domain-rows"), assetRows = get("asset-rows");

    function cell(row, value) {
        const td = document.createElement("td");
        if (value != null) td.textContent = String(value);
        row.append(td);
        return td;
    }

    function icon(href) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("class", "breadcrumb-icon");
        const use = document.createElementNS(ns, "use");
        use.setAttribute("href", href);
        svg.append(use);
        return svg;
    }

    function appendCopy(td, label, enabled) {
        const value = label.textContent;
        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "folder-copy";
        copy.disabled = !enabled;
        copy.title = "Copy address";
        copy.setAttribute("aria-label", "Copy address " + value);
        copy.append(icon("./assets/icons/icon-ui-copy-address.svg#glyph"));
        const status = document.createElement("span");
        status.className = "folder-copy-status";
        status.setAttribute("role", "status");
        let timer;
        copy.addEventListener("click", async () => {
            window.clearTimeout?.(timer);
            status.textContent = "";
            copy.dataset.copied = "false";
            try {
                await window.navigator.clipboard.writeText(value);
                copy.dataset.copied = "true";
                status.textContent = "Copied";
                timer = window.setTimeout?.(() => {
                    copy.dataset.copied = "false";
                    status.textContent = "";
                }, 1600);
            } catch {
                // Never move focus or select text in a different collection.
                if (label.isConnected === false) return;
                window.getSelection?.()?.selectAllChildren(label);
                status.textContent = "Clipboard unavailable. Copy the address manually.";
            }
        });
        td.append(copy, status);
    }

    function addressRow(parent, item, enabled) {
        const row = document.createElement("tr");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "folder-address";
        button.title = item.description;
        button.disabled = !enabled;
        if (item.icon) button.append(icon(item.icon));
        const label = document.createElement("span");
        label.textContent = addressFor([...parent, item.pathPart]);
        button.append(label);
        button.addEventListener("click", item.navigate);
        const td = cell(row);
        td.className = "folder-location";
        td.append(button);
        appendCopy(td, label, enabled);
        return row;
    }

    function render(path, { domains, loaded, enabled }) {
        const current = path[path.length - 1];
        const root = path.length === 1;
        const types = current.id === "asset-collection" && path.length === 3;
        get("domain-detail-heading").textContent = root ? "Domains" : "Domain details";
        get("domain-folder-empty").hidden = !root || !loaded || domains.length > 0;
        get("domain-folder").hidden = !root || !domains.length;
        get("asset-folder").hidden = !types;
        const parent = path.map(part => part.pathPart);
        domainRows.replaceChildren();
        assetRows.replaceChildren();
        if (root) {
            const byId = new Map(domains.map(domain => [domain.domainId, domain]));
            for (const item of current.children) {
                const domain = byId.get(item.id);
                const row = addressRow(parent, item, enabled);
                const status = document.createElement("span");
                status.className = "state-pill";
                status.dataset.state = item.status.state;
                status.textContent = item.status.label;
                cell(row).append(status);
                cell(row, domain.createdAt ?? "—").dataset.label = "Created";
                cell(row, domain.updatedAt ?? "—").dataset.label = "Updated";
                cell(row, domain.domainId).dataset.label = "ID";
                domainRows.append(row);
            }
        } else if (types) {
            for (const item of current.children) {
                const row = addressRow(parent, item, enabled);
                cell(row, item.summary);
                assetRows.append(row);
            }
        }
    }
    return { render };
}
