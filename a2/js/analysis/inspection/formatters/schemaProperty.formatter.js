import { createJsonSchemaViewer } from "../components/jsonSchemaViewer.js";
import { createGroupSummaryElement } from "../components/groupSummary.js";

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
}

function appendSection(parent, title, content) {
    const section = createElement("section", "inspection-section");
    section.append(createElement("h4", "inspection-section-heading", title));
    if (content instanceof Node) section.append(content);
    else section.append(createElement("p", "inspection-muted", content || "No additional information is available."));
    parent.append(section);
    return section;
}

function createMetadataGrid(entity, schema) {
    const grid = createElement("dl", "inspection-metadata-grid");
    const items = [
        ["Property path", entity.propertyPath],
        ["Schema object", schema.rootObjectName],
        ["Type", entity.typeLabel || "Not specified"],
        ["Required", entity.required ? "Yes" : "No"]
    ];
    if (schema.highlightedPointer) items.push(["Definition pointer", schema.highlightedPointer]);
    for (const [label, value] of items) {
        const wrapper = createElement("div", "inspection-metadata-item");
        wrapper.append(createElement("dt", "inspection-metadata-label", label));
        wrapper.append(createElement("dd", "inspection-metadata-value", value ?? "Not available"));
        grid.append(wrapper);
    }
    return grid;
}

function createDefinitionSummary(resolved) {
    const definition = resolved.schema.selectedDefinition;
    const list = createElement("dl", "inspection-detail-list");
    const entries = [
        ["Description", definition?.description ?? resolved.entity.description ?? "Not specified"],
        ["Data type", definition?.dataType ?? definition?.valueType ?? definition?.type ?? "Not specified"],
        ["Allowed values", Array.isArray(definition?.allowedValues) ? definition.allowedValues.map(value => value === null ? "null" : JSON.stringify(value)).join(", ") : null],
        ["Minimum", definition?.minimum],
        ["Maximum", definition?.maximum]
    ].filter(([, value]) => value !== undefined && value !== null && value !== "");

    for (const [label, value] of entries) {
        const row = createElement("div", "inspection-detail-row");
        row.append(createElement("dt", "inspection-detail-label", label));
        const displayValue = Array.isArray(value) ? value.join(" | ") : value;
        row.append(createElement("dd", "inspection-detail-value", displayValue));
        list.append(row);
    }
    return list;
}

function createOutcomeList(outcomes) {
    const list = createElement("div", "inspection-outcome-list");
    if (!outcomes.length) {
        list.append(createElement("p", "inspection-muted", "No observed outcomes are linked to this property in the loaded execution set."));
        return list;
    }

    for (const outcome of outcomes) {
        const row = createElement("div", "inspection-outcome-row");
        const text = createElement("div", "inspection-outcome-text");
        text.append(createElement("strong", "inspection-outcome-label", outcome.label));
        text.append(createElement("span", "inspection-muted", outcome.group));
        row.append(text);
        row.append(createElement("span", "inspection-count", `${outcome.count} occurrence(s)`));
        list.append(row);
    }
    return list;
}

function createExecutionObservationTable(observations) {
    const wrapper = createElement("div", "inspection-table-wrap");
    const table = createElement("table", "inspection-table");
    const head = createElement("thead");
    const headerRow = createElement("tr");
    for (const label of ["Execution", "Started", "Value"]) {
        headerRow.append(createElement("th", null, label));
    }
    head.append(headerRow);
    table.append(head);

    const body = createElement("tbody");
    for (const observation of observations) {
        const row = createElement("tr");
        row.append(createElement("td", "inspection-mono", observation.executionId ?? "Unknown"));
        row.append(createElement("td", null, observation.startedAt ?? "Unknown"));
        const value = observation.exists
            ? observation.value === undefined ? "undefined" : JSON.stringify(observation.value)
            : "Property/member absent";
        row.append(createElement("td", "inspection-value-cell", value));
        body.append(row);
    }
    table.append(body);
    wrapper.append(table);
    return wrapper;
}

/** Render a schema property using the original schema and an exact JSON-pointer highlight. */
export function formatSchemaProperty(resolved) {
    const root = createElement("article", "inspection-view inspection-schema-property");
    const header = createElement("header", "inspection-entity-header");
    header.append(createElement("div", "inspection-eyebrow", resolved.entityType === "schemaPropertyGroup" ? "INTERPRETATION PROPERTY" : "SCHEMA PROPERTY MEMBER"));
    header.append(createElement("h3", "inspection-entity-title", resolved.entity.propertyPath));
    const badges = createElement("div", "inspection-badges");
    badges.append(createElement("span", "inspection-badge inspection-badge-blue", resolved.entity.typeLabel || "Type unspecified"));
    badges.append(createElement("span", `inspection-badge ${resolved.entity.required ? "inspection-badge-green" : "inspection-badge-neutral"}`, resolved.entity.required ? "Required" : "Optional"));
    header.append(badges);
    root.append(header);

    const groupSummary = createGroupSummaryElement(resolved.groupSummary);
    if (groupSummary) root.append(groupSummary);

    if (resolved.entity.semanticDescription) {
        const meaning = createElement("section", "inspection-semantic-card");
        meaning.append(createElement("div", "inspection-section-kicker", "SEMANTIC MEANING"));
        meaning.append(createElement("p", "inspection-semantic-text", resolved.entity.semanticDescription));
        root.append(meaning);
    }

    appendSection(root, "Property details", createMetadataGrid(resolved.entity, resolved.schema));
    appendSection(root, "Selected definition", createDefinitionSummary(resolved));

    if (resolved.schema.referenceChain?.length) {
        const referenceText = resolved.schema.referenceChain.map(item => item.pointer).join(" → ");
        const ref = createElement("div", "inspection-reference-note");
        ref.append(createElement("strong", null, "Resolved schema reference"));
        ref.append(createElement("code", null, referenceText));
        root.append(ref);
    }

    appendSection(root, "Observed outcomes", createOutcomeList(resolved.relationships.observedOutcomes));

    const observationsSection = createElement("section", "inspection-section");
    const observationsHeading = createElement("div", "inspection-section-title-row");
    observationsHeading.append(createElement("h4", "inspection-section-heading", "Execution observations"));
    observationsHeading.append(createElement("span", "inspection-muted", `${resolved.metrics.executionCount} execution(s)`));
    observationsSection.append(observationsHeading);
    observationsSection.append(createExecutionObservationTable(resolved.observations));
    root.append(observationsSection);

    const schemaSection = createElement("section", "inspection-section inspection-schema-section");
    const schemaHeading = createElement("div", "inspection-section-title-row");
    schemaHeading.append(createElement("h4", "inspection-section-heading", "Complete schema definition"));
    schemaHeading.append(createElement("span", "inspection-muted", `${resolved.schema.name}${resolved.schema.version !== null ? ` · v${resolved.schema.version}` : ""}`));
    schemaSection.append(schemaHeading);
    schemaSection.append(createElement("p", "inspection-muted", `The selected definition is highlighted at ${resolved.schema.highlightedPointer}.`));
    schemaSection.append(createJsonSchemaViewer(resolved.schema.definition, resolved.schema.highlightedPath));
    root.append(schemaSection);

    return root;
}
