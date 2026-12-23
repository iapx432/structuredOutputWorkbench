import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { buildObservedOutcomeModel } from "../js/analysis/analysisModel.js";
import { createInspectionController } from "../js/analysis/inspection/inspectionController.js";

class FakeDomNode {
    constructor(tagName, text = "") {
        this.tagName = tagName;
        this.children = [];
        this.dataset = {};
        this.attributes = new Map();
        this.className = "";
        this.textContent = text;
    }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = [...nodes]; }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
}

globalThis.Node = FakeDomNode;
globalThis.document = {
    createElement(name) { return new FakeDomNode(name); },
    createTextNode(text) { return new FakeDomNode("#text", String(text)); }
};

function walk(node, callback) {
    callback(node);
    for (const child of node.children ?? []) walk(child, callback);
}

function textContent(node) {
    return (node.textContent ?? "") + (node.children ?? []).map(textContent).join("");
}

const schemaUrl = new URL("../js/assets/schemas/journey-interpreter.v2.schema.json", import.meta.url);
const schema = JSON.parse(await readFile(fileURLToPath(schemaUrl), "utf8"));
const executionRows = [{
    executionId: "inspection-ui-1",
    startedAt: "2026-12-04T10:00:00.000Z",
    question: "Resolve a location",
    normalisedResultJson: JSON.stringify({
        locationName: {
            value: "Banbury",
            confidence: 0.9,
            status: "resolved",
            clarificationRequired: false,
            clarification: null
        }
    }),
    validationFindings: []
}];
const observedModel = buildObservedOutcomeModel(schema, executionRows, {
    locationName: "The location referred to in the user question."
});
const inspection = new FakeDomNode("div");
const controller = createInspectionController(inspection);
assert.equal(
    textContent(inspection),
    "Select an Interpretation element to inspect its details and supporting evidence."
);
assert.ok(!textContent(inspection).includes("Sankey"), "User-facing Inspector prompt must use Interpretation terminology.");

const result = controller.inspect({
    entityType: "schemaProperty",
    entityId: "property:locationName.value"
}, {
    observedModel,
    schemaDefinition: schema,
    semanticDescriptions: { locationName: "The location referred to in the user question." },
    executionRows
});

assert.equal(result.entity.propertyPath, "locationName.value");
assert.equal(inspection.dataset.entityType, "schemaProperty");
assert.equal(controller.selection.entityId, "property:locationName.value");
const elements = [];
walk(inspection, node => elements.push(node));
assert.ok(elements.some(node => node.className === "inspection-json-line is-selected"));
assert.ok(textContent(inspection).includes("Complete schema definition"));
assert.ok(textContent(inspection).includes("The location referred to in the user question."));
assert.ok(textContent(inspection).includes("Banbury"));
console.log("PASS: inspection controller renders full schema-property detail and highlights the referenced JSON member.");

const observedPropertyGroup = observedModel.groups.find(item => item.id === "group:locationName");
controller.inspect({
    entityType: "schemaPropertyGroup",
    entityId: observedPropertyGroup.id,
    selectionKind: "group",
    groupSummary: "The property group explains the meaning and structure of locationName."
}, {
    observedModel,
    schemaDefinition: schema,
    semanticDescriptions: { locationName: "The location referred to in the user question." },
    executionRows
});
assert.ok(textContent(inspection).includes("The property group explains the meaning and structure of locationName."));
console.log("PASS: schema-property group selections also show their group summary near the top of the dedicated Inspector.");

controller.inspect({
    entityType: "observedOutcomeGroup",
    entityId: "outcome-group:Interpretation%20status",
    groupName: "Interpretation status",
    selectionKind: "group",
    groupSummary: "Explains the reported interpretation state.\n\nExamples from the data:\n• resolved: 83 occurrences"
}, {
    observedModel,
    schemaDefinition: schema,
    executionRows
});
assert.equal(inspection.dataset.entityType, "observedOutcomeGroup");
assert.ok(textContent(inspection).includes("OBSERVED OUTCOME GROUP"));
assert.ok(textContent(inspection).includes("resolved"));
assert.ok(textContent(inspection).includes("Explains the reported interpretation state."));
const outcomeGroupElements = [];
walk(inspection, node => outcomeGroupElements.push(node));
const groupSummaryElement = outcomeGroupElements.find(node => node.className === "inspection-group-summary");
assert.ok(groupSummaryElement, "Group-click inspection should render the contextual summary block.");
assert.ok(outcomeGroupElements.indexOf(groupSummaryElement) < outcomeGroupElements.findIndex(node => node.className === "inspection-metrics-grid"));
console.log("PASS: non-schema entities use the shared generic formatter while dedicated formatters are added incrementally.");

const validationEvent = {
    id: "attempt-validation-ui",
    validationFailureEventId: "attempt-validation-ui",
    llmExecutionAttemptId: "attempt-validation-ui",
    isValidationFailure: true,
    validationFailureCode: "INVALID_EVIDENCE_REFERENCE",
    validationFailureSummary: "Pattern PAT001 references unknown evidenceRef 'title'.",
    validationFailureAt: "2026-12-10T07:24:01.886Z",
    stage: "pattern_association",
    attemptNumber: 2,
    recoveryAttempt: false,
    candidateIds: ["candidate-ui"],
    candidateRefs: ["CAND001"],
    candidates: [{ candidateId: "candidate-ui", candidateRef: "CAND001", title: "Candidate UI", description: "A test candidate." }],
    patternRefs: ["PAT001"],
    patternSnapshotIds: ["snapshot-ui"],
    patternSnapshots: [{ findingPatternSnapshotId: "snapshot-ui", title: "Temporal pattern", sourceFindings: [{ findingId: "source-ui", evidenceText: "The source evidence." }] }],
    evidenceRefs: ["title", "EV_P001_TITLE"],
    request: { findingBatchRequestId: "request-ui" },
    requestJson: '{"messages":[{"role":"user","content":"exact prompt"}]}',
    responseText: '{"response":"rejected"}',
    responseJson: '{"response":"rejected"}',
    validationFailureDetails: { analysisRunId: "run-ui" },
    requestAttempts: [{ llmExecutionAttemptId: "attempt-validation-ui", stage: "pattern_association", attemptNumber: 2, status: "FAILED" }, { llmExecutionAttemptId: "attempt-recovery-ui", stage: "pattern_association", attemptNumber: 3, status: "SUCCEEDED" }],
    successfulRecoveryAttempt: { llmExecutionAttemptId: "attempt-recovery-ui", attemptNumber: 3 }
};
const validationInspectionContext = {
    issueInterventionModel: {
        analysisRun: { analysisRunId: "run-ui" },
        validationFailureEvents: [validationEvent],
        issueGroups: [{
            id: "issue-group-ui",
            label: "Singleton · Candidate UI",
            members: [{
                candidate: { candidateId: "candidate-ui", candidateRef: "CAND001", title: "Candidate UI" },
                patternAssociations: [{
                    id: "association-ui",
                    findingPatternSnapshotId: "snapshot-ui",
                    patternTitle: "Temporal pattern",
                    associationRole: "DIRECT_SUPPORT",
                    evidenceField: "EV_P001_TITLE",
                    evidenceExcerpt: "The source evidence."
                }]
            }]
        }]
    }
};
const eventResult = controller.inspect({ entityType: "validationFailureEvent", entityId: "attempt-validation-ui" }, validationInspectionContext);
assert.equal(eventResult.entity.validationFailureCode, "INVALID_EVIDENCE_REFERENCE");
assert.equal(inspection.dataset.entityType, "validationFailureEvent");
assert.ok(textContent(inspection).includes("Rejected response"));
assert.ok(textContent(inspection).includes("exact prompt"));
assert.ok(textContent(inspection).includes("The source evidence."));
assert.ok(textContent(inspection).includes("Recovered by attempt 3"));
console.log("PASS: validation failure Inspector displays the failed response, affected references, frozen source evidence and recovery attempt.");

controller.inspect({
    entityType: "issueGroup",
    entityId: "issue-group-ui",
    selectionKind: "group",
    groupSummary: "This IssueGroup represents equivalent candidate propositions.\n\nExample candidate: Candidate UI."
}, validationInspectionContext);
assert.ok(textContent(inspection).includes("This IssueGroup represents equivalent candidate propositions."));
const issueGroupSummaryElements = [];
walk(inspection, node => issueGroupSummaryElements.push(node));
assert.ok(issueGroupSummaryElements.some(node => node.className === "inspection-group-summary"));
const highlightedNodes = [];
walk(inspection, node => { if (String(node.className ?? "").includes("is-validation-failure-related")) highlightedNodes.push(node); });
assert.equal(highlightedNodes.length, 2, "Expected both the affected candidate and its related persisted association to be highlighted.");
assert.ok(textContent(inspection).includes("Prior validation failure · 1"));
console.log("PASS: IssueGroup inspection highlights affected candidates and related persisted pattern associations without labelling recovered associations invalid.");

controller.inspect(null);
assert.equal(controller.selection, null);
assert.equal(inspection.children[0].className, "inspection-empty-state");
controller.destroy();
controller.inspect({ entityType: "schemaProperty", entityId: "property:locationName.value" }, {});
assert.equal(inspection.children[0].className, "inspection-empty-state");
console.log("PASS: clearing and destroying the inspection controller resets and disables the inspection view.");
