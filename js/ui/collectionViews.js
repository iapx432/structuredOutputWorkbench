import { addressFor } from "./workbenchAddress.js";

// Use the same children, order, descriptions and actions as the breadcrumb.
// Graph metadata belongs to Domain instances. Asset Types are registry entries.
export function createCollectionViews(document) {
    const get = id => document.getElementById(id);
    const domainRows = get("domain-rows"), assetRows = get("asset-rows");

    function cell(row, value) {
        const td = document.createElement("td");
        if (value != null) td.textContent = String(value);
        row.append(td);
        return td;
    }

    function addressRow(parent, item, enabled) {
        const row = document.createElement("tr");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "folder-address";
        button.title = item.description;
        button.disabled = !enabled;
        if (item.icon) {
            const ns = "http://www.w3.org/2000/svg";
            const svg = document.createElementNS(ns, "svg");
            svg.setAttribute("viewBox", "0 0 24 24");
            svg.setAttribute("aria-hidden", "true");
            svg.setAttribute("class", "breadcrumb-icon");
            const use = document.createElementNS(ns, "use");
            use.setAttribute("href", item.icon);
            svg.append(use);
            button.append(svg);
        }
        const label = document.createElement("span");
        label.textContent = addressFor([...parent, item.pathPart]);
        button.append(label);
        button.addEventListener("click", item.navigate);
        cell(row).append(button);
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
