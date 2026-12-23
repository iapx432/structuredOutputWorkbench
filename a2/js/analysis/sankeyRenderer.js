/* =========================================
   Observed outcome Sankey renderer

   Renders the schema-property, observed-outcome, execution-finding
   and cross-execution issue/intervention layers.
========================================= */

import { createSankeyEntitySelection, deriveSankeyHighlight, toggleSankeyNodeSelection } from "./sankeyInteraction.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const LAYOUT = Object.freeze({
    width: 2030,
    leftX: 32,
    leftWidth: 250,
    middleX: 461,
    middleWidth: 260,
    rightX: 900,
    rightWidth: 460,
    issueX: 1539,
    issueWidth: 460,
    startY: 64,
    rowGap: 10,
    groupHeaderHeight: 28,
    groupInsetX: 8,
    groupChildTopGap: 6,
    groupChildBottomGap: 8,
    groupChildGap: 8,
    groupGap: 12,
    nodeMinHeight: 34,
    columnHeaderY: 30
});

// Explanations are attached to the visible SVG headings, not only the group
// background rectangles. SVG text is the actual hover target when the pointer
// is over a heading, so each label needs its own <title>.
const COLUMN_HEADING_TOOLTIPS = Object.freeze({
    PROPERTIES: "The properties defined by the selected output schema. Each property is expanded into its members so you can see the structure the model is expected to populate.",
    OUTCOMES: "Observed outcomes are what the saved executions actually returned for each schema property: values, interpretation status, confidence availability, clarification fields and validation results. They are observations of model output, not findings that something is wrong.",
    FINDINGS: "Findings are evidence-based observations produced by analysing saved executions. They describe the nature of an interpretation difficulty or improvement opportunity. The finding category tells you what kind of difficulty it is; the target asset tells you which part of the interpretation framework may need attention. A finding is not automatically a defect or a change request.",
    INTERVENTIONS: "This layer accounts for every distinct finding pattern, groups candidate problems that represent the same underlying issue, and shows proposed responses. An intervention is a recommendation to change, monitor or leave something unchanged; it is not an automatic edit to the schema or guidance. Incoming finding links support the IssueGroup as a whole unless a more specific evidence relationship is recorded."
});

const OUTCOME_GROUP_TOOLTIPS = Object.freeze({
    "Clarification": "Shows whether the model marked an interpreted property as needing additional information from the user. This is the model's clarification flag, not a judgement that clarification is necessarily the right action.",
    "Clarification text": "Shows whether an explanatory clarification message was supplied, absent or unavailable for an interpreted property. The child rows distinguish the actual text-presence outcomes.",
    "Confidence": "Shows whether a confidence value was supplied for an interpreted property. This view counts availability; it does not aggregate the numeric confidence values or treat them as calibrated probabilities.",
    "Interpretation status": "Shows how the model characterised the state of an interpreted value—for example resolved, inferred, ambiguous, incomplete, missing or invalid. It describes the model's reported interpretation state, not overall schema validity.",
    "Value availability": "Shows whether a property value was supplied, explicitly null, or omitted. This helps distinguish an intentionally empty value from a missing output member.",
    "Data presence": "Shows whether a schema property was present in the structured result or omitted entirely.",
    "Validation finding": "Shows findings raised by the application's schema or rule validator. These are conformance results against explicit validation rules, distinct from the later LLM-generated interpretation findings."
});

const FINDING_CATEGORY_TOOLTIPS = Object.freeze({
    "Interpretive": "Concerns how well the model understood the user's request and context: what was being asked, which information mattered, and what could reasonably be inferred. Use this category when the difficulty is in interpreting intent or wording, rather than in the schema's meaning or shape.",
    "Semantic": "Concerns the meaning assigned to words, properties or values and the boundaries of that meaning. It asks whether the model interpreted a term or expression in the sense intended by the schema and its semantics—for example, what a time phrase or a location description actually denotes.",
    "Structural": "Concerns the organisation and shape of the structured output: which members exist, how they are nested, which are required, and whether the structure can hold the information being requested. A structural finding often indicates that the schema's arrangement is too narrow or organised incorrectly.",
    "Relationship": "Concerns how two or more represented things are connected: their roles, direction, association, ownership or dependency. Use it when the individual entities or values may be understood, but the connection between them is missing, reversed, ambiguous or incorrectly represented.",
    "Representation": "Concerns how an understood concept is encoded in the output. Examples include date/time formats, units, enumerated values, null versus omitted values, and other choices where the representation may lose, distort or make information difficult to use.",
    "Ontological": "Concerns the underlying conceptual model: what kinds of things exist in the domain, how they are distinguished, what roles or identities they have, and what relationships are possible between them. In this workbench, an ontological finding asks whether the concepts represented by the schema are the right concepts in the first place—for example, whether a journey, a location, an origin, a destination and a time are treated as distinct kinds of things with the correct roles. It is about the domain's conceptual structure, not simply a property name or data type. This category describes the nature of the finding; the separate target-asset field indicates whether the likely place to address it is the ontology, schema, semantics or another asset.",
    "Validation": "Concerns whether the returned structure conforms to explicit rules: required members, data types, allowed values, constraints or cross-property conditions. It is about a demonstrable rule result, rather than a broader concern that the rule itself may be conceptually wrong.",
    "Property type": "Concerns whether a property has been given or interpreted with the appropriate kind of value, such as a string, number, Boolean, object, array or nullable value. It focuses on the property's value type, rather than the wider arrangement of the schema.",
    "Guidance gap": "Concerns missing, unclear or conflicting instructions, examples or interpretation rules that leave the model without enough direction for a recurring situation. The likely response may be to clarify guidance or examples rather than change the output structure.",
    "Other": "A finding that does not fit the defined categories with enough confidence. Open the finding to inspect its evidence and explanation; this category should not be treated as a substantive diagnosis by itself."
});


function compactTooltipText(value, maximumCharacters = 190) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    if (text.length <= maximumCharacters) return text;
    return `${text.slice(0, maximumCharacters - 1).trimEnd()}…`;
}


function getOutcomeSourceLabels(node, model) {
    const groupById = new Map((model.groups ?? []).map(group => [group.id, group]));
    const leafById = new Map((model.leaves ?? []).map(leaf => [leaf.id, leaf]));
    const relatedLinks = (model.links ?? [])
        .filter(link => link.targetId === node.id)
        .sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
    const labels = [];

    for (const link of relatedLinks) {
        const source = leafById.get(link.sourceId) ?? groupById.get(link.sourceId);
        const label = source?.propertyPath ?? source?.label ?? source?.propertyName;
        if (label && !labels.includes(label)) labels.push(label);
        if (labels.length >= 3) break;
    }

    return labels;
}


function buildOutcomeGroupTooltip(groupName, children, model) {
    const role = OUTCOME_GROUP_TOOLTIPS[groupName]
        ?? `Observed outcome group '${groupName}'. Its child rows show the distinct values recorded in this outcome dimension.`;
    const totalOccurrences = children.reduce((sum, node) => sum + (Number(node.count) || 0), 0);
    const examples = [...children]
        .sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0) || a.label.localeCompare(b.label))
        .slice(0, 3)
        .map(node => {
            const properties = getOutcomeSourceLabels(node, model);
            const propertyText = properties.length ? `; properties: ${properties.join(", ")}` : "";
            const detailText = node.detail ? `; detail: ${compactTooltipText(node.detail, 150)}` : "";
            return `• ${node.label}: ${node.count} occurrence(s)${propertyText}${detailText}`;
        });

    return [
        role,
        `In this AnalysisRun: ${totalOccurrences} recorded outcome occurrence(s) across ${children.length} distinct result(s).`,
        examples.length ? `Examples from the data:
${examples.join("\n")}` : "No outcome instances are available in this group."
    ].join("\n\n");
}


function buildFindingCategoryTooltip(groupName, children) {
    const role = FINDING_CATEGORY_TOOLTIPS[groupName]
        ?? `Finding category '${groupName}'. The category describes the nature of the observed interpretation difficulty; the target asset and disposition are shown on each finding.`;
    const totalFindings = children.reduce((sum, node) => sum + (Number(node.count) || 0), 0);
    const executionIds = new Set(children.flatMap(node =>
        (node.instances ?? []).map(instance => instance.executionId).filter(Boolean)
    ));
    const examples = [...children]
        .sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0) || a.label.localeCompare(b.label))
        .slice(0, 3)
        .map(node => {
            const instance = node.instances?.[0] ?? {};
            const findingTitle = instance.findingTitle || node.label;
            const description = compactTooltipText(instance.description, 150);
            const recommendation = compactTooltipText(instance.recommendation, 140);
            const metadata = [
                `target: ${instance.targetAssetType ?? node.targetAssetType ?? "unknown"}`,
                `disposition: ${instance.disposition ?? node.disposition ?? "unspecified"}`,
                `${node.count} execution-level occurrence(s)`
            ].join("; ");
            return [
                `• ${findingTitle}${description ? ` — ${description}` : ""}`,
                recommendation ? `  Suggested response: ${recommendation}` : "",
                `  ${metadata}`
            ].filter(Boolean).join("\n");
        });
    const executionSummary = executionIds.size > 0
        ? ` across ${executionIds.size} saved execution(s)`
        : "";

    return [
        role,
        `In this AnalysisRun: ${children.length} distinct grouped finding type(s), representing ${totalFindings} execution-level finding occurrence(s)${executionSummary}.`,
        examples.length ? `Examples from the data:
${examples.join("\n")}` : "No finding instances are available in this category."
    ].join("\n\n");
}


function buildIssueGroupTooltip(issue) {
    const isIssueGroup = issue.entityType === "issueGroup";
    const candidateCount = Number(issue.candidateCount) || 0;
    const findingCount = Number(issue.findingCount) || 0;
    const executionCount = Number(issue.executionCount) || 0;
    const interventions = issue.interventions ?? [];
    const candidates = issue.candidateDetails ?? (issue.members ?? []).map(member => ({
        title: member.candidate?.title,
        description: member.candidate?.description
    }));
    const role = isIssueGroup
        ? candidateCount <= 1
            ? "Singleton IssueGroup: this contains one candidate proposition because no other candidate was established as the same underlying issue in this grouping run. Singleton does not mean unimportant or invalid; it means no equivalence with another candidate was established."
            : "IssueGroup: this contains candidate propositions determined by pairwise assessments to describe the same underlying issue. It consolidates equivalent candidate problems into one group for inspection and proposed responses."
        : "Underlying issue group: related findings and candidate problems have been collected under one issue-level statement, with possible interventions shown as child recommendations.";
    const candidateExamples = candidates.slice(0, 2).map(candidate => {
        const title = candidate.title ?? "Unlabelled candidate";
        const description = compactTooltipText(candidate.description, 150);
        return `• ${title}${description ? ` — ${description}` : ""}`;
    });
    const interventionExamples = interventions.slice(0, 2).map(intervention => {
        const description = compactTooltipText(intervention.description, 140);
        return `• ${intervention.title ?? "Unlabelled intervention"}${description ? ` — ${description}` : ""} (target: ${intervention.targetAssetType ?? "unknown"}; disposition: ${intervention.disposition ?? "unspecified"}; priority: ${intervention.priority ?? "unspecified"})`;
    });
    const categories = (issue.categories ?? []).join(", ") || "unspecified";

    return [
        role,
        `In this group: ${candidateCount} candidate(s), ${findingCount} supporting source finding(s), ${executionCount} supporting execution(s), and ${interventions.length} proposed intervention(s).`,
        `Categories: ${categories}.`,
        candidateExamples.length ? `Example candidate propositions:
${candidateExamples.join("\n")}` : "No candidate examples are available.",
        interventionExamples.length ? `Example proposed responses:
${interventionExamples.join("\n")}` : "No intervention proposals are attached to this group.",
        "Evidence boundary: incoming findings support the IssueGroup/candidate as a whole. They should not be read as direct evidence for an individual child intervention unless a specific proposal-to-evidence association is recorded."
    ].join("\n\n");
}


function buildFindingAccountingTooltip(patternOutcomeGroups) {
    const totalPatterns = patternOutcomeGroups.reduce((sum, item) => sum + (Number(item.patternCount) || 0), 0);
    const totalFindings = patternOutcomeGroups.reduce((sum, item) => sum + (Number(item.findingCount) || 0), 0);
    const examples = patternOutcomeGroups
        .filter(item => (Number(item.patternCount) || 0) > 0)
        .slice(0, 3)
        .map(item => {
            const record = item.records?.[0];
            const recordText = record
                ? ` Example: ${record.patternTitle ?? "Unlabelled pattern"}${record.category ? ` [${record.category}]` : ""}${record.rationale ? ` — ${compactTooltipText(record.rationale, 150)}` : ""}.`
                : "";
            return `• ${item.label}: ${item.patternCount} pattern(s), ${item.findingCount} execution-level finding(s).${recordText}`;
        });

    return [
        "Every distinct finding pattern in this AnalysisRun receives exactly one accounting outcome. The outcome records whether it supports a candidate issue, was considered but no issue was identified, has insufficient evidence, or is out of scope. This is separate from an intervention's disposition (change, monitor or no change), which describes the proposed response.",
        `In this AnalysisRun: ${totalPatterns} distinct finding pattern(s), representing ${totalFindings} execution-level finding occurrence(s).`,
        examples.length ? `Examples from the accounting records:
${examples.join("\n")}` : "No classified finding patterns are available yet."
    ].join("\n\n");
}


function createSvgElement(name, attributes = {}) {
    const element = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attributes)) {
        element.setAttribute(key, String(value));
    }
    return element;
}


function addText(svg, x, y, content, className = "") {
    const text = createSvgElement("text", {
        x,
        y,
        class: className
    });
    text.textContent = content;
    svg.append(text);
    return text;
}


function addTitle(element, content) {
    const title = createSvgElement("title");
    title.textContent = content;
    element.append(title);
}


function layoutLeftNodes(model) {

    const rows = [];
    const groupRows = [];
    const nodePositions = new Map();
    let y = LAYOUT.startY;

    for (const group of model.groups) {
        const children = model.leaves.filter(leaf => leaf.groupId === group.id);
        const childCount = children.length;
        const childrenHeight = childCount * LAYOUT.nodeMinHeight +
            Math.max(0, childCount - 1) * LAYOUT.groupChildGap;
        const groupHeight = LAYOUT.groupHeaderHeight +
            LAYOUT.groupChildTopGap +
            childrenHeight +
            LAYOUT.groupChildBottomGap;

        const groupRow = {
            kind: "group",
            id: group.id,
            entityType: "schemaPropertyGroup",
            entityId: group.id,
            selectionSide: "property",
            label: group.label,
            // The group popup describes the property's type and semantic
            // meaning. Its child attributes are already visible in the group,
            // so repeating their names adds no useful information.
            detail: [
                group.typeLabel,
                group.semanticDescription || group.description
            ].filter(Boolean).join("\n"),
            x: LAYOUT.leftX,
            y,
            width: LAYOUT.leftWidth,
            height: groupHeight,
            headerHeight: LAYOUT.groupHeaderHeight
        };
        groupRows.push(groupRow);

        let childY = y + LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap;
        for (const leaf of children) {
            const position = {
                id: leaf.id,
                x: LAYOUT.leftX + LAYOUT.groupInsetX,
                y: childY,
                width: LAYOUT.leftWidth - 2 * LAYOUT.groupInsetX,
                height: LAYOUT.nodeMinHeight,
                centerY: childY + LAYOUT.nodeMinHeight / 2,
                label: leaf.propertyPath,
                detail: [leaf.typeLabel, leaf.description].filter(Boolean).join("\n")
            };

            rows.push({ kind: "leaf", ...position });
            nodePositions.set(leaf.id, position);
            childY += LAYOUT.nodeMinHeight + LAYOUT.groupChildGap;
        }

        // Group-level links, when present, originate at the vertical centre
        // of the title area rather than at an arbitrary point on the container.
        if (model.links.some(link => link.sourceId === group.id)) {
            nodePositions.set(group.id, {
                id: group.id,
                x: LAYOUT.leftX + LAYOUT.groupInsetX,
                y,
                width: LAYOUT.leftWidth - 2 * LAYOUT.groupInsetX,
                height: LAYOUT.groupHeaderHeight,
                centerY: y + LAYOUT.groupHeaderHeight / 2,
                label: group.label,
                detail: group.description
            });
        }

        y += groupHeight + LAYOUT.groupGap;
    }

    const extraGroups = model.groups.filter(group => !group.id.startsWith("group:"));
    for (const group of extraGroups) {
        const position = {
            id: group.id,
            x: LAYOUT.leftX,
            y,
            width: LAYOUT.leftWidth,
            height: LAYOUT.nodeMinHeight,
            centerY: y + LAYOUT.nodeMinHeight / 2,
            label: group.label,
            detail: group.description
        };
        rows.push({ kind: "leaf", entityType: "validationEvidenceGroup", ...position });
        nodePositions.set(group.id, position);
        y += LAYOUT.nodeMinHeight + LAYOUT.rowGap;
    }

    return { rows, groupRows, nodePositions, height: y + 24 };

}


function layoutMiddleNodes(model) {

    const rows = [];
    const groupRows = [];
    const nodePositions = new Map();
    const groups = [...new Set(model.middleNodes.map(node => node.group))];
    let y = LAYOUT.startY;

    for (const groupName of groups) {
        const children = model.middleNodes.filter(item => item.group === groupName);
        const childCount = children.length;
        const childrenHeight = childCount * LAYOUT.nodeMinHeight +
            Math.max(0, childCount - 1) * LAYOUT.groupChildGap;
        const groupHeight = LAYOUT.groupHeaderHeight +
            LAYOUT.groupChildTopGap +
            childrenHeight +
            LAYOUT.groupChildBottomGap;

        groupRows.push({
            kind: "group",
            entityType: "observedOutcomeGroup",
            entityId: `outcome-group:${encodeURIComponent(groupName)}`,
            groupName,
            label: groupName,
            tooltip: buildOutcomeGroupTooltip(groupName, children, model),
            detail: `${childCount} distinct observed outcome value(s)`,
            x: LAYOUT.middleX,
            y,
            width: LAYOUT.middleWidth,
            height: groupHeight,
            headerHeight: LAYOUT.groupHeaderHeight
        });

        let childY = y + LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap;
        for (const node of children) {
            const position = {
                id: node.id,
                x: LAYOUT.middleX + LAYOUT.groupInsetX,
                y: childY,
                width: LAYOUT.middleWidth - 2 * LAYOUT.groupInsetX,
                height: LAYOUT.nodeMinHeight,
                centerY: childY + LAYOUT.nodeMinHeight / 2,
                label: node.label,
                count: node.count,
                detail: [
                    `${node.group}: ${node.label}`,
                    `${node.count} recorded occurrence(s)`,
                    node.detail
                ].filter(Boolean).join("\n")
            };
            rows.push({ kind: "node", ...position });
            nodePositions.set(node.id, position);
            childY += LAYOUT.nodeMinHeight + LAYOUT.groupChildGap;
        }

        y += groupHeight + LAYOUT.groupGap;
    }

    return { rows, groupRows, nodePositions, height: y + 24 };

}


function createLinkPath(source, target) {
    const startX = source.x + source.width;
    const endX = target.x;
    const sourceY = source.centerY;
    const targetY = target.centerY;
    const controlOffset = Math.max(70, (endX - startX) * 0.48);
    return `M ${startX} ${sourceY} C ${startX + controlOffset} ${sourceY}, ${endX - controlOffset} ${targetY}, ${endX} ${targetY}`;
}


function getLinkColour(group) {
    switch (group) {
        case "Interpretation status": return "#5f9fc5";
        case "Value availability": return "#70a58a";
        case "Confidence": return "#a28ac1";
        case "Clarification": return "#c49a61";
        case "Clarification text": return "#b98c8c";
        case "Data presence": return "#b3a36a";
        case "Validation finding": return "#c77979";
        default: return "#8f929d";
    }
}


function addColumnHeading(svg, x, y, label) {
    const heading = addText(svg, x, y, label, "analysis-column-heading");
    addTitle(heading, COLUMN_HEADING_TOOLTIPS[label] ?? label);
    heading.setAttribute("aria-label", `${label}. ${COLUMN_HEADING_TOOLTIPS[label] ?? ""}`);
    return heading;
}


function drawGroupContainer(svg, group, options = {}) {

    const interactive = Boolean(group.entityType && typeof options.onInspect === "function");
    const container = createSvgElement("g", {
        class: "analysis-group-container",
        ...(interactive ? {
            role: "button",
            tabindex: "0",
            "aria-pressed": "false",
            "aria-label": `${group.label}. ${group.tooltip ?? group.detail ?? ""} Select to inspect this group.`,
            "data-entity-type": group.entityType,
            "data-entity-id": group.entityId
        } : {})
    });
    const rectangle = createSvgElement("rect", {
        x: group.x,
        y: group.y,
        width: group.width,
        height: group.height,
        rx: 9,
        class: "analysis-node-group"
    });

    if (group.detail) addTitle(rectangle, group.detail);
    container.append(rectangle);

    const label = createSvgElement("text", {
        x: group.x + 12,
        y: group.y + group.headerHeight / 2 + 4,
        class: "analysis-node-group-label"
    });
    label.textContent = group.label;
    addTitle(label, group.tooltip ?? group.detail ?? group.label);
    container.append(label);

    if (interactive) {
        const select = event => {
            event?.stopPropagation?.();
            if (typeof group.selectionSide === "string" && typeof options.onSelect === "function") {
                options.onSelect(group.id, group.selectionSide, group.entityType, container, "group", {
                    groupSummary: group.tooltip ?? group.detail ?? ""
                });
            }
            else {
                options.onInspect(container, createSankeyEntitySelection(group.entityType, group.entityId, {
                    selectionKind: "group",
                    groupName: group.groupName ?? group.label,
                    groupSummary: group.tooltip ?? group.detail ?? ""
                }));
            }
        };
        container.addEventListener("click", select);
        container.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault?.();
            select(event);
        });
    }

    svg.append(container);
    return container;
}


function drawIssueGroupContainer(svg, group, onSelect) {
    const container = createSvgElement("g", {
        class: "analysis-node analysis-node-issue",
        role: "button",
        tabindex: 0,
        "aria-pressed": "false",
        "aria-label": `${group.entityType === "issueGroup" ? "Issue group" : "Underlying issue"}: ${group.label}. ${group.tooltip ?? ""} ${group.candidateCount ?? 0} member candidates and ${group.findingCount ?? 0} supporting findings. Select to inspect membership and evidence.`,
        "data-node-id": group.id,
        "data-node-side": "issue",
        "data-entity-type": group.entityType ?? "underlyingIssue",
        "data-entity-id": group.id
    });
    const rectangle = createSvgElement("rect", {
        x: group.x,
        y: group.y,
        width: group.width,
        height: group.height,
        rx: 9,
        class: "analysis-node-group analysis-issue-group-rect"
    });
    if (group.detail) addTitle(rectangle, group.detail);
    container.append(rectangle);

    const label = createSvgElement("text", {
        x: group.x + 12,
        y: group.y + group.headerHeight / 2 + 4,
        class: "analysis-node-group-label"
    });
    label.textContent = truncateNodeLabel(group.label, 52);
    addTitle(label, group.tooltip ?? group.detail ?? group.label);
    container.append(label);

    const count = createSvgElement("text", {
        x: group.x + group.width - 12,
        y: group.y + group.headerHeight / 2 + 4,
        "text-anchor": "end",
        class: "analysis-node-count"
    });
    count.textContent = group.entityType === "issueGroup"
        ? `${group.candidateCount ?? 0} candidates`
        : `${group.findingCount} findings`;
    addTitle(count, group.tooltip ?? group.detail ?? group.label);
    container.append(count);

    const select = event => {
        event?.stopPropagation?.();
        onSelect(group.id, "issue", group.entityType ?? "underlyingIssue", container, "group", {
            groupSummary: group.tooltip ?? group.detail ?? ""
        });
    };
    container.addEventListener("click", select);
    container.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault?.();
        select(event);
    });

    svg.append(container);
    return container;
}


const FINDING_ICON_STYLE = Object.freeze({
    disposition: Object.freeze({
        change: "#e2bf79",
        monitor: "#86b6d6",
        no_change: "#b7bac5"
    }),
    targetAsset: "#d5d7df"
});

const INTERVENTION_PRIORITY_COLOURS = Object.freeze({
    low: "#55a878",
    medium: "#d7a64a",
    high: "#d96b6b"
});

function addIconShape(icon, name, attributes) {
    const shape = createSvgElement(name, attributes);
    icon.append(shape);
    return shape;
}

/** Draw a compact, self-contained SVG symbol for a finding's metadata. */
function drawFindingIcon(parent, type, value, x, y, title, stroke) {
    const icon = createSvgElement("g", {
        class: `analysis-finding-icon analysis-finding-icon-${type}`,
        transform: `translate(${x} ${y}) scale(0.75)`,
        "data-icon-kind": type,
        "data-icon-value": value,
        "aria-hidden": "true"
    });
    addTitle(icon, title);

    const line = {
        fill: "none",
        stroke,
        "stroke-width": 1.8,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
    };

    if (type === "disposition") {
        if (value === "change") {
            addIconShape(icon, "path", { ...line, d: "M4 16.5 15.7 4.8a2.1 2.1 0 0 1 3 3L7 19.5 3.5 20.5Z" });
            addIconShape(icon, "path", { ...line, d: "m13.8 6.7 3.5 3.5M3.5 20.5l4.2-1" });
        } else if (value === "monitor") {
            addIconShape(icon, "path", { ...line, d: "M2 12c2.5-4.1 5.8-6.2 10-6.2S19.5 7.9 22 12c-2.5 4.1-5.8 6.2-10 6.2S4.5 16.1 2 12Z" });
            addIconShape(icon, "circle", { ...line, cx: 12, cy: 12, r: 3 });
        } else {
            addIconShape(icon, "circle", { ...line, cx: 12, cy: 12, r: 9 });
            addIconShape(icon, "path", { ...line, d: "M5.6 18.4 18.4 5.6" });
        }
    } else {
        switch (value) {
            case "schema":
                addIconShape(icon, "path", { ...line, d: "M10 3.5C7 3.5 7 5.5 7 8v1c0 2-1 3-3 3 2 0 3 1 3 3v1c0 2.5 0 4.5 3 4.5M14 3.5c3 0 3 2 3 4.5v1c0 2 1 3 3 3-2 0-3 1-3 3v1c0 2.5 0 4.5-3 4.5" });
                break;
            case "semantics":
                addIconShape(icon, "path", { ...line, d: "M11.5 4.2c-1.3-2-4.3-1.5-4.8 1-2.7-.2-4.1 2.9-2.5 4.8-2.1 1.9-1.1 5.1 1.5 5.5-.2 2.7 2.7 4.3 4.8 2.7 1.2 2.1 3.1 2.1 3.1-.2V6.5c0-1.3-.8-2.1-2.1-2.3ZM12.5 4.2c1.3-2 4.3-1.5 4.8 1 2.7-.2 4.1 2.9 2.5 4.8 2.1 1.9 1.1 5.1-1.5 5.5.2 2.7-2.7 4.3-4.8 2.7-1.2 2.1-3.1 2.1-3.1-.2V6.5c0-1.3.8-2.1 2.1-2.3Z" });
                addIconShape(icon, "path", { ...line, d: "M8 8.5h2M7 12h3M8 15.5h2M14 8.5h2M14 12h3M14 15.5h2" });
                break;
            case "guidance":
                addIconShape(icon, "path", { ...line, d: "m2.5 7 5.5-2 8 2 5.5-2v12l-5.5 2-8-2-5.5 2Z M8 5v12M16 7v12" });
                addIconShape(icon, "path", { ...line, d: "M12 4.5c-2.2 0-3.8 1.6-3.8 3.7 0 2.8 3.8 6.5 3.8 6.5s3.8-3.7 3.8-6.5c0-2.1-1.6-3.7-3.8-3.7Z" });
                addIconShape(icon, "circle", { ...line, cx: 12, cy: 8.2, r: 1.1 });
                break;
            case "ontology":
                addIconShape(icon, "circle", { ...line, cx: 12, cy: 12, r: 9.5 });
                addIconShape(icon, "path", { ...line, d: "M2.8 12h18.4M12 2.5c-3 2.8-4.3 6-4.3 9.5s1.3 6.7 4.3 9.5M12 2.5c3 2.8 4.3 6 4.3 9.5s-1.3 6.7-4.3 9.5M4.8 7h14.4M4.8 17h14.4" });
                break;
            case "examples":
                addIconShape(icon, "path", { ...line, d: "M6 2.8h9l4 4v14.4H6Z M15 2.8v4h4M9 11h7M9 14.5h7M9 18h7" });
                break;
            case "model_configuration":
                addIconShape(icon, "path", { ...line, d: "M9 2.8h6l.8 2.5 2.2.9 2.3-1 3 5.2-1.8 1.9v2.4l1.8 1.9-3 5.2-2.3-1-2.2.9-.8 2.5H9l-.8-2.5-2.2-.9-2.3 1-3-5.2 1.8-1.9v-2.4L.7 10.4l3-5.2 2.3 1 2.2-.9Z" });
                addIconShape(icon, "circle", { ...line, cx: 12, cy: 12, r: 3.3 });
                addIconShape(icon, "text", { x: 12, y: 13.4, "text-anchor": "middle", fill: stroke, stroke: "none", "font-size": 4.2, "font-weight": "bold" }).textContent = "LLM";
                break;
            case "multiple":
                [6, 12, 18].forEach(cx => addIconShape(icon, "circle", { ...line, cx, cy: 12, r: 1.25 }));
                break;
            case "none":
                addIconShape(icon, "circle", { ...line, cx: 12, cy: 12, r: 8.5 });
                addIconShape(icon, "path", { ...line, d: "M5.5 18.5 18.5 5.5M8 3.5h8" });
                break;
            case "unknown":
            default:
                addIconShape(icon, "text", { x: 12, y: 18, "text-anchor": "middle", fill: stroke, stroke: "none", "font-size": 18, "font-weight": "normal" }).textContent = "?";
                break;
        }
    }

    parent.append(icon);
    return icon;
}

function drawFindingMetadataIcons(parent, node, x, y) {
    const disposition = node.disposition ?? "monitor";
    const targetAssetType = node.targetAssetType ?? "unknown";
    const dispositionColour = FINDING_ICON_STYLE.disposition[disposition] ?? "#b7bac5";
    drawFindingIcon(
        parent,
        "disposition",
        disposition,
        x,
        y,
        `Disposition: ${disposition}`,
        dispositionColour
    );
    drawFindingIcon(
        parent,
        "target-asset",
        targetAssetType,
        x + 21,
        y,
        `Target asset: ${targetAssetType}`,
        FINDING_ICON_STYLE.targetAsset
    );
}

function drawNode(svg, node, options = {}) {

    const sideLabel = options.entityType === "validationEvidenceGroup"
        ? "Validation evidence group"
        : options.entityType === "interventionProposal"
            ? "Intervention proposal"
            : options.entityType === "patternOutcome"
                ? "Pattern outcome"
                : options.side === "property"
                    ? "Interpretation property"
                    : options.side === "outcome"
                        ? "Observed outcome"
                        : options.side === "finding"
                            ? "Execution-level finding"
                            : options.side === "issue"
                                ? "Underlying issue"
                                : options.side === "pattern-outcome"
                                    ? "Pattern outcome"
                                    : "Potential intervention";
    const isFindingOrIntervention = options.side === "finding" || options.side === "intervention";
    const interventionPriority = options.side === "intervention"
        ? String(node.priority ?? "medium").trim().toLowerCase()
        : null;
    const metadataDescription = isFindingOrIntervention
        ? ` Disposition: ${node.disposition ?? "monitor"}. Target asset: ${node.targetAssetType ?? "unknown"}.${options.side === "intervention" ? ` Priority: ${interventionPriority ?? "unknown"}.` : ""}`
        : "";
    const group = createSvgElement("g", {
        class: `analysis-node analysis-node-${options.kind ?? "default"}`,
        role: "button",
        tabindex: 0,
        "aria-pressed": "false",
        "aria-label": `${sideLabel}: ${node.label}.${metadataDescription} Select to highlight connected relationships.`,
        "data-node-id": node.id,
        "data-node-side": options.side,
        "data-entity-type": options.entityType ?? options.side,
        "data-entity-id": node.id,
        ...(isFindingOrIntervention ? {
            "data-disposition": node.disposition ?? "monitor",
            "data-target-asset-type": node.targetAssetType ?? "unknown"
        } : {}),
        ...(options.side === "intervention" ? {
            "data-priority": interventionPriority ?? "unknown"
        } : {})
    });
    const rectangle = createSvgElement("rect", {
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        rx: 7,
        class: "analysis-node-rect"
    });

    if (node.detail) addTitle(group, node.detail);
    group.append(rectangle);

    // Intervention priority is shown as matching left/right edge accents so
    // urgency is visible without changing the card fill or its selection state.
    if (options.side === "intervention") {
        const priorityColour = INTERVENTION_PRIORITY_COLOURS[interventionPriority] ?? "#858995";
        const accentWidth = 5;
        const accentInset = 2;
        const accentY = node.y + accentInset;
        const accentHeight = Math.max(0, node.height - accentInset * 2);
        for (const [edge, accentX] of [
            ["left", node.x + accentInset],
            ["right", node.x + node.width - accentWidth - accentInset]
        ]) {
            const accent = createSvgElement("rect", {
                x: accentX,
                y: accentY,
                width: accentWidth,
                height: accentHeight,
                rx: 2.5,
                fill: priorityColour,
                class: `analysis-intervention-priority-accent analysis-intervention-priority-${interventionPriority} analysis-intervention-priority-${edge}`,
                "data-priority-edge": edge,
                "data-priority": interventionPriority ?? "unknown",
                "pointer-events": "none",
                "aria-hidden": "true"
            });
            addTitle(accent, `Priority: ${interventionPriority || "unknown"}`);
            group.append(accent);
        }
    }

    if (["finding", "intervention"].includes(options.side)) {
        drawFindingMetadataIcons(
            group,
            node,
            node.x + 8,
            node.y + (node.height - 18) / 2
        );
    }

    const label = createSvgElement("text", {
        x: node.x + (["finding", "intervention"].includes(options.side) ? 56 : 10),
        y: node.y + node.height / 2 + 4,
        class: ["finding", "intervention"].includes(options.side)
            ? "analysis-node-label analysis-node-label-finding"
            : "analysis-node-label"
    });
    label.textContent = node.label;
    group.append(label);

    if (node.count !== undefined) {
        const count = createSvgElement("text", {
            x: node.x + node.width - 10,
            y: node.y + node.height / 2 + 4,
            "text-anchor": "end",
            class: "analysis-node-count"
        });
        count.textContent = String(node.count);
        group.append(count);
    }

    if (typeof options.onSelect === "function") {
        const select = event => {
            event?.stopPropagation?.();
            options.onSelect(node.id, options.side, options.entityType ?? options.side, group);
        };
        group.addEventListener("click", select);
        group.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault?.();
            select(event);
        });
    }

    svg.append(group);
    return group;

}


function truncateNodeLabel(value, maximumCharacters = 69) {
    const label = String(value ?? "");
    return label.length > maximumCharacters
        ? `${label.slice(0, maximumCharacters - 1).trimEnd()}…`
        : label;
}


function layoutRightNodes(model) {
    const rows = [];
    const groupRows = [];
    const nodePositions = new Map();
    // The analysis model supplies findings in the chosen category order.
    // Preserve that order here rather than duplicating category policy in
    // the renderer.
    const groups = [...new Set((model.findings ?? []).map(node => node.group))];
    let y = LAYOUT.startY;

    for (const groupName of groups) {
        const children = model.findings.filter(item => item.group === groupName);
        const childCount = children.length;
        const childrenHeight = childCount * LAYOUT.nodeMinHeight +
            Math.max(0, childCount - 1) * LAYOUT.groupChildGap;
        const groupHeight = LAYOUT.groupHeaderHeight +
            LAYOUT.groupChildTopGap + childrenHeight + LAYOUT.groupChildBottomGap;

        groupRows.push({
            kind: "group",
            entityType: "findingCategoryGroup",
            entityId: `finding-category:${encodeURIComponent(groupName)}`,
            groupName,
            label: groupName,
            tooltip: buildFindingCategoryTooltip(groupName, children),
            detail: `${childCount} grouped finding type(s)`,
            x: LAYOUT.rightX,
            y,
            width: LAYOUT.rightWidth,
            height: groupHeight,
            headerHeight: LAYOUT.groupHeaderHeight
        });

        let childY = y + LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap;
        for (const node of children) {
            const position = {
                id: node.id,
                x: LAYOUT.rightX + LAYOUT.groupInsetX,
                y: childY,
                width: LAYOUT.rightWidth - 2 * LAYOUT.groupInsetX,
                height: LAYOUT.nodeMinHeight,
                centerY: childY + LAYOUT.nodeMinHeight / 2,
                label: truncateNodeLabel(node.label),
                count: node.count,
                disposition: node.disposition ?? "monitor",
                targetAssetType: node.targetAssetType ?? "unknown",
                detail: [
                    `${node.group}: ${node.label}`,
                    `${node.count} execution-level finding(s)`,
                    `Target asset: ${node.targetAssetType ?? "unknown"}`,
                    `Disposition: ${node.disposition ?? "unspecified"}`,
                    ...node.instances.slice(0, 4).map(instance =>
                        [
                            instance.issueTitle,
                            instance.description,
                            instance.recommendation,
                            instance.evidenceText,
                            `Target asset: ${instance.targetAssetType ?? node.targetAssetType ?? "unknown"}`,
                            `Disposition: ${instance.disposition ?? node.disposition ?? "unspecified"}`
                        ].filter(Boolean).join("\n")
                    )
                ].filter(Boolean).join("\n\n")
            };
            rows.push({ kind: "node", ...position });
            nodePositions.set(node.id, position);
            childY += LAYOUT.nodeMinHeight + LAYOUT.groupChildGap;
        }

        y += groupHeight + LAYOUT.groupGap;
    }

    return { rows, groupRows, nodePositions, height: y + 24 };
}


function layoutIssueNodes(model) {
    const interventionRows = [];
    const patternOutcomeRows = [];
    const groupRows = [];
    const nodePositions = new Map();
    const issueLinkAnchorPositions = new Map();
    let y = LAYOUT.startY;
    let patternOutcomeGroup = null;

    const patternOutcomeGroups = model.patternOutcomeGroups ?? [];
    if (patternOutcomeGroups.length > 0) {
        const childCount = patternOutcomeGroups.length;
        const childrenHeight = childCount * LAYOUT.nodeMinHeight + Math.max(0, childCount - 1) * LAYOUT.groupChildGap;
        const groupHeight = LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap + childrenHeight + LAYOUT.groupChildBottomGap;
        patternOutcomeGroup = {
            entityType: "findingAccountingGroup",
            entityId: "finding-accounting-group",
            label: "Finding accounting",
            tooltip: buildFindingAccountingTooltip(patternOutcomeGroups),
            detail: [
                "Every distinct finding pattern receives exactly one synthesis outcome.",
                ...patternOutcomeGroups.map(item => `${item.label}: ${item.patternCount} pattern(s), ${item.findingCount} execution-level finding(s)`)
            ].join("\n"),
            x: LAYOUT.issueX, y, width: LAYOUT.issueWidth, height: groupHeight, headerHeight: LAYOUT.groupHeaderHeight
        };
        let childY = y + LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap;
        for (const outcome of patternOutcomeGroups) {
            const detail = [
                `Synthesis outcome: ${outcome.label}`,
                `${outcome.patternCount} distinct finding pattern(s)`,
                `${outcome.findingCount} execution-level finding(s)`,
                `${outcome.executionCount} execution(s)`,
                ...((outcome.records ?? []).slice(0, 8).map(record => `[${record.category}] ${record.patternTitle}: ${record.rationale}`))
            ].filter(Boolean).join("\n\n");
            const position = {
                id: outcome.id,
                x: LAYOUT.issueX + LAYOUT.groupInsetX,
                y: childY,
                width: LAYOUT.issueWidth - 2 * LAYOUT.groupInsetX,
                height: LAYOUT.nodeMinHeight,
                centerY: childY + LAYOUT.nodeMinHeight / 2,
                label: outcome.label,
                count: outcome.findingCount,
                detail,
                patternCount: outcome.patternCount
            };
            patternOutcomeRows.push(position);
            nodePositions.set(outcome.id, position);
            childY += LAYOUT.nodeMinHeight + LAYOUT.groupChildGap;
        }
        y += groupHeight + LAYOUT.groupGap;
    }

    for (const issue of model.issueGroups ?? []) {
        const children = issue.interventions ?? [];
        const childCount = children.length;
        const childrenHeight = childCount * LAYOUT.nodeMinHeight +
            Math.max(0, childCount - 1) * LAYOUT.groupChildGap;
        const groupHeight = LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap +
            childrenHeight + LAYOUT.groupChildBottomGap;
        const headerCenterY = y + LAYOUT.groupHeaderHeight / 2;

        groupRows.push({
            kind: "issue-group",
            id: issue.id,
            entityType: issue.entityType ?? "underlyingIssue",
            label: issue.label,
            detail: [
                issue.detail,
                issue.description,
                `Categories: ${(issue.categories ?? []).join(", ") || "unspecified"}`,
                `${issue.candidateCount ?? 0} member candidate(s)`,
                `${issue.findingCount ?? 0} supporting source finding(s)`,
                `${issue.executionCount ?? 0} supporting execution(s)`
            ].filter(Boolean).join("\n\n"),
            tooltip: buildIssueGroupTooltip(issue),
            candidateCount: issue.candidateCount ?? 0,
            findingCount: issue.findingCount ?? 0,
            x: LAYOUT.issueX,
            y,
            width: LAYOUT.issueWidth,
            height: groupHeight,
            headerHeight: LAYOUT.groupHeaderHeight,
            centerY: headerCenterY
        });
        nodePositions.set(issue.id, {
            id: issue.id,
            x: LAYOUT.issueX,
            y,
            width: LAYOUT.issueWidth,
            height: LAYOUT.groupHeaderHeight,
            centerY: headerCenterY,
            label: issue.label,
            detail: issue.detail ?? issue.description
        });

        let childY = y + LAYOUT.groupHeaderHeight + LAYOUT.groupChildTopGap;
        for (const intervention of children) {
            const position = {
                id: intervention.id,
                entityType: intervention.entityType ?? "intervention",
                entityId: intervention.interventionProposalId ?? intervention.id,
                parentIssueId: issue.id,
                parentIssueGroupId: issue.entityType === "issueGroup" ? issue.id : null,
                candidateId: intervention.candidateId ?? null,
                x: LAYOUT.issueX + LAYOUT.groupInsetX,
                y: childY,
                width: LAYOUT.issueWidth - 2 * LAYOUT.groupInsetX,
                height: LAYOUT.nodeMinHeight,
                centerY: childY + LAYOUT.nodeMinHeight / 2,
                label: truncateNodeLabel(intervention.title, 69),
                disposition: intervention.disposition,
                targetAssetType: intervention.targetAssetType,
                priority: intervention.priority ?? "medium",
                detail: [
                    `Intervention: ${intervention.title}`,
                    intervention.description,
                    `Target asset: ${intervention.targetAssetType}`,
                    `Disposition: ${intervention.disposition}`,
                    `Priority: ${intervention.priority}`,
                    intervention.confidence === null ? "" : `Synthesis confidence: ${intervention.confidence}`
                ].filter(Boolean).join("\n")
            };
            interventionRows.push(position);
            nodePositions.set(intervention.id, position);
            childY += LAYOUT.nodeMinHeight + LAYOUT.groupChildGap;
        }

        // Finding -> IssueGroup links represent evidence supporting the group
        // (and therefore its member Candidate), not any one intervention.
        // Keep the endpoint on the IssueGroup header; intervention proposals
        // are displayed as contained children but have no individual pattern
        // provenance unless an explicit proposal-to-pattern association exists.
        issueLinkAnchorPositions.set(issue.id, {
            x: LAYOUT.issueX,
            y,
            width: LAYOUT.issueWidth,
            height: LAYOUT.groupHeaderHeight,
            centerY: headerCenterY,
            label: issue.label,
            detail: issue.detail ?? issue.description
        });

        y += groupHeight + LAYOUT.groupGap;
    }

    return { patternOutcomeGroup, patternOutcomeRows, interventionRows, groupRows, nodePositions, issueLinkAnchorPositions, height: y + 24 };
}


function getFindingLinkColour(category) {
    switch (category) {
        case "interpretive": return "#5f9fc5";
        case "semantic": return "#a28ac1";
        case "structural": return "#c49a61";
        case "relationship": return "#70a58a";
        case "representation": return "#b98c8c";
        case "ontological": return "#b3a36a";
        case "validation": return "#c77979";
        case "property_type": return "#8b9eae";
        case "guidance_gap": return "#8caa83";
        default: return "#9b91ae";
    }
}


/**
 * Render the four-layer interpretation analysis view.
 * Flow widths represent occurrence counts for property/outcome,
 * outcome/finding and finding/underlying-issue relationships.
 */
export function renderObservedOutcomeSankey(container, model, options = {}) {
    if (!container) throw new TypeError("An SVG host container is required.");
    if (!model || !Array.isArray(model.links)) {
        throw new TypeError("A valid analysis view model is required.");
    }

    const onInspect = typeof options.onInspect === "function" ? options.onInspect : null;
    const findings = Array.isArray(model.findings) ? model.findings : [];
    const findingLinks = Array.isArray(model.findingLinks) ? model.findingLinks : [];
    const issueLinks = Array.isArray(model.issueLinks) ? model.issueLinks : [];
    const issueInterventionLinks = Array.isArray(model.issueInterventionLinks) ? model.issueInterventionLinks : [];
    const patternOutcomeLinks = Array.isArray(model.patternOutcomeLinks) ? model.patternOutcomeLinks : [];
    const issueGroups = Array.isArray(model.issueGroups) ? model.issueGroups : [];
    container.replaceChildren();

    const left = layoutLeftNodes(model);
    const middle = layoutMiddleNodes(model);
    const right = layoutRightNodes({ ...model, findings });
    const issues = layoutIssueNodes({ ...model, issueGroups });
    const height = Math.max(430, left.height, middle.height, right.height, issues.height);

    const svg = createSvgElement("svg", {
        viewBox: `0 0 ${LAYOUT.width} ${height}`,
        role: "group",
        "aria-label": `Interactive interpretation analysis for ${model.schema.name} version ${model.schema.version}`,
        class: "analysis-sankey-svg",
        preserveAspectRatio: "xMinYMin meet"
    });

    addColumnHeading(svg, LAYOUT.leftX, LAYOUT.columnHeaderY, "PROPERTIES");
    const schemaVersionLabel = model.schema.version === null || model.schema.version === undefined || model.schema.version === ""
        ? model.schema.rootObjectName
        : `${model.schema.rootObjectName} v${model.schema.version}`;
    addText(svg, LAYOUT.leftX, 50, schemaVersionLabel, "analysis-root-object-label");
    addColumnHeading(svg, LAYOUT.middleX, LAYOUT.columnHeaderY, "OUTCOMES");
    addColumnHeading(svg, LAYOUT.rightX, LAYOUT.columnHeaderY, "FINDINGS");
    addColumnHeading(svg, LAYOUT.issueX, LAYOUT.columnHeaderY, "INTERVENTIONS");

    if (findings.length === 0) {
        const assessmentCount = Number(model.totals?.assessmentCount) || 0;
        const hasAssessments = assessmentCount > 0;
        const placeholder = createSvgElement("rect", {
            x: LAYOUT.rightX,
            y: LAYOUT.startY,
            width: LAYOUT.rightWidth,
            height: 132,
            rx: 9,
            class: "analysis-future-panel"
        });
        addTitle(
            placeholder,
            hasAssessments
                ? `${assessmentCount} completed execution assessment(s) produced no findings.`
                : "Generate findings to populate this layer from the saved execution evidence."
        );
        svg.append(placeholder);
        addText(
            svg,
            LAYOUT.rightX + 14,
            LAYOUT.startY + 36,
            hasAssessments ? "No findings identified" : "No findings yet",
            "analysis-future-title"
        );
        addText(
            svg,
            LAYOUT.rightX + 14,
            LAYOUT.startY + 60,
            hasAssessments ? `${assessmentCount} completed assessment(s)` : "Select Run Findings Analysis",
            "analysis-future-text"
        );
        addText(
            svg,
            LAYOUT.rightX + 14,
            LAYOUT.startY + 80,
            hasAssessments ? "returned no findings" : "to inspect saved executions",
            "analysis-future-text"
        );
    }

    if (findings.length > 0 && issueGroups.length === 0 && issues.patternOutcomeRows.length === 0) {
        const placeholder = createSvgElement("rect", {
            x: LAYOUT.issueX,
            y: LAYOUT.startY,
            width: LAYOUT.issueWidth,
            height: 132,
            rx: 9,
            class: "analysis-future-panel"
        });
        addTitle(
            placeholder,
            model.hasCompletedGroupingRun
                ? "The latest completed grouping run did not produce any conflict-free IssueGroups."
                : "Run Intervention Analysis to establish candidates and authoritative IssueGroups."
        );
        svg.append(placeholder);
        addText(
            svg,
            LAYOUT.issueX + 14,
            LAYOUT.startY + 36,
            model.hasCompletedGroupingRun ? "No authoritative IssueGroups" : "No IssueGroups yet",
            "analysis-future-title"
        );
        addText(
            svg,
            LAYOUT.issueX + 14,
            LAYOUT.startY + 60,
            model.hasCompletedGroupingRun ? "Grouping completed" : "Select Run Intervention Analysis",
            "analysis-future-text"
        );
        addText(
            svg,
            LAYOUT.issueX + 14,
            LAYOUT.startY + 80,
            model.hasCompletedGroupingRun ? "No authoritative IssueGroups" : "Run Intervention Analysis",
            "analysis-future-text"
        );
    }

    // SVG composition order: all group backgrounds, all flows, then
    // attribute/intervention nodes. This keeps the flow endpoints visible.
    for (const group of [...left.groupRows, ...middle.groupRows, ...right.groupRows]) {
        drawGroupContainer(svg, group, {
            onInspect: selectGroupElement,
            onSelect: selectNode
        });
    }

    const nodeElements = [];
    let selection = null;
    let activeInspectionElement = null;

    function setInspectionSelection(element, nextSelection, toggle = false) {
        if (!onInspect) return;
        const isSameElement = Boolean(element && activeInspectionElement === element);
        if (!nextSelection || (toggle && isSameElement)) {
            activeInspectionElement?.classList?.remove?.("is-inspection-selected");
            activeInspectionElement?.setAttribute?.("aria-pressed", "false");
            activeInspectionElement = null;
            onInspect(null);
            return;
        }
        activeInspectionElement?.classList?.remove?.("is-inspection-selected");
        activeInspectionElement?.setAttribute?.("aria-pressed", "false");
        activeInspectionElement = element;
        activeInspectionElement?.classList?.add?.("is-inspection-selected");
        activeInspectionElement?.setAttribute?.("aria-pressed", "true");
        onInspect(nextSelection);
    }

    function selectGroupElement(element, entitySelection) {
        selection = null;
        applySelection();
        setInspectionSelection(element, entitySelection, true);
    }

    function makeRelationshipInteractive(path, link, relationshipType, sourceEntityType, targetEntityType, label) {
        if (!onInspect) return;
        const entityId = link.id ?? `${link.sourceId}->${link.targetId}`;
        path.setAttribute("role", "button");
        path.setAttribute("tabindex", "0");
        path.setAttribute("data-entity-type", "relationship");
        path.setAttribute("data-entity-id", entityId);
        path.setAttribute("data-relationship-type", relationshipType);
        path.setAttribute("aria-label", `${label}. ${link.count ?? 0} associated record(s). Select to inspect this relationship.`);
        const inspect = event => {
            event?.stopPropagation?.();
            selection = null;
            applySelection();
            setInspectionSelection(path, createSankeyEntitySelection("relationship", entityId, {
                selectionKind: "relationship",
                relationshipType,
                sourceId: link.sourceId,
                targetId: link.targetId,
                sourceEntityType,
                targetEntityType,
                label,
                relationship: { ...link }
            }), true);
        };
        path.addEventListener("click", inspect);
        path.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault?.();
            inspect(event);
        });
    }

    if (issues.patternOutcomeGroup) {
        drawGroupContainer(svg, issues.patternOutcomeGroup, { onInspect: selectGroupElement });
    }
    for (const group of issues.groupRows) {
        const element = drawIssueGroupContainer(svg, group, selectNode);
        nodeElements.push({ element, node: group, side: "issue", kind: "issue" });
    }

    const maximumOutcomeCount = Math.max(1, ...model.links.map(link => link.count));
    const maximumFindingCount = Math.max(1, ...findingLinks.map(link => link.count));
    const maxStrokeWidth = 18;
    const linkElements = [];
    const findingLinkElements = [];

    for (let index = 0; index < model.links.length; index++) {
        const link = model.links[index];
        const source = left.nodePositions.get(link.sourceId);
        const target = middle.nodePositions.get(link.targetId);
        if (!source || !target) continue;

        const baseStrokeWidth = Math.max(1.5, (link.count / maximumOutcomeCount) * maxStrokeWidth);
        const path = createSvgElement("path", {
            d: createLinkPath(source, target),
            fill: "none",
            stroke: getLinkColour(link.group),
            "stroke-width": baseStrokeWidth,
            "stroke-opacity": 0.52,
            class: "analysis-sankey-link analysis-sankey-link-outcome",
            "data-link-index": index
        });
        addTitle(path, `${source.label} → ${target.label}: ${link.count} recorded outcome occurrence(s)`);
        svg.append(path);
        makeRelationshipInteractive(path, link, "propertyOutcome", "schemaProperty", "observedOutcome", `${source.label} → ${target.label}`);
        linkElements.push({ path, index, baseStrokeWidth });
    }

    for (let index = 0; index < findingLinks.length; index++) {
        const link = findingLinks[index];
        const source = middle.nodePositions.get(link.sourceId);
        const target = right.nodePositions.get(link.targetId);
        if (!source || !target) continue;

        const baseStrokeWidth = Math.max(1.5, (link.count / maximumFindingCount) * maxStrokeWidth);
        const path = createSvgElement("path", {
            d: createLinkPath(source, target),
            fill: "none",
            stroke: getFindingLinkColour(link.category),
            "stroke-width": baseStrokeWidth,
            "stroke-opacity": 0.58,
            class: "analysis-sankey-link analysis-sankey-link-finding",
            "data-finding-link-index": index
        });
        addTitle(path, `${source.label} → ${target.label}: ${link.count} finding association(s)`);
        svg.append(path);
        makeRelationshipInteractive(path, link, "outcomeFinding", "observedOutcome", "finding", `${source.label} → ${target.label}`);
        findingLinkElements.push({ path, index, baseStrokeWidth });
    }

    const patternOutcomeLinkElements = [];
    const maximumPatternOutcomeCount = Math.max(1, ...patternOutcomeLinks.map(link => link.count));
    for (let index = 0; index < patternOutcomeLinks.length; index++) {
        const link = patternOutcomeLinks[index];
        const source = right.nodePositions.get(link.sourceId);
        const target = issues.nodePositions.get(link.targetId);
        if (!source || !target) continue;
        const baseStrokeWidth = Math.max(1.5, (link.count / maximumPatternOutcomeCount) * maxStrokeWidth);
        const path = createSvgElement("path", {
            d: createLinkPath(source, target),
            fill: "none",
            stroke: "#91a9b8",
            "stroke-width": baseStrokeWidth,
            "stroke-opacity": 0.62,
            class: "analysis-sankey-link analysis-sankey-link-accounting",
            "data-pattern-outcome-link-index": index
        });
        addTitle(path, `${source.label} → ${target.label}: ${link.count} execution-level finding(s)`);
        svg.append(path);
        makeRelationshipInteractive(path, link, "findingPatternOutcome", "finding", "patternOutcome", `${source.label} → ${target.label}`);
        patternOutcomeLinkElements.push({ path, index, baseStrokeWidth });
    }

    const issueLinkElements = [];
    const maximumIssueCount = Math.max(1, ...issueLinks.map(link => link.count));
    for (let index = 0; index < issueLinks.length; index++) {
        const link = issueLinks[index];
        const source = right.nodePositions.get(link.sourceId);
        const target = issues.issueLinkAnchorPositions.get(link.targetId) ?? issues.nodePositions.get(link.targetId);
        if (!source || !target) continue;
        const sourceFinding = findings.find(item => item.id === link.sourceId);
        const baseStrokeWidth = Math.max(1.5, (link.count / maximumIssueCount) * maxStrokeWidth);
        const path = createSvgElement("path", {
            d: createLinkPath(source, target),
            fill: "none",
            stroke: getFindingLinkColour(sourceFinding?.category),
            "stroke-width": baseStrokeWidth,
            "stroke-opacity": 0.62,
            class: "analysis-sankey-link analysis-sankey-link-issue",
            "data-issue-link-index": index
        });
        addTitle(path, `${source.label} → ${target.label}: ${link.count} supporting finding(s)`);
        svg.append(path);
        makeRelationshipInteractive(
            path,
            link,
            link.relationshipType ?? "findingUnderlyingIssue",
            "finding",
            link.targetEntityType ?? "underlyingIssue",
            `${source.label} → ${target.label}`
        );
        issueLinkElements.push({ path, index, baseStrokeWidth });
    }

    function applySelection() {
        const highlight = deriveSankeyHighlight(selection, model.links, findingLinks, issueLinks, issueInterventionLinks, patternOutcomeLinks);
        const activeIndexes = new Set(highlight.activeLinkIndexes);
        const activeFindingIndexes = new Set(highlight.activeFindingLinkIndexes ?? []);
        const connectedIds = new Set(highlight.connectedNodeIds);

        for (const item of linkElements) {
            const active = activeIndexes.has(item.index);
            item.path.setAttribute("class", !selection
                ? "analysis-sankey-link analysis-sankey-link-outcome"
                : active
                    ? "analysis-sankey-link analysis-sankey-link-outcome is-highlighted"
                    : "analysis-sankey-link analysis-sankey-link-outcome is-dimmed");
            item.path.setAttribute("stroke-opacity", !selection ? 0.52 : active ? 0.98 : 0.045);
            item.path.setAttribute("stroke-width", item.baseStrokeWidth * (selection && active ? 1.25 : 1));
        }

        for (const item of findingLinkElements) {
            const active = activeFindingIndexes.has(item.index);
            item.path.setAttribute("class", !selection
                ? "analysis-sankey-link analysis-sankey-link-finding"
                : active
                    ? "analysis-sankey-link analysis-sankey-link-finding is-highlighted"
                    : "analysis-sankey-link analysis-sankey-link-finding is-dimmed");
            item.path.setAttribute("stroke-opacity", !selection ? 0.58 : active ? 0.98 : 0.045);
            item.path.setAttribute("stroke-width", item.baseStrokeWidth * (selection && active ? 1.25 : 1));
        }

        const activeIssueIndexes = new Set(highlight.activeIssueLinkIndexes ?? []);
        for (const item of issueLinkElements) {
            const active = activeIssueIndexes.has(item.index);
            item.path.setAttribute("class", !selection
                ? "analysis-sankey-link analysis-sankey-link-issue"
                : active
                    ? "analysis-sankey-link analysis-sankey-link-issue is-highlighted"
                    : "analysis-sankey-link analysis-sankey-link-issue is-dimmed");
            item.path.setAttribute("stroke-opacity", !selection ? 0.62 : active ? 0.99 : 0.045);
            item.path.setAttribute("stroke-width", item.baseStrokeWidth * (selection && active ? 1.25 : 1));
        }

        const activePatternOutcomeIndexes = new Set(highlight.activePatternOutcomeLinkIndexes ?? []);
        for (const item of patternOutcomeLinkElements) {
            const active = activePatternOutcomeIndexes.has(item.index);
            item.path.setAttribute("class", !selection
                ? "analysis-sankey-link analysis-sankey-link-accounting"
                : active
                    ? "analysis-sankey-link analysis-sankey-link-accounting is-highlighted"
                    : "analysis-sankey-link analysis-sankey-link-accounting is-dimmed");
            item.path.setAttribute("stroke-opacity", !selection ? 0.62 : active ? 0.99 : 0.045);
            item.path.setAttribute("stroke-width", item.baseStrokeWidth * (selection && active ? 1.25 : 1));
        }

        for (const item of nodeElements) {
            const selected = selection?.nodeId === item.node.id && selection?.side === item.side;
            const connected = connectedIds.has(item.node.id) && item.side !== selection?.side;
            const className = [
                "analysis-node",
                `analysis-node-${item.kind}`,
                selected ? "is-selected" : "",
                connected ? "is-connected" : "",
                item.element === activeInspectionElement ? "is-inspection-selected" : "",
                selection && !selected && !connected ? "is-dimmed" : ""
            ].filter(Boolean).join(" ");
            item.element.setAttribute("class", className);
            item.element.setAttribute("aria-pressed", selected ? "true" : "false");
        }
    }

    function selectNode(nodeId, side, entityType, element, selectionKind = "node", selectionDetails = {}) {
        selection = toggleSankeyNodeSelection(selection, nodeId, side);
        applySelection();
        setInspectionSelection(
            element,
            selection ? createSankeyEntitySelection(entityType, nodeId, {
                selectionKind,
                side,
                ...selectionDetails
            }) : null
        );
    }

    for (const row of left.rows) {
        const element = drawNode(svg, row, {
            kind: "property",
            side: "property",
            entityType: row.entityType ?? "schemaProperty",
            onSelect: selectNode
        });
        nodeElements.push({ element, node: row, side: "property", kind: "property" });
    }

    for (const row of middle.rows) {
        const element = drawNode(svg, row, {
            kind: "outcome",
            side: "outcome",
            entityType: "observedOutcome",
            onSelect: selectNode
        });
        nodeElements.push({ element, node: row, side: "outcome", kind: "outcome" });
    }

    for (const row of right.rows) {
        const element = drawNode(svg, row, {
            kind: "finding",
            side: "finding",
            entityType: "finding",
            onSelect: selectNode
        });
        nodeElements.push({ element, node: row, side: "finding", kind: "finding" });
    }

    for (const row of issues.patternOutcomeRows) {
        const element = drawNode(svg, row, {
            kind: "pattern-outcome",
            side: "pattern-outcome",
            entityType: "patternOutcome",
            onSelect: selectNode
        });
        nodeElements.push({ element, node: row, side: "pattern-outcome", kind: "pattern-outcome" });
    }

    for (const row of issues.interventionRows) {
        const element = drawNode(svg, row, {
            kind: "intervention",
            side: "intervention",
            entityType: row.entityType ?? "intervention",
            onSelect: selectNode
        });
        nodeElements.push({ element, node: row, side: "intervention", kind: "intervention" });
    }

    // Clicking unused SVG canvas space clears the current relationship highlight.
    svg.addEventListener("click", event => {
        if (event.target !== svg || (!selection && !activeInspectionElement)) return;
        selection = null;
        applySelection();
        setInspectionSelection(null, null);
    });

    container.append(svg);

    return {
        width: LAYOUT.width,
        height,
        linkCount: model.links.length,
        findingLinkCount: findingLinks.length,
        issueLinkCount: issueLinks.length,
        patternOutcomeLinkCount: patternOutcomeLinks.length,
        patternOutcomeCount: issues.patternOutcomeRows.length,
        propertyCount: model.leaves.length,
        outcomeCount: model.middleNodes.length,
        findingCount: findings.length,
        underlyingIssueCount: issueGroups.length,
        interventionCount: issues.interventionRows.length,
        interactiveNodeCount: nodeElements.length
    };
}
