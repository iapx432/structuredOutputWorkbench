import assert from "node:assert/strict";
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
        const list = this.listeners.get(type) ?? [];
        list.push(listener);
        this.listeners.set(type, list);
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
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    append(...items) { this.children.push(...items); }
    replaceChildren(...items) { this.children = [...items]; }
}

globalThis.document = {
    createElementNS(_namespace, name) { return new FakeSvgElement(name); }
};

const model = {
    schema: { id: "test-schema", name: "Inspection test", version: 1, rootObjectName: "Journey" },
    groups: [{ id: "group:origin", label: "origin", propertyName: "origin", children: ["property:origin.value"], typeLabel: "object", description: "Origin" }],
    leaves: [{ id: "property:origin.value", groupId: "group:origin", label: "value", propertyName: "origin", fieldName: "value", propertyPath: "origin.value", typeLabel: "string" }],
    middleNodes: [{ id: "outcome:resolved", group: "Interpretation status", label: "resolved", count: 2, detail: "Resolved" }],
    links: [{ id: "property:origin.value->outcome:resolved", sourceId: "property:origin.value", targetId: "outcome:resolved", group: "Interpretation status", count: 2 }],
    findings: [{ id: "finding:example", group: "Structural", category: "structural", label: "Example finding", count: 1, instances: [] }],
    findingLinks: [{ id: "outcome:resolved->finding:example", sourceId: "outcome:resolved", targetId: "finding:example", count: 1, group: "Structural" }],
    issueLinks: [],
    issueInterventionLinks: [],
    patternOutcomeLinks: [],
    issueGroups: [],
    patternOutcomeGroups: [],
    totals: {}
};

const selections = [];
const host = new FakeSvgElement("div");
renderObservedOutcomeSankey(host, model, {
    onInspect(selection) { selections.push(selection); }
});
const svg = host.children[0];
const getEntity = (type, id = null) => svg.children.find(element =>
    element.getAttribute("data-entity-type") === type &&
    (id === null || element.getAttribute("data-entity-id") === id)
);

const propertyGroup = getEntity("schemaPropertyGroup", "group:origin");
assert.ok(propertyGroup);
assert.equal(propertyGroup.getAttribute("role"), "button");
propertyGroup.dispatch("click");
assert.equal(selections.at(-1).entityType, "schemaPropertyGroup");
assert.equal(selections.at(-1).entityId, "group:origin");
assert.equal(selections.at(-1).selectionKind, "group");
console.log("PASS: schema-property group headers emit semantic inspection selections.");

const property = getEntity("schemaProperty", "property:origin.value");
assert.ok(property);
property.dispatch("click");
assert.equal(selections.at(-1).entityType, "schemaProperty");
assert.equal(selections.at(-1).entityId, "property:origin.value");
assert.equal(selections.at(-1).side, "property");
console.log("PASS: schema-property child nodes emit semantic inspection selections without changing node IDs.");

const outcomeGroup = getEntity("observedOutcomeGroup");
assert.ok(outcomeGroup);
outcomeGroup.dispatch("keydown", { key: "Enter" });
assert.equal(selections.at(-1).entityType, "observedOutcomeGroup");
assert.equal(selections.at(-1).groupName, "Interpretation status");
assert.match(selections.at(-1).groupSummary, /Observed outcome group|Shows how the model characterised/i);
assert.match(selections.at(-1).groupSummary, /Examples from the data/i);
console.log("PASS: outcome group headers are keyboard-inspectable and carry the same contextual summary used by their hover popup.");

const relationship = getEntity("relationship");
assert.ok(relationship);
assert.equal(relationship.getAttribute("role"), "button");
relationship.dispatch("click");
assert.equal(selections.at(-1).entityType, "relationship");
assert.equal(selections.at(-1).relationshipType, "propertyOutcome");
assert.equal(selections.at(-1).sourceEntityType, "schemaProperty");
assert.equal(selections.at(-1).targetEntityType, "observedOutcome");
assert.equal(selections.at(-1).relationship.count, 2);
console.log("PASS: relationship paths emit typed relationship inspection selections while retaining their SVG tooltip.");

svg.dispatch("click", { target: svg });
assert.equal(selections.at(-1), null);
console.log("PASS: clicking unused Sankey canvas space clears the inspection selection.");
