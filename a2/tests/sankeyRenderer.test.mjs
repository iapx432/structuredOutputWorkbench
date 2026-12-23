import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { buildObservedOutcomeModel } from "../js/analysis/analysisModel.js";
import { renderObservedOutcomeSankey } from "../js/analysis/sankeyRenderer.js";


class FakeSvgElement {
    constructor(name) {
        this.name = name;
        this.attributes = new Map();
        this.children = [];
        this.textContent = "";
        this.listeners = new Map();
    }

    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }

    dispatch(type, event = {}) {
        const payload = {
            type,
            target: event.target ?? this,
            key: event.key,
            preventDefault() {},
            stopPropagation() {},
            ...event
        };
        for (const listener of this.listeners.get(type) ?? []) listener(payload);
    }

    setAttribute(name, value) {
        this.attributes.set(name, String(value));
    }

    getAttribute(name) {
        return this.attributes.get(name) ?? null;
    }

    append(...elements) {
        this.children.push(...elements);
    }

    replaceChildren(...elements) {
        this.children = [...elements];
    }
}

function findGroupByLabel(svgElement, label) {
    return svgElement.children.find(element =>
        element.getAttribute("class") === "analysis-group-container" &&
        element.children.some(part => part.name === "text" && part.textContent === label)
    );
}

function titleText(element) {
    return element?.children.find(part => part.name === "title")?.textContent ?? "";
}


globalThis.document = {
    createElementNS(_namespace, name) {
        return new FakeSvgElement(name);
    }
};

const schemaUrl = new URL(
    "../js/assets/schemas/journey-interpreter.v2.schema.json",
    import.meta.url
);
const schema = JSON.parse(await readFile(fileURLToPath(schemaUrl), "utf8"));
const output = {
    locationName: {
        value: "29 Alice Grove",
        confidence: 0.9,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    }
};

const locationMeaning = "The name, address or geographical description of the location relevant to the user's question.";
const model = buildObservedOutcomeModel(schema, [{
    executionId: "render-test-1",
    normalisedResultJson: JSON.stringify(output),
    validationFindings: []
}], { locationName: locationMeaning });

const host = new FakeSvgElement("div");
const summary = renderObservedOutcomeSankey(host, model);

assert.equal(host.children.length, 1);
assert.equal(host.children[0].name, "svg");
assert.equal(summary.width, 2030);
assert.ok(summary.height > 0);
assert.ok(summary.linkCount > 0);
assert.ok(host.children[0].children.some(child =>
    child.name === "path"
));
const initialSvgTexts = host.children[0].children.filter(child => child.name === "text");
const initialColumnHeadings = initialSvgTexts
    .filter(child => child.getAttribute("class") === "analysis-column-heading")
    .map(child => child.textContent);
assert.deepEqual(initialColumnHeadings, ["PROPERTIES", "OUTCOMES", "FINDINGS", "INTERVENTIONS"]);
const headingTooltips = Object.fromEntries(initialSvgTexts
    .filter(child => child.getAttribute("class") === "analysis-column-heading")
    .map(child => [child.textContent, titleText(child)]));
for (const heading of ["OUTCOMES", "FINDINGS", "INTERVENTIONS"]) {
    assert.ok(headingTooltips[heading].length > 80, `${heading} needs a useful first-time-user explanation.`);
}
assert.match(headingTooltips.OUTCOMES, /observations of model output/i);
assert.match(headingTooltips.FINDINGS, /target asset/i);
assert.match(headingTooltips.INTERVENTIONS, /not an automatic edit/i);
const schemaVersionLabel = initialSvgTexts.find(child => child.getAttribute("class") === "analysis-root-object-label");
assert.equal(schemaVersionLabel?.textContent, `${model.schema.rootObjectName} v${model.schema.version}`);
console.log("PASS: Sankey headings are concise and the schema root label includes its version.");
console.log("PASS: Sankey renderer creates the SVG property-to-outcome relationships.");

// Multiple links sharing a property or outcome must meet the node at its
// exact vertical midpoint. This deliberately allows their centre lines to
// overlap at the node boundary rather than distributing artificial ports.
const sharedNodeModel = {
    schema: { name: "Geometry Test", version: "1", rootObjectName: "Journey" },
    groups: [
        { id: "group:origin", label: "origin", typeLabel: "Object", description: "", children: [] },
        { id: "group:destination", label: "destination", typeLabel: "Object", description: "", children: [] }
    ],
    leaves: [],
    middleNodes: [
        { id: "outcome:resolved", group: "Status", label: "resolved", count: 2, detail: "" },
        { id: "outcome:ambiguous", group: "Status", label: "ambiguous", count: 1, detail: "" }
    ],
    links: [
        { sourceId: "group:origin", targetId: "outcome:resolved", group: "Interpretation status", count: 1 },
        { sourceId: "group:destination", targetId: "outcome:resolved", group: "Interpretation status", count: 1 },
        { sourceId: "group:origin", targetId: "outcome:ambiguous", group: "Interpretation status", count: 1 }
    ]
};

const sharedNodeHost = new FakeSvgElement("div");
renderObservedOutcomeSankey(sharedNodeHost, sharedNodeModel);
const sharedNodeSvg = sharedNodeHost.children[0];
const paths = sharedNodeSvg.children.filter(child => child.name === "path");
assert.equal(paths.length, 3);
const statusGroup = findGroupByLabel(sharedNodeSvg, "Status");
const statusGroupTooltip = titleText(statusGroup?.children.find(part => part.name === "text"));
assert.match(statusGroupTooltip, /observed outcome group/i);
assert.match(statusGroupTooltip, /3 recorded outcome occurrence\(s\)/i);
assert.match(statusGroupTooltip, /resolved: 2 occurrence\(s\).*origin, destination/s);
assert.match(statusGroupTooltip, /ambiguous/);

const pathEndpoints = paths.map(path => {
    const match = path.getAttribute("d").match(/^M\s+[-\d.]+\s+([-\d.]+)\s+C\s+[-\d.]+\s+[-\d.]+,\s+[-\d.]+\s+([-\d.]+),\s+[-\d.]+\s+([-\d.]+)$/);
    assert.ok(match, `Unexpected Sankey path geometry: ${path.getAttribute("d")}`);
    return { sourceY: Number(match[1]), controlTargetY: Number(match[2]), targetY: Number(match[3]) };
});

// Group title areas are used as group-level source positions in this fixture.
// Group containers are 42px high when they contain no child attributes.
assert.equal(pathEndpoints[0].sourceY, 78);
assert.equal(pathEndpoints[1].sourceY, 132);
assert.equal(pathEndpoints[2].sourceY, 78);
// The Status group contains two 34px attributes with 8px between them.
// Its first and second attribute centres are therefore 115px and 157px.
assert.equal(pathEndpoints[0].targetY, 115);
assert.equal(pathEndpoints[1].targetY, 115);
assert.equal(pathEndpoints[2].targetY, 157);
assert.equal(pathEndpoints[0].controlTargetY, 115);
assert.equal(pathEndpoints[1].controlTargetY, 115);
assert.equal(pathEndpoints[2].controlTargetY, 157);
console.log("PASS: Sankey links meet shared source and target nodes at their exact vertical centres.");

// The group containers must be behind the flows, and attribute boxes must
// be above them so flow paths do not obscure attribute labels.
const groupContainerIndices = sharedNodeSvg.children
    .map((child, index) => ({ child, index }))
    .filter(item => item.child.getAttribute("class") === "analysis-group-container")
    .map(item => item.index);
const pathIndices = sharedNodeSvg.children
    .map((child, index) => ({ child, index }))
    .filter(item => item.child.name === "path")
    .map(item => item.index);
const attributeIndices = sharedNodeSvg.children
    .map((child, index) => ({ child, index }))
    .filter(item => (item.child.getAttribute("class") ?? "").includes("analysis-node-property") ||
        (item.child.getAttribute("class") ?? "").includes("analysis-node-outcome"))
    .map(item => item.index);
assert.ok(groupContainerIndices.length > 0);
assert.ok(pathIndices.length > 0);
assert.ok(attributeIndices.length > 0);
assert.ok(Math.max(...groupContainerIndices) < Math.min(...pathIndices));
assert.ok(Math.max(...pathIndices) < Math.min(...attributeIndices));
console.log("PASS: SVG layers render group containers, then flows, then attribute boxes.");

// Group backgrounds enclose their child attribute boxes with a small inset.
const generatedSvg = host.children[0];
const locationGroup = generatedSvg.children.find(child =>
    child.getAttribute("class") === "analysis-group-container" &&
    child.children.some(part => part.name === "text" && part.textContent === "locationName")
);
assert.ok(locationGroup, "Expected a locationName group container.");
const groupRectangle = locationGroup.children.find(child => child.name === "rect");
const groupPopup = groupRectangle.children.find(child => child.name === "title");
assert.equal(groupPopup.textContent, `string | null\n${locationMeaning}`);
assert.doesNotMatch(groupPopup.textContent, /Nested members/);
assert.doesNotMatch(groupPopup.textContent, /Common structure returned/);
const groupLabel = locationGroup.children.find(child => child.name === "text");
const groupX = Number(groupRectangle.getAttribute("x"));
const groupY = Number(groupRectangle.getAttribute("y"));
const groupWidth = Number(groupRectangle.getAttribute("width"));
const groupHeight = Number(groupRectangle.getAttribute("height"));
assert.equal(groupRectangle.getAttribute("rx"), "9");
assert.equal(groupLabel.getAttribute("class"), "analysis-node-group-label");
assert.equal(titleText(groupLabel), groupPopup.textContent,
    "Hovering the visible property-group title should expose its semantic description.");
const childAttributes = generatedSvg.children.filter(child =>
    child.getAttribute("class") === "analysis-node analysis-node-property"
).filter(child => {
    const rectangle = child.children.find(part => part.name === "rect");
    const x = Number(rectangle.getAttribute("x"));
    const y = Number(rectangle.getAttribute("y"));
    return x > groupX && x < groupX + groupWidth && y > groupY && y < groupY + groupHeight;
});
assert.ok(childAttributes.length > 0, "Expected child property boxes inside the locationName group.");
for (const child of childAttributes) {
    const rectangle = child.children.find(part => part.name === "rect");
    const childX = Number(rectangle.getAttribute("x"));
    const childY = Number(rectangle.getAttribute("y"));
    const childWidth = Number(rectangle.getAttribute("width"));
    const childHeight = Number(rectangle.getAttribute("height"));
    assert.ok(childX > groupX);
    assert.ok(childY > groupY);
    assert.ok(childX + childWidth < groupX + groupWidth);
    assert.ok(childY + childHeight < groupY + groupHeight);
}
console.log("PASS: group backgrounds enclose child attribute boxes with an inset.");

// Verify the visual contrast is carried by fills rather than attribute strokes.
const htmlUrl = new URL("../index.html", import.meta.url);
const html = await readFile(fileURLToPath(htmlUrl), "utf8");
assert.match(html, /\.analysis-node-rect\s*\{[^}]*stroke:\s*none\s*;/s);
assert.match(html, /\.analysis-node-group-label\s*\{[^}]*fill:\s*#[0-9a-f]{6}[^}]*stroke:\s*none\s*;/is);
const groupFill = html.match(/\.analysis-node-group\s*\{[^}]*fill:\s*(#[0-9a-f]{6})/is)?.[1];
const attributeFill = html.match(/\.analysis-node-rect\s*\{[^}]*fill:\s*(#[0-9a-f]{6})/is)?.[1];
const groupTextFill = html.match(/\.analysis-node-group-label\s*\{[^}]*fill:\s*(#[0-9a-f]{6})/is)?.[1];
const luminance = hex => {
    const [r, g, b] = hex.slice(1).match(/../g).map(value => {
        const channel = parseInt(value, 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastRatio = (a, b) => {
    const values = [luminance(a), luminance(b)].sort((left, right) => right - left);
    return (values[0] + 0.05) / (values[1] + 0.05);
};
assert.ok(groupFill && attributeFill && groupTextFill);
assert.ok(luminance(groupFill) > luminance(attributeFill), "Group fill should be lighter than attribute fill.");
assert.ok(contrastRatio(groupFill, groupTextFill) >= 4.5, "Group title text should have readable dark-on-light contrast.");
console.log("PASS: group title styling uses dark text and lighter group fill; attribute boxes have no stroke.");

assert.match(html, /\.analysis-node\.is-selected \.analysis-node-rect\s*\{[^}]*fill:\s*#[0-9a-f]{6}/is);
assert.match(html, /\.analysis-node\.is-connected \.analysis-node-rect\s*\{[^}]*fill:\s*#[0-9a-f]{6}/is);
assert.match(html, /\.analysis-node\.is-dimmed\s*\{[^}]*opacity:/is);
assert.match(html, /\.analysis-sankey-link\s*\{[^}]*transition:/is);
console.log("PASS: interactive selection styles distinguish selected, connected and unrelated attributes.");


// Interactive selection highlights related links and counterpart attributes.
const interactiveModel = {
    schema: { name: "Journey", version: "2", rootObjectName: "Journey" },
    groups: [
        { id: "group:origin", label: "origin", typeLabel: "Object", description: "Origin", children: ["property:origin.name"] },
        { id: "group:destination", label: "destination", typeLabel: "Object", description: "Destination", children: ["property:destination.name"] }
    ],
    leaves: [
        { id: "property:origin.name", groupId: "group:origin", propertyPath: "origin.name", typeLabel: "string", description: "Origin name" },
        { id: "property:destination.name", groupId: "group:destination", propertyPath: "destination.name", typeLabel: "string", description: "Destination name" }
    ],
    middleNodes: [
        { id: "outcome:resolved", group: "Interpretation status", label: "resolved", count: 2, detail: "Resolved" },
        { id: "outcome:ambiguous", group: "Interpretation status", label: "ambiguous", count: 1, detail: "Ambiguous" },
        { id: "outcome:inferred", group: "Interpretation status", label: "inferred", count: 1, detail: "Inferred" }
    ],
    links: [
        { id: "link:origin-resolved", sourceId: "property:origin.name", targetId: "outcome:resolved", group: "Interpretation status", count: 2 },
        { id: "link:origin-ambiguous", sourceId: "property:origin.name", targetId: "outcome:ambiguous", group: "Interpretation status", count: 1 },
        { id: "link:destination-resolved", sourceId: "property:destination.name", targetId: "outcome:resolved", group: "Interpretation status", count: 1 }
    ]
};

const interactiveHost = new FakeSvgElement("div");
renderObservedOutcomeSankey(interactiveHost, interactiveModel);
const interactiveSvg = interactiveHost.children[0];
const renderedNodes = interactiveSvg.children.filter(child =>
    child.getAttribute("data-node-id") !== null
);
const getNode = id => renderedNodes.find(node => node.getAttribute("data-node-id") === id);
const renderedPaths = interactiveSvg.children.filter(child => child.name === "path");
const originNode = getNode("property:origin.name");
const destinationNode = getNode("property:destination.name");
const resolvedNode = getNode("outcome:resolved");
const ambiguousNode = getNode("outcome:ambiguous");
const inferredNode = getNode("outcome:inferred");
assert.ok(originNode && destinationNode && resolvedNode && ambiguousNode && inferredNode);
assert.equal(originNode.getAttribute("role"), "button");
assert.equal(originNode.getAttribute("tabindex"), "0");

originNode.dispatch("click");
assert.match(originNode.getAttribute("class"), /is-selected/);
assert.match(resolvedNode.getAttribute("class"), /is-connected/);
assert.match(ambiguousNode.getAttribute("class"), /is-connected/);
assert.match(destinationNode.getAttribute("class"), /is-dimmed/);
assert.match(inferredNode.getAttribute("class"), /is-dimmed/);
assert.match(renderedPaths[0].getAttribute("class"), /is-highlighted/);
assert.match(renderedPaths[1].getAttribute("class"), /is-highlighted/);
assert.match(renderedPaths[2].getAttribute("class"), /is-dimmed/);
assert.equal(renderedPaths[0].getAttribute("stroke-opacity"), "0.98");
assert.equal(renderedPaths[2].getAttribute("stroke-opacity"), "0.045");
console.log("PASS: clicking a property highlights its flows and connected outcome backgrounds.");

resolvedNode.dispatch("click");
assert.match(resolvedNode.getAttribute("class"), /is-selected/);
assert.match(originNode.getAttribute("class"), /is-connected/);
assert.match(destinationNode.getAttribute("class"), /is-connected/);
assert.match(ambiguousNode.getAttribute("class"), /is-dimmed/);
assert.match(renderedPaths[0].getAttribute("class"), /is-highlighted/);
assert.match(renderedPaths[2].getAttribute("class"), /is-highlighted/);
assert.match(renderedPaths[1].getAttribute("class"), /is-dimmed/);
console.log("PASS: clicking an outcome highlights its incoming flows and connected property backgrounds.");

resolvedNode.dispatch("click");
assert.equal(resolvedNode.getAttribute("class"), "analysis-node analysis-node-outcome");
assert.equal(originNode.getAttribute("class"), "analysis-node analysis-node-property");
assert.equal(renderedPaths[0].getAttribute("stroke-opacity"), "0.52");
console.log("PASS: clicking the selected attribute again clears all relationship highlighting.");

originNode.dispatch("keydown", { key: "Enter" });
assert.match(originNode.getAttribute("class"), /is-selected/);
interactiveSvg.dispatch("click", { target: interactiveSvg });
assert.equal(originNode.getAttribute("class"), "analysis-node analysis-node-property");
console.log("PASS: keyboard activation selects nodes and clicking empty SVG canvas clears the selection.");


// Three-layer findings are rendered and participate in relationship highlighting.
const threeLayerModel = {
    schema: { name: "Journey", version: "2", rootObjectName: "Journey" },
    groups: [
        { id: "group:origin", label: "origin", typeLabel: "Object", description: "Origin", children: ["property:origin.name"] }
    ],
    leaves: [
        { id: "property:origin.name", groupId: "group:origin", propertyPath: "origin.name", typeLabel: "string", description: "Origin name" }
    ],
    middleNodes: [
        { id: "outcome:status:ambiguous", group: "Interpretation status", label: "ambiguous", count: 2, detail: "Ambiguous" }
    ],
    links: [
        { id: "link:origin-ambiguous", sourceId: "property:origin.name", targetId: "outcome:status:ambiguous", group: "Interpretation status", count: 2 }
    ],
    findings: [
        {
            id: "finding:separate-origin-destination",
            group: "Structural",
            category: "structural",
            targetAssetType: "schema",
            disposition: "change",
            label: "Separate origin and destination",
            count: 2,
            instances: [{
                issueTitle: "Two locations share one property",
                description: "A singular property is insufficient.",
                recommendation: "Add distinct origin and destination properties.",
                evidenceText: "The question contains two locations."
            }]
        },
        {
            id: "finding:clarify-semantics",
            group: "Semantic",
            category: "semantic",
            targetAssetType: "semantics",
            disposition: "monitor",
            label: "Location terminology may need clarification",
            count: 1,
            instances: [{
                findingTitle: "Location terminology may need clarification",
                description: "The terminology could be interpreted in more than one way.",
                recommendation: "Review the location concept definitions.",
                evidenceText: "Two interpretations were considered."
            }]
        },
        {
            id: "finding:review-complex-pathway",
            group: "Semantic",
            category: "semantic",
            targetAssetType: "semantics",
            disposition: "change",
            label: "Review a particularly complex interpretation pathway across nested time and location properties",
            count: 1,
            instances: [{
                findingTitle: "Complex interpretation pathway",
                description: "A longer finding title is used to exercise the wider right-hand node.",
                recommendation: "Review the related definitions.",
                evidenceText: "Nested properties were considered."
            }]
        }
    ],
    findingLinks: [
        {
            id: "finding-link:ambiguous-separation",
            sourceId: "outcome:status:ambiguous",
            targetId: "finding:separate-origin-destination",
            group: "Structural",
            category: "structural",
            count: 2
        }
    ]
};

const ontologyTooltipHost = new FakeSvgElement("div");
renderObservedOutcomeSankey(ontologyTooltipHost, {
    ...threeLayerModel,
    findings: [{
        id: "finding:ontology-roles",
        group: "Ontological",
        category: "ontological",
        targetAssetType: "ontology",
        disposition: "monitor",
        label: "Distinguish journey and endpoints",
        count: 1,
        instances: []
    }],
    findingLinks: []
});
const ontologyGroup = findGroupByLabel(ontologyTooltipHost.children[0], "Ontological");
const ontologyTooltip = titleText(ontologyGroup?.children.find(part => part.name === "text"));
assert.match(ontologyTooltip, /what kinds of things exist in the domain/i);
assert.match(ontologyTooltip, /journey, a location, an origin, a destination and a time/i);
assert.match(ontologyTooltip, /separate target-asset field/i);
console.log("PASS: the Ontological finding-category heading explains the domain-concept question it communicates.");

const threeLayerHost = new FakeSvgElement("div");
const threeLayerSummary = renderObservedOutcomeSankey(threeLayerHost, threeLayerModel);
const threeLayerSvg = threeLayerHost.children[0];
const structuralGroup = findGroupByLabel(threeLayerSvg, "Structural");
assert.match(titleText(structuralGroup?.children.find(part => part.name === "text")), /organisation and shape of the structured output/i);
const semanticGroup = findGroupByLabel(threeLayerSvg, "Semantic");
const semanticGroupTooltip = titleText(semanticGroup?.children.find(part => part.name === "text"));
assert.match(semanticGroupTooltip, /2 distinct grouped finding type\(s\)/i);
assert.match(semanticGroupTooltip, /Location terminology may need clarification/);
assert.match(semanticGroupTooltip, /Review the location concept definitions/);
assert.match(semanticGroupTooltip, /target: semantics; disposition: monitor/);
assert.equal(threeLayerSvg.getAttribute("viewBox").split(" ")[2], "2030");
const threeLayerGroupRects = threeLayerSvg.children
    .filter(child => child.getAttribute("class") === "analysis-group-container")
    .map(group => group.children.find(part => part.name === "rect"))
    .filter(Boolean);
const leftGroupRect = threeLayerGroupRects.find(rect => rect.getAttribute("x") === "32");
const middleGroupRect = threeLayerGroupRects.find(rect => rect.getAttribute("x") === "461");
const rightGroupRect = threeLayerGroupRects.find(rect => rect.getAttribute("x") === "900");
assert.equal(leftGroupRect.getAttribute("width"), "250", "Interpretation property groups retain their width.");
assert.equal(middleGroupRect.getAttribute("width"), "260", "Observed outcome groups retain their width.");
assert.equal(rightGroupRect.getAttribute("width"), "460", "Finding groups are twice their previous width.");
assert.equal(461 - (32 + 250), 179, "Left-to-middle spacing is 179px.");
assert.equal(900 - (461 + 260), 179, "Middle-to-right spacing is 179px.");
assert.match(await readFile(fileURLToPath(new URL("../index.html", import.meta.url)), "utf8"), /#analysis-chart\s*\{[^}]*min-width:\s*2030px/s);
assert.match(await readFile(fileURLToPath(new URL("../index.html", import.meta.url)), "utf8"), /\.analysis-sankey-svg\s*\{[^}]*width:\s*2030px/s);
const threeLayerNodes = threeLayerSvg.children.filter(child => child.getAttribute("data-node-id") !== null);
const threeLayerNode = id => threeLayerNodes.find(node => node.getAttribute("data-node-id") === id);
const threeLayerPaths = threeLayerSvg.children.filter(child => child.name === "path");
const findingNode = threeLayerNode("finding:separate-origin-destination");
const propertyNode = threeLayerNode("property:origin.name");
const outcomeNode = threeLayerNode("outcome:status:ambiguous");
assert.equal(threeLayerSummary.findingCount, 3);
assert.equal(threeLayerSummary.findingLinkCount, 1);
assert.ok(findingNode && propertyNode && outcomeNode);
assert.equal(findingNode.getAttribute("data-node-side"), "finding");
const findingGroupLabels = threeLayerSvg.children
    .filter(child => child.getAttribute("class") === "analysis-group-container")
    .flatMap(group => group.children.filter(part => part.name === "text").map(part => part.textContent));
assert.ok(findingGroupLabels.includes("Structural"));
assert.ok(findingGroupLabels.includes("Semantic"));
assert.ok(!findingGroupLabels.includes("Monitor / no change"));
assert.ok(threeLayerPaths.some(path => path.getAttribute("class").includes("analysis-sankey-link-finding")));
const findingDescription = findingNode.children.find(child => child.name === "title");
assert.match(findingDescription.textContent, /Add distinct origin and destination properties/);
const findingLabel = findingNode.children.find(child => child.name === "text" && child.getAttribute("class")?.includes("analysis-node-label"));
assert.equal(findingLabel.textContent, "Separate origin and destination", "Finding labels should use the additional width before truncating.");
const longFindingNode = threeLayerNode("finding:review-complex-pathway");
const longFindingLabel = longFindingNode.children.find(child => child.name === "text" && child.getAttribute("class")?.includes("analysis-node-label"));
assert.equal(longFindingLabel.textContent.length, 69, "Finding labels use the increased 69-character allowance in the expanded right-hand column.");
assert.ok(longFindingLabel.textContent.endsWith("…"));

// Each finding displays its disposition icon first and target-asset icon second.
const findingIconGroups = findingNode.children.filter(child =>
    (child.getAttribute("class") ?? "").includes("analysis-finding-icon")
);
assert.equal(findingIconGroups.length, 2);
assert.equal(findingIconGroups[0].getAttribute("data-icon-kind"), "disposition");
assert.equal(findingIconGroups[0].getAttribute("data-icon-value"), "change");
assert.equal(findingIconGroups[1].getAttribute("data-icon-kind"), "target-asset");
assert.equal(findingIconGroups[1].getAttribute("data-icon-value"), "schema");
assert.equal(findingIconGroups[0].children[0].textContent, "Disposition: change");
assert.equal(findingIconGroups[1].children[0].textContent, "Target asset: schema");
assert.equal(findingNode.getAttribute("data-disposition"), "change");
assert.equal(findingNode.getAttribute("data-target-asset-type"), "schema");
const findingMetadataLabel = findingNode.children.find(child =>
    child.name === "text" && child.getAttribute("class")?.includes("analysis-node-label")
);
assert.equal(findingMetadataLabel.getAttribute("x"), String(Number(findingNode.children.find(child => child.name === "rect").getAttribute("x")) + 56));

const monitorFindingNode = threeLayerNode("finding:clarify-semantics");
const monitorIcons = monitorFindingNode.children.filter(child =>
    (child.getAttribute("class") ?? "").includes("analysis-finding-icon")
);
assert.equal(monitorIcons[0].getAttribute("data-icon-value"), "monitor");
assert.equal(monitorIcons[1].getAttribute("data-icon-value"), "semantics");
const iconKindsByTestNode = [
    ["finding:separate-origin-destination", "change", "schema"],
    ["finding:clarify-semantics", "monitor", "semantics"]
];
for (const [id, disposition, assetType] of iconKindsByTestNode) {
    const rendered = threeLayerNode(id);
    const icons = rendered.children.filter(child =>
        (child.getAttribute("class") ?? "").includes("analysis-finding-icon")
    );
    assert.deepEqual(icons.map(icon => icon.getAttribute("data-icon-value")), [disposition, assetType]);
    assert.ok(icons.every(icon => icon.children.length > 0), "Each metadata icon should contain visible SVG geometry.");
}

const allAssetTypes = ["schema", "semantics", "guidance", "ontology", "examples", "model_configuration", "multiple", "unknown", "none"];
const allIconModel = {
    ...threeLayerModel,
    findings: allAssetTypes.map((targetAssetType, index) => ({
        id: `finding:asset-${targetAssetType}`,
        group: "Interpretive",
        category: "interpretive",
        targetAssetType,
        disposition: index === 0 ? "change" : index === 1 ? "monitor" : "no_change",
        label: `Finding for ${targetAssetType}`,
        count: 1,
        instances: []
    })),
    findingLinks: []
};
const allIconHost = new FakeSvgElement("div");
renderObservedOutcomeSankey(allIconHost, allIconModel);
const allIconNodes = allIconHost.children[0].children.filter(child =>
    child.getAttribute("data-node-side") === "finding"
);
assert.equal(allIconNodes.length, allAssetTypes.length);
for (const node of allIconNodes) {
    const icons = node.children.filter(child =>
        (child.getAttribute("class") ?? "").includes("analysis-finding-icon")
    );
    assert.equal(icons.length, 2);
    assert.ok(icons[0].children.length > 1, `Disposition symbol should render for ${node.getAttribute("data-disposition")}.`);
    assert.ok(icons[1].children.length > 1, `Target-asset symbol should render for ${node.getAttribute("data-target-asset-type")}.`);
}
console.log("PASS: disposition and target-asset symbols render for all supported metadata values.");

findingNode.dispatch("click");
assert.match(findingNode.getAttribute("class"), /is-selected/);
assert.match(outcomeNode.getAttribute("class"), /is-connected/);
assert.match(propertyNode.getAttribute("class"), /is-connected/);
assert.match(threeLayerPaths[0].getAttribute("class"), /is-highlighted/);
assert.match(threeLayerPaths[1].getAttribute("class"), /is-highlighted/);
console.log("PASS: selecting a finding highlights its full path through outcomes back to properties.");

outcomeNode.dispatch("click");
assert.match(outcomeNode.getAttribute("class"), /is-selected/);
assert.match(findingNode.getAttribute("class"), /is-connected/);
assert.match(propertyNode.getAttribute("class"), /is-connected/);
console.log("PASS: selecting an outcome highlights linked properties and findings.");


// Distinguish an unanalysed view from completed assessments which returned no findings.
const assessedEmptyHost = new FakeSvgElement("div");
renderObservedOutcomeSankey(assessedEmptyHost, {
    ...threeLayerModel,
    findings: [],
    findingLinks: [],
    totals: { assessmentCount: 3 }
});
const assessedEmptyTexts = assessedEmptyHost.children[0].children
    .filter(child => child.name === "text")
    .map(child => child.textContent);
assert.ok(assessedEmptyTexts.includes("No findings identified"));
assert.ok(assessedEmptyTexts.includes("3 completed assessment(s)"));
console.log("PASS: the findings layer distinguishes completed no-finding assessments from work not yet run.");


// The fourth layer renders shared issues and their interventions, and links
// those issue groups back to the corresponding execution-level findings.
const fourLayerModel = {
    ...threeLayerModel,
    issueGroups: [{
        id: "issue:endpoint-roles",
        label: "Journey endpoint roles are not explicit",
        description: "Origin and destination are not represented separately.",
        categories: ["structural", "interpretive"],
        findingCount: 2,
        executionCount: 2,
        interventions: [{
            id: "intervention:endpoint-roles::schema",
            title: "Introduce separate origin and destination members",
            description: "Represent each journey endpoint independently.",
            disposition: "change",
            targetAssetType: "schema",
            priority: "high",
            confidence: 0.92
        }]
    }],
    issueLinks: [{
        id: "finding:separate-origin-destination->issue:endpoint-roles",
        sourceId: "finding:separate-origin-destination",
        targetId: "issue:endpoint-roles",
        count: 2
    }],
    issueInterventionLinks: [{
        sourceId: "issue:endpoint-roles",
        targetId: "intervention:endpoint-roles::schema"
    }]
};
const fourLayerHost = new FakeSvgElement("div");
const fourLayerSummary = renderObservedOutcomeSankey(fourLayerHost, fourLayerModel);
const fourLayerSvg = fourLayerHost.children[0];
const fourLayerNodes = fourLayerSvg.children.filter(child => child.getAttribute("data-node-id") !== null);
const fourLayerNode = id => fourLayerNodes.find(node => node.getAttribute("data-node-id") === id);
assert.equal(fourLayerSummary.width, 2030);
assert.equal(fourLayerSummary.underlyingIssueCount, 1);
assert.equal(fourLayerSummary.interventionCount, 1);
assert.ok(fourLayerNode("issue:endpoint-roles"));
assert.ok(fourLayerNode("intervention:endpoint-roles::schema"));
assert.ok(fourLayerSvg.children.some(child => child.name === "path" && child.getAttribute("class")?.includes("analysis-sankey-link-issue")));
assert.equal(fourLayerNode("intervention:endpoint-roles::schema").getAttribute("data-node-side"), "intervention");

// The four column groups use a consistent horizontal gap. Group containers
// expose their semantic type; issue groups are their own selectable nodes.
const rectFor = element => element.children.find(child => child.name === "rect");
const groupForType = entityType => fourLayerSvg.children.find(child =>
    child.getAttribute("class") === "analysis-group-container" &&
    child.getAttribute("data-entity-type") === entityType
);
const propertiesRect = rectFor(groupForType("schemaPropertyGroup"));
const outcomesRect = rectFor(groupForType("observedOutcomeGroup"));
const findingsRect = rectFor(groupForType("findingCategoryGroup"));
const interventionsRect = rectFor(fourLayerNode("issue:endpoint-roles"));
const horizontalGaps = [
    Number(outcomesRect.getAttribute("x")) - (Number(propertiesRect.getAttribute("x")) + Number(propertiesRect.getAttribute("width"))),
    Number(findingsRect.getAttribute("x")) - (Number(outcomesRect.getAttribute("x")) + Number(outcomesRect.getAttribute("width"))),
    Number(interventionsRect.getAttribute("x")) - (Number(findingsRect.getAttribute("x")) + Number(findingsRect.getAttribute("width")))
];
assert.deepEqual(horizontalGaps, [179, 179, 179]);
console.log("PASS: properties, outcomes, findings and interventions columns use equal horizontal spacing.");

// Finding -> issue support links enter the IssueGroup header. The evidence
// supports the group/candidate as a whole, not one arbitrarily selected child
// intervention proposal.
const issueSupportPath = fourLayerSvg.children.find(child =>
    child.name === "path" && child.getAttribute("class")?.includes("analysis-sankey-link-issue")
);
const endpointMatch = issueSupportPath.getAttribute("d").match(/C\s+[-\d.]+\s+[-\d.]+,\s+[-\d.]+\s+[-\d.]+,\s+([-\d.]+)\s+([-\d.]+)$/);
assert.ok(endpointMatch, `Unexpected issue support path geometry: ${issueSupportPath.getAttribute("d")}`);
const issueGroupRect = rectFor(fourLayerNode("issue:endpoint-roles"));
assert.equal(Number(endpointMatch[1]), Number(issueGroupRect.getAttribute("x")));
assert.equal(Number(endpointMatch[2]), Number(issueGroupRect.getAttribute("y")) + 14);
console.log("PASS: finding-to-issue links enter the IssueGroup header, not an individual intervention.");
fourLayerNode("issue:endpoint-roles").dispatch("click");
assert.match(fourLayerNode("issue:endpoint-roles").getAttribute("class"), /is-selected/);
assert.match(fourLayerNode("intervention:endpoint-roles::schema").getAttribute("class"), /is-connected/);
console.log("PASS: fourth Sankey layer renders issue containers, interventions and interactive links to findings.");

// The persistence-first graph uses explicit IssueGroup and InterventionProposal
// entity types, rather than the retired UnderlyingIssue/Intervention labels.
const persistenceFirstLayerHost = new FakeSvgElement("div");
const persistenceFirstLayerModel = {
    ...threeLayerModel,
    hasCompletedGroupingRun: true,
    issueGroups: [{
        id: "issue-group:singleton-1",
        entityType: "issueGroup",
        label: "Singleton · Origin property is ambiguous",
        detail: "Persisted IssueGroup with one candidate.",
        description: "",
        candidateCount: 1,
        findingCount: 2,
        executionCount: 2,
        categories: ["structural"],
        candidateDetails: [{
            candidateId: "candidate:origin-1",
            title: "Origin property is ambiguous",
            description: "The origin and destination roles are not separated."
        }],
        interventions: [
            {
                id: "intervention-proposal:origin-1",
                entityType: "interventionProposal",
                candidateId: "candidate:origin-1",
                title: "Add a distinct origin member",
                description: "Define the journey origin independently.",
                disposition: "change",
                targetAssetType: "schema",
                priority: "high",
                confidence: 0.9
            },
            {
                id: "intervention-proposal:destination-1",
                entityType: "interventionProposal",
                candidateId: "candidate:origin-1",
                title: "Add a distinct destination member",
                description: "Define the journey destination independently.",
                disposition: "change",
                targetAssetType: "schema",
                priority: "high",
                confidence: 0.9
            },
            {
                id: "intervention-proposal:guidance-1",
                entityType: "interventionProposal",
                candidateId: "candidate:origin-1",
                title: "Clarify endpoint interpretation",
                description: "Explain how the two endpoints should be identified.",
                disposition: "monitor",
                targetAssetType: "guidance",
                priority: "medium",
                confidence: 0.8
            },
            {
                id: "intervention-proposal:examples-1",
                entityType: "interventionProposal",
                candidateId: "candidate:origin-1",
                title: "Add representative journey examples",
                description: "Add low-priority examples for the common cases.",
                disposition: "monitor",
                targetAssetType: "examples",
                priority: "low",
                confidence: 0.7
            }
        ]
    }],
    issueLinks: [{
        id: "finding:separate-origin-destination->issue-group:singleton-1",
        sourceId: "finding:separate-origin-destination",
        targetId: "issue-group:singleton-1",
        targetEntityType: "issueGroup",
        relationshipType: "findingIssueGroup",
        count: 1
    }],
    issueInterventionLinks: ["origin-1", "destination-1", "guidance-1", "examples-1"].map(suffix => ({
        id: `issue-group:singleton-1->intervention-proposal:${suffix}`,
        sourceId: "issue-group:singleton-1",
        targetId: `intervention-proposal:${suffix}`,
        count: 1
    }))
};
let persistenceFirstInspectionSelection = null;
const persistenceFirstSummary = renderObservedOutcomeSankey(persistenceFirstLayerHost, persistenceFirstLayerModel, {
    onInspect: selection => { persistenceFirstInspectionSelection = selection; }
});
const persistenceFirstSvg = persistenceFirstLayerHost.children[0];
const persistenceFirstNodes = persistenceFirstSvg.children.filter(child => child.getAttribute("data-node-id") !== null);
const persistenceFirstGroupNode = persistenceFirstNodes.find(node => node.getAttribute("data-node-id") === "issue-group:singleton-1");
const persistenceFirstProposalNodes = ["intervention-proposal:origin-1", "intervention-proposal:destination-1", "intervention-proposal:guidance-1", "intervention-proposal:examples-1"]
    .map(id => persistenceFirstNodes.find(node => node.getAttribute("data-node-id") === id));
assert.equal(persistenceFirstSummary.underlyingIssueCount, 1);
assert.equal(persistenceFirstSummary.interventionCount, 4);
assert.equal(persistenceFirstGroupNode.getAttribute("data-entity-type"), "issueGroup");
const persistenceFirstGroupLabel = persistenceFirstGroupNode.children.find(part =>
    part.name === "text" && part.getAttribute("class") === "analysis-node-group-label"
);
const persistenceFirstGroupTooltip = titleText(persistenceFirstGroupLabel);
assert.match(persistenceFirstGroupTooltip, /Singleton IssueGroup/i);
assert.match(persistenceFirstGroupTooltip, /does not mean unimportant/i);
assert.match(persistenceFirstGroupTooltip, /2 supporting source finding\(s\)/);
assert.match(persistenceFirstGroupTooltip, /Origin property is ambiguous/);
assert.match(persistenceFirstGroupTooltip, /Add a distinct origin member/);
assert.match(persistenceFirstGroupTooltip, /target: schema; disposition: change; priority: high/i);
assert.match(persistenceFirstGroupTooltip, /Evidence boundary:/);
assert.ok(persistenceFirstProposalNodes.every(node => node?.getAttribute("data-entity-type") === "interventionProposal"));
const expectedPriorityColours = {
    low: "#55a878",
    medium: "#d7a64a",
    high: "#d96b6b"
};
const expectedPriorities = [
    ["intervention-proposal:origin-1", "high"],
    ["intervention-proposal:destination-1", "high"],
    ["intervention-proposal:guidance-1", "medium"],
    ["intervention-proposal:examples-1", "low"]
];
for (const [id, priority] of expectedPriorities) {
    const node = persistenceFirstNodes.find(item => item.getAttribute("data-node-id") === id);
    assert.equal(node.getAttribute("data-priority"), priority);
    const accents = node.children.filter(part =>
        (part.getAttribute("class") ?? "").includes("analysis-intervention-priority-accent")
    );
    assert.equal(accents.length, 2, `${priority} intervention should have left and right accents.`);
    assert.deepEqual(accents.map(part => part.getAttribute("data-priority-edge")), ["left", "right"]);
    assert.ok(accents.every(part => part.getAttribute("fill") === expectedPriorityColours[priority]));
}
console.log("PASS: intervention priority uses matching left/right green, amber and red edge accents.");
const persistenceFirstSupportPath = persistenceFirstSvg.children.find(child => child.name === "path" && child.getAttribute("data-relationship-type") === "findingIssueGroup");
assert.ok(persistenceFirstSupportPath);
const persistenceFirstEndpoint = persistenceFirstSupportPath.getAttribute("d").match(/C\s+[-\d.]+\s+[-\d.]+,\s+[-\d.]+\s+[-\d.]+,\s+([-\d.]+)\s+([-\d.]+)$/);
assert.ok(persistenceFirstEndpoint);
const persistenceFirstGroupRect = rectFor(persistenceFirstGroupNode);
assert.equal(Number(persistenceFirstEndpoint[1]), Number(persistenceFirstGroupRect.getAttribute("x")));
assert.equal(Number(persistenceFirstEndpoint[2]), Number(persistenceFirstGroupRect.getAttribute("y")) + 14);
persistenceFirstGroupNode.dispatch("click");
assert.match(persistenceFirstGroupNode.getAttribute("class"), /is-selected/);
assert.ok(persistenceFirstProposalNodes.every(node => /is-connected/.test(node.getAttribute("class"))));
assert.equal(persistenceFirstInspectionSelection?.entityType, "issueGroup");
assert.equal(persistenceFirstInspectionSelection?.selectionKind, "group");
assert.match(persistenceFirstInspectionSelection?.groupSummary ?? "", /Singleton IssueGroup/i);
assert.match(persistenceFirstInspectionSelection?.groupSummary ?? "", /Evidence boundary:/i);
persistenceFirstProposalNodes[2].dispatch("click");
assert.equal(persistenceFirstInspectionSelection?.entityType, "interventionProposal");
console.log("PASS: findings support the persisted IssueGroup as a whole; all contained intervention proposals remain independently selectable.");


// The synthesis accounting group mirrors Observed Outcomes: every possible
// classification remains visible, including zero-count categories.
const accountingLayerModel = {
    ...fourLayerModel,
    patternOutcomeGroups: [
        {
            id: "pattern-outcome:assigned_to_issue", outcome: "assigned_to_issue", label: "Assigned to issue",
            patternCount: 1, findingCount: 2, executionCount: 2, sourceFindingIds: ["source-finding-1", "source-finding-2"],
            records: [{ patternId: "pattern-1", patternTitle: "Origin and destination roles are missing", category: "structural", rationale: "The pattern directly supports the missing endpoint-role issue." }]
        },
        { id: "pattern-outcome:no_issue_identified", outcome: "no_issue_identified", label: "No issue identified", patternCount: 0, findingCount: 0, executionCount: 0, sourceFindingIds: [], records: [] },
        { id: "pattern-outcome:insufficient_evidence", outcome: "insufficient_evidence", label: "Insufficient evidence", patternCount: 1, findingCount: 1, executionCount: 1, sourceFindingIds: ["source-finding-3"], records: [{ patternTitle: "Location type edge case", rationale: "The available evidence does not distinguish the alternatives." }] },
        { id: "pattern-outcome:out_of_scope", outcome: "out_of_scope", label: "Out of scope", patternCount: 0, findingCount: 0, executionCount: 0, sourceFindingIds: [], records: [] }
    ],
    patternOutcomeLinks: [{
        id: "finding:separate-origin-destination->pattern-outcome:assigned_to_issue",
        sourceId: "finding:separate-origin-destination",
        targetId: "pattern-outcome:assigned_to_issue",
        count: 2
    }]
};
const accountingHost = new FakeSvgElement("div");
const accountingSummary = renderObservedOutcomeSankey(accountingHost, accountingLayerModel);
const accountingSvg = accountingHost.children[0];
const accountingNodes = accountingSvg.children.filter(child => child.getAttribute("data-node-id") !== null);
const accountingNode = id => accountingNodes.find(node => node.getAttribute("data-node-id") === id);
const accountingLabels = accountingSvg.children
    .filter(child => child.getAttribute("class") === "analysis-group-container")
    .flatMap(group => group.children.filter(part => part.name === "text").map(part => part.textContent));
assert.ok(accountingLabels.includes("Finding accounting"));
const accountingGroup = findGroupByLabel(accountingSvg, "Finding accounting");
const accountingGroupTooltip = titleText(accountingGroup?.children.find(part => part.name === "text"));
assert.match(accountingGroupTooltip, /every distinct finding pattern/i);
assert.match(accountingGroupTooltip, /separate from an intervention's disposition/i);
assert.match(accountingGroupTooltip, /2 distinct finding pattern\(s\)/i);
assert.match(accountingGroupTooltip, /Origin and destination roles are missing/);
assert.match(accountingGroupTooltip, /The available evidence does not distinguish the alternatives/);
assert.equal(accountingSummary.patternOutcomeCount, 4);
assert.equal(accountingSummary.patternOutcomeLinkCount, 1);
for (const outcome of accountingLayerModel.patternOutcomeGroups) {
    const node = accountingNode(outcome.id);
    assert.ok(node, `Expected rendered pattern outcome ${outcome.id}.`);
    assert.equal(node.getAttribute("data-node-side"), "pattern-outcome");
}
const assignedOutcomeNode = accountingNode("pattern-outcome:assigned_to_issue");
const assignedOutcomeTitle = assignedOutcomeNode.children.find(child => child.name === "title");
assert.match(assignedOutcomeTitle.textContent, /Origin and destination roles are missing/);
assert.match(assignedOutcomeTitle.textContent, /directly supports/);
const accountingPath = accountingSvg.children.find(child => child.name === "path" && child.getAttribute("class")?.includes("analysis-sankey-link-accounting"));
assert.ok(accountingPath);
assert.equal(accountingPath.getAttribute("data-pattern-outcome-link-index"), "0");
assignedOutcomeNode.dispatch("click");
assert.match(assignedOutcomeNode.getAttribute("class"), /is-selected/);
assert.match(accountingNode("finding:separate-origin-destination").getAttribute("class"), /is-connected/);
assert.match(accountingNode("issue:endpoint-roles").getAttribute("class"), /is-connected/);
assert.match(accountingPath.getAttribute("class"), /is-highlighted/);
console.log("PASS: Sankey renders complete synthesis outcome accounting, zero-count categories, pattern rationales and interactive evidence links.");
