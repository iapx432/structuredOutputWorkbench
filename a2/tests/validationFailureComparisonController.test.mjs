import assert from "node:assert/strict";
import { createValidationFailureComparisonController } from "../js/analysis/validationFailureComparisonController.js";

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.listeners = new Map();
        this.textContent = "";
        this.value = "";
        this.checked = false;
        this.hidden = false;
        this.disabled = false;
    }
    append(...items) { this.children.push(...items); }
    replaceChildren(...items) { this.children = [...items]; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, callback) { this.listeners.set(name, callback); }
    removeEventListener(name) { this.listeners.delete(name); }
    async click() { return this.listeners.get("click")?.(); }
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
    const container = new FakeElement("div");
    const calls = [];
    const inspectedRuns = [];
    const inspectedSides = [];
    let returnedToCurrent = 0;
    const controller = createValidationFailureComparisonController({
        container,
        experimentCatalogue: [
            { id: "guidance-isolation", version: 5, label: "Guidance A · v5" },
            { id: "guidance-isolation", version: 6, label: "Guidance B · v6" }
        ],
        loadComparison: async (scopes, filters, paging) => {
            calls.push({ scopes, filters, paging });
            return {
                readModel: { id: "validation-failure.comparison", version: 1 },
                records: [{
                    experimentId: "guidance-isolation",
                    experimentVersion: 6,
                    analysisRunId: "analysis-run-6",
                    analysisPurpose: "asset_development",
                    executionCount: 4,
                    stage: "pattern_association",
                    validationCode: "INVALID_EVIDENCE_REFERENCE",
                    provider: "ollama",
                    modelTag: "qwen3.5:4b",
                    modelConfigId: "cfg-123456789",
                    failedAttemptCount: 1,
                    requestCount: 1,
                    initialAttemptFailureCount: 1,
                    recoveryAttemptFailureCount: 0,
                    recoveredFailureCount: 1,
                    unrecoveredFailureCount: 0
                }],
                paging: { skip: paging.skip, limit: paging.limit, hasMore: false }
            };
        },
        onInspectRun: async (run, comparisonSide) => {
            inspectedRuns.push(run.analysisRunId);
            inspectedSides.push(comparisonSide);
            return true;
        },
        onReturnToCurrent: async () => { returnedToCurrent++; }
    });

    await controller.load();
    assert.equal(calls.length, 0, "No comparison should be run without an explicit Experiment selection.");
    const emptySelectionStatus = container.findAll(item => item.className === "validation-failure-comparison-status")[0];
    assert.match(emptySelectionStatus.textContent, /Select at least one Experiment version/);

    const experimentChecks = container.findAll(item => item.tagName === "input" && item.type === "checkbox");
    assert.equal(experimentChecks.length, 2);
    experimentChecks[0].checked = true;
    experimentChecks[1].checked = true;
    const stageFilter = container.findAll(item => item.attributes["aria-label"] === "Stage")[0];
    stageFilter.value = "pattern_association";
    const codeFilter = container.findAll(item => item.attributes["aria-label"] === "Validation code")[0];
    codeFilter.value = "INVALID_EVIDENCE_REFERENCE";

    await controller.load();
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].scopes, [
        { id: "guidance-isolation", version: 5 },
        { id: "guidance-isolation", version: 6 }
    ]);
    assert.equal(calls[0].filters.stage, "pattern_association");
    assert.equal(calls[0].filters.validationCode, "INVALID_EVIDENCE_REFERENCE");
    assert.deepEqual(calls[0].paging, { skip: 0, limit: 100 });

    const sideStrip = container.findAll(item => item.className === "validation-failure-comparison-side-strip")[0];
    assert.ok(sideStrip, "Exactly two selected Experiment versions should render a compact L/R identity strip above the results.");
    assert.deepEqual(
        sideStrip.findAll(item => item.className === "validation-failure-comparison-side-label").map(item => item.textContent),
        ["Guidance A · v5", "Guidance B · v6"]
    );
    assert.ok(sideStrip.findAll(item => String(item.className ?? "").includes("comparison-side-marker-l")).length === 1);
    assert.ok(sideStrip.findAll(item => String(item.className ?? "").includes("comparison-side-marker-r")).length === 1);
    const resultsTable = container.findAll(item => item.className === "validation-failure-comparison-table")[0];
    assert.ok(resultsTable, "The comparison rows should be rendered as a table.");
    assert.ok(resultsTable.findAll(item => String(item.className ?? "").includes("comparison-side-marker-r")).length >= 1,
        "The result row for the second Experiment should carry the right-side marker.");
    const inspectButton = container.findAll(item => item.className === "validation-failure-comparison-inspect")[0];
    await inspectButton.click();
    assert.deepEqual(inspectedRuns, ["analysis-run-6"]);
    assert.deepEqual(inspectedSides, [{
        side: "R",
        experimentId: "guidance-isolation",
        experimentVersion: 6,
        experimentLabel: "Guidance B · v6"
    }], "Inspect events must preserve the selected result's comparison side and full Experiment label.");
    const returnButton = container.findAll(item => item.className === "validation-failure-comparison-return")[0];
    assert.equal(returnButton.hidden, false);
    await returnButton.click();
    assert.equal(returnedToCurrent, 1);
    assert.equal(returnButton.hidden, true);

    controller.destroy();
    assert.equal(container.children.length, 0);

    const pagedContainer = new FakeElement("div");
    const pageCalls = [];
    const pagedController = createValidationFailureComparisonController({
        container: pagedContainer,
        experimentCatalogue: [{ id: "guidance-isolation", version: 6 }],
        pageSize: 2,
        loadComparison: async (scopes, filters, paging) => {
            pageCalls.push({ scopes, filters, paging });
            const firstPage = paging.skip === 0;
            return {
                readModel: { id: "validation-failure.comparison", version: 1 },
                records: firstPage ? [
                    { experimentId: "guidance-isolation", experimentVersion: 6, analysisRunId: "run-1", failedAttemptCount: 1 },
                    { experimentId: "guidance-isolation", experimentVersion: 6, analysisRunId: "run-2", failedAttemptCount: 2 }
                ] : [
                    { experimentId: "guidance-isolation", experimentVersion: 6, analysisRunId: "run-3", failedAttemptCount: 3 }
                ],
                paging: { skip: paging.skip, limit: paging.limit, hasMore: firstPage }
            };
        }
    });
    const [pagedExperiment] = pagedContainer.findAll(item => item.tagName === "input" && item.type === "checkbox");
    pagedExperiment.checked = true;
    await pagedController.load();
    const nextPage = pagedContainer.findAll(item => item.className === "validation-failure-comparison-next")[0];
    assert.equal(nextPage.hidden, false);
    await nextPage.click();
    assert.deepEqual(pageCalls.map(call => call.paging.skip), [0, 2]);
    assert.equal(pagedContainer.findAll(item => item.className === "validation-failure-comparison-table").length, 1);
    assert.match(pagedContainer.findAll(item => item.className === "validation-failure-comparison-summary")[0].textContent, /3 comparison group/);
    assert.equal(nextPage.hidden, true);
    pagedController.destroy();

    console.log("PASS: validation-failure comparison requires explicit Experiments, applies exact filters, pages results and supports run inspection/return.");
}
finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
}
