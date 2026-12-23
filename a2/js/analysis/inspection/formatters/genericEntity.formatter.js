import { createGroupSummaryElement } from "../components/groupSummary.js";

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

function formatValue(value) {
    if (value === null || value === undefined) return "Not available";
    if (Array.isArray(value)) return value.length ? value.map(formatValue).join(", ") : "None";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
}

function appendDefinitionList(parent, values) {
    const list = element("dl", "inspection-detail-list");
    for (const [key, value] of values) {
        if (value === undefined || value === null || value === "") continue;
        const row = element("div", "inspection-detail-row");
        row.append(element("dt", "inspection-detail-label", key));
        row.append(element("dd", "inspection-detail-value", formatValue(value)));
        list.append(row);
    }
    parent.append(list);
}

/** Interim structured formatter used until each entity type receives its own view. */
export function formatGenericEntity(resolved) {
    const root = element("article", "inspection-view inspection-generic-entity");
    const entity = resolved.entity ?? {};
    const title = entity.title ?? entity.label ?? entity.name ?? entity.id ?? resolved.entityId;
    const header = element("header", "inspection-entity-header");
    header.append(element("div", "inspection-eyebrow", String(resolved.entityType ?? "ENTITY").replaceAll(/([a-z])([A-Z])/g, "$1 $2").toUpperCase()));
    header.append(element("h3", "inspection-entity-title", title));
    root.append(header);

    const groupSummary = createGroupSummaryElement(resolved.groupSummary);
    if (groupSummary) root.append(groupSummary);

    if (entity.description) {
        const description = element("p", "inspection-entity-description", entity.description);
        root.append(description);
    }

    if (resolved.metrics && Object.keys(resolved.metrics).length) {
        const metrics = element("div", "inspection-metrics-grid");
        for (const [key, value] of Object.entries(resolved.metrics)) {
            const item = element("div", "inspection-metric-card");
            item.append(element("strong", "inspection-metric-value", formatValue(value)));
            item.append(element("span", "inspection-metric-label", key.replaceAll(/([A-Z])/g, " $1").toLowerCase()));
            metrics.append(item);
        }
        root.append(metrics);
    }

    const commonFields = Object.entries(entity).filter(([key, value]) =>
        !["children", "instances", "records", "sourceFindingIds"].includes(key) &&
        value !== undefined && value !== null && typeof value !== "object"
    );
    if (commonFields.length) {
        const section = element("section", "inspection-section");
        section.append(element("h4", "inspection-section-heading", "Entity details"));
        appendDefinitionList(section, commonFields);
        root.append(section);
    }

    const relationships = resolved.relationships ?? {};
    const relationshipEntries = Object.entries(relationships).filter(([, value]) =>
        Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined
    );
    if (relationshipEntries.length) {
        const section = element("section", "inspection-section");
        section.append(element("h4", "inspection-section-heading", "Relationships and supporting evidence"));
        for (const [name, value] of relationshipEntries) {
            const wrapper = element("div", "inspection-relationship-block");
            wrapper.append(element("div", "inspection-detail-label", name));
            if (Array.isArray(value)) {
                const list = element("ul", "inspection-compact-list");
                for (const item of value) {
                    const label = item?.label ?? item?.title ?? item?.patternTitle ?? item?.id ?? JSON.stringify(item);
                    list.append(element("li", null, label));
                }
                wrapper.append(list);
            }
            else {
                const label = value?.title ?? value?.label ?? value?.id ?? JSON.stringify(value);
                wrapper.append(element("p", "inspection-detail-value", label));
            }
            section.append(wrapper);
        }
        root.append(section);
    }

    const provenance = resolved.provenance ?? {};
    if (Object.keys(provenance).length) {
        const section = element("details", "inspection-raw-details");
        section.append(element("summary", null, "Provenance records"));
        const pre = element("pre", "inspection-raw-json", JSON.stringify(provenance, null, 2));
        section.append(pre);
        root.append(section);
    }

    const note = element("p", "inspection-implementation-note", "This entity is resolved by the shared inspection data layer. Its dedicated detailed formatter will be added in a subsequent implementation stage.");
    root.append(note);
    return root;
}
