import assert from "node:assert/strict";
import { formatValidationFailureEvent } from "../js/analysis/inspection/formatters/validationFailureEvent.formatter.js";

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.attributes = new Map();
        this.className = "";
        this.textContent = "";
    }
    append(...items) { this.children.push(...items); }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    findAll(predicate) {
        const matches = predicate(this) ? [this] : [];
        return [...matches, ...this.children.flatMap(child => child.findAll(predicate))];
    }
}

const originalDocument = globalThis.document;
globalThis.document = {
    createElement: tagName => new FakeElement(tagName),
    createElementNS: (_namespace, tagName) => new FakeElement(tagName)
};

try {
    const resolved = {
        entity: {
            validationFailureCode: "INVALID_EVIDENCE_REFERENCE",
            validationFailureSummary: "An unsupported evidence reference was returned.",
            stage: "pattern_association",
            validationFailureEventId: "event-r-1",
            llmExecutionAttemptId: "attempt-r-1",
            candidateRefs: [],
            candidateIds: [],
            patternRefs: [],
            patternSnapshotIds: [],
            evidenceRefs: [],
            requestAttempts: []
        },
        relationships: {},
        provenance: {},
        metrics: {},
        comparisonSide: {
            side: "R",
            experimentId: "guidance-isolation",
            experimentVersion: 6,
            experimentLabel: "Guidance isolation · B — revised guidance"
        }
    };

    const view = formatValidationFailureEvent(resolved);
    const sideContext = view.findAll(item => item.className === "inspection-comparison-side-context")[0];
    assert.ok(sideContext, "An event opened from a two-sided comparison should identify its side in the Inspector.");
    assert.ok(sideContext.findAll(item => String(item.className).includes("comparison-side-marker-r")).length === 1);
    assert.ok(sideContext.findAll(item => item.className === "inspection-comparison-side-context-label")[0].textContent.includes("RIGHT SIDE"));
    assert.ok(sideContext.findAll(item => item.className === "inspection-comparison-side-context-label")[0].textContent.includes("Guidance isolation · B — revised guidance"));

    console.log("PASS: validation-failure event details identify their L/R comparison side with the shared SVG marker and Experiment label.");
}
finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
}
