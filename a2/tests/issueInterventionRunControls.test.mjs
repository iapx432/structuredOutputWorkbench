import assert from "node:assert/strict";
import { installAnalysisWorkspace } from "../js/analysis/analysisController.js";
import { TEST_EXPERIMENT, createTestExperimentContext, withTestExperiment, withFrozenFindingsScope } from "./helpers/experimentContextFixture.mjs";

class FakeElement {
    constructor() {
        this.listeners = new Map();
        this.children = [];
        this.dataset = {};
        this.disabled = false;
        this._value = "";
        this._textContent = "";
        this.hidden = false;
        this.max = 1;
        this.classList = { toggle: () => {} };
        this.attributes = new Map();
    }
    get value() {
        return this._value;
    }
    set value(value) { this._value = value; }
    get textContent() {
        return this.children.length ? this.children.map(child => child.textContent ?? "").join("") : this._textContent;
    }
    set textContent(value) { this._textContent = String(value ?? ""); this.children = []; }
    addEventListener(type, listener) {
        const list = this.listeners.get(type) ?? [];
        list.push(listener);
        this.listeners.set(type, list);
    }
    removeEventListener(type, listener) {
        this.listeners.set(type, (this.listeners.get(type) ?? []).filter(item => item !== listener));
    }
    dispatch(type) { for (const listener of this.listeners.get(type) ?? []) listener({ type }); }
    setAttribute(name, value) { this.attributes.set(name, value); }
    replaceChildren(...children) { this.children = [...children]; }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    get firstElementChild() { return this.children[0] ?? null; }
    remove() { this.removed = true; }
}

globalThis.document = { createElement: () => new FakeElement() };

const schema = { schemaId: "schema-run-controls", name: "Journey", version: 2, hash: "hash", executionCount: 1 };
const executionRows = withFrozenFindingsScope(withTestExperiment([{
    schemaId: schema.schemaId,
    executionId: "exec-controls",
    corpusClass: "core",
    definitionJson: JSON.stringify({ version: 2 }),
    analysisRecords: [{ assessment: { assessmentId: "assessment-controls" }, finding: { findingId: "finding-controls" } }]
}], TEST_EXPERIMENT), schema.schemaId);
const modelConfig = { id: "analysis-profile", version: 1, model: { provider: "ollama", tag: "lfm3:1.7b" } };

function createElements() {
    return {
        analysisTab: new FakeElement(),
        schemaSelect: new FakeElement(),
        corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
        refreshButton: new FakeElement(),
        generateFindingsButton: new FakeElement(),
        synthesizeIssuesButton: new FakeElement(),
        issueSynthesisPauseButton: new FakeElement(),
        issueSynthesisStopButton: new FakeElement(),
        issueSynthesisProgressRow: new FakeElement(),
        issueSynthesisProgress: new FakeElement(),
        issueSynthesisProgressText: new FakeElement(),
        issueSynthesisConsole: Object.assign(new FakeElement(), { open: false }),
        issueSynthesisConsoleOutput: new FakeElement(),
        issueSynthesisConsoleCount: new FakeElement(),
        issueSynthesisConsoleCopyButton: new FakeElement(),
        issueSynthesisConsoleClearButton: new FakeElement(),
        status: new FakeElement(),
        scopeSummary: new FakeElement(),
        chart: new FakeElement()
    };
}

function createOptions(persistenceFirstAnalysisRunner) {
    return {
        experimentContext: createTestExperimentContext(),
        loadAvailableSchemas: async () => [schema],
        loadSchemaExecutions: async () => executionRows,
        loadRepository: async () => async (_cypher, parameters = {}) => ({ records: parameters.schemaId ? executionRows : [schema] }),
        loadSemanticDescriptions: async () => ({ descriptions: {}, errors: [] }),
        loadIssueSynthesis: async () => [],
        modelBuilder: () => ({ schema: { name: "Journey", version: 2 }, groups: [], leaves: [], middleNodes: [], links: [], totals: { executionCount: 1, structuredExecutionCount: 1, validationFindingCount: 0 } }),
        findingsModelBuilder: () => ({ findings: [{ id: "finding:controls", instances: [{ findingId: "finding-controls" }] }], findingLinks: [], totals: { assessmentCount: 1, findingCount: 1 } }),
        issueInterventionModelBuilder: () => ({ groups: [], middleNodes: [], links: [], totals: { underlyingIssueCount: 0, interventionCount: 0 } }),
        renderer: () => {},
        loadAnalysisModelConfig: async () => modelConfig,
        loadPersistenceFirstNeo4jClient: async () => ({ connect: async () => {}, executeQuery: async () => ({ records: [] }) }),
        persistenceFirstAnalysisRunner
    };
}

const flush = async () => { for (let index = 0; index < 12; index++) await new Promise(resolve => setImmediate(resolve)); };
const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return { promise, resolve };
};

// Pause takes effect only at the runner's safe boundary. Resume continues the
// same run, and Stop returns an incomplete status after the active checkpoint.
{
    const elements = createElements();
    const firstRequestStarted = deferred();
    const firstRequestRelease = deferred();
    const secondRequestStarted = deferred();
    const secondRequestRelease = deferred();
    const labels = [];
    const runner = async ({ waitForBoundary, onEvent, onProgress }) => {
        onEvent({ level: "INFO", event: "LLM request started", details: { stage: "finding_batch" } });
        firstRequestStarted.resolve();
        await firstRequestRelease.promise;
        onEvent({ level: "INFO", event: "Validated FindingBatchResult committed" });
        onProgress({ phase: "Finding batches", completed: 1, total: 2, detail: "1 validated batch persisted" });

        const continueAfterPause = await waitForBoundary("candidate comparison");
        if (!continueAfterPause) return { status: "STOPPED_INCOMPLETE", analysisRunId: "run-stop", totals: {} };

        labels.push("resumed");
        onEvent({ level: "INFO", event: "LLM request started", details: { stage: "candidate_comparison" } });
        secondRequestStarted.resolve();
        await secondRequestRelease.promise;
        onEvent({ level: "INFO", event: "RelationshipAssessment committed" });
        const continueAfterStop = await waitForBoundary("grouping");
        return continueAfterStop
            ? { status: "COMPLETED", analysisRunId: "run-controls", totals: { patterns: 2, candidates: 2, comparisons: 1, groups: 1 } }
            : { status: "STOPPED_INCOMPLETE", analysisRunId: "run-controls", totals: { patterns: 2, candidates: 2, comparisons: 1, groups: 0 } };
    };
    const controller = installAnalysisWorkspace(elements, createOptions(runner));

    elements.analysisTab.dispatch("click");
    await flush();
    assert.equal(elements.synthesizeIssuesButton.textContent, "▶ Run Intervention Analysis");
    assert.equal(elements.issueSynthesisPauseButton.disabled, true);
    assert.equal(elements.issueSynthesisStopButton.disabled, true);

    elements.synthesizeIssuesButton.dispatch("click");
    await firstRequestStarted.promise;
    assert.equal(elements.synthesizeIssuesButton.disabled, true);
    assert.equal(elements.issueSynthesisPauseButton.disabled, false);
    assert.equal(elements.issueSynthesisStopButton.disabled, false);

    elements.issueSynthesisPauseButton.dispatch("click");
    assert.equal(elements.issueSynthesisPauseButton.textContent, "Ⅱ Pausing…");
    firstRequestRelease.resolve();
    await flush();

    assert.equal(labels.length, 0, "No next stage should run while paused.");
    assert.equal(elements.synthesizeIssuesButton.disabled, false);
    assert.equal(elements.synthesizeIssuesButton.textContent, "▶ Resume Intervention Analysis");
    assert.equal(elements.issueSynthesisPauseButton.disabled, true);
    assert.equal(elements.issueSynthesisStopButton.disabled, false);
    assert.equal(elements.issueSynthesisProgress.value, 1);
    assert.equal(elements.issueSynthesisProgress.max, 2);
    assert.match(elements.issueSynthesisProgressText.textContent, /Finding batches: 1 of 2/);
    assert.match(elements.status.textContent, /paused/);

    elements.synthesizeIssuesButton.dispatch("click");
    await secondRequestStarted.promise;
    assert.deepEqual(labels, ["resumed"]);
    elements.issueSynthesisStopButton.dispatch("click");
    assert.equal(elements.issueSynthesisStopButton.textContent, "■ Stopping…");
    secondRequestRelease.resolve();
    await flush();

    assert.match(elements.status.textContent, /was stopped at a persistence checkpoint/);
    assert.match(elements.status.textContent, /Completed records were retained/);
    assert.equal(elements.synthesizeIssuesButton.disabled, false);
    assert.equal(elements.issueSynthesisPauseButton.disabled, true);
    assert.equal(elements.issueSynthesisStopButton.disabled, true);
    assert.match(elements.issueSynthesisProgressText.textContent, /2 LLM request\(s\) started/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /Stop requested/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /Validated FindingBatchResult committed/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /RelationshipAssessment committed/);
    controller.destroy();
}
console.log("PASS: persistence-first Pause waits for the current checkpoint, Resume continues, and Stop retains completed records.");

// Normal completion reports progress and restores all controls.
{
    const elements = createElements();
    const runner = async ({ onEvent, onProgress, waitForBoundary }) => {
        onEvent({ level: "INFO", event: "AnalysisRun persisted" });
        onEvent({ level: "INFO", event: "AssessmentRequest committed before execution" });
        onProgress({ phase: "Candidate comparisons", completed: 1, total: 1, detail: "1 assessment persisted" });
        assert.equal(await waitForBoundary("grouping"), true);
        onEvent({ level: "INFO", event: "GroupingResult committed" });
        onProgress({ phase: "Complete", completed: 1, total: 1, detail: "1 issue group persisted" });
        return { status: "COMPLETED", analysisRunId: "run-complete", totals: { patterns: 1, candidates: 2, comparisons: 1, groups: 1 } };
    };
    const controller = installAnalysisWorkspace(elements, createOptions(runner));
    elements.analysisTab.dispatch("click");
    await flush();
    elements.synthesizeIssuesButton.dispatch("click");
    await flush();

    assert.equal(elements.issueSynthesisProgress.value, 1);
    assert.equal(elements.issueSynthesisProgress.max, 1);
    assert.match(elements.issueSynthesisProgressText.textContent, /Complete: 1 of 1/);
    assert.match(elements.status.textContent, /1 patterns, 2 candidates, 1 comparisons, 1 groups/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /AnalysisRun persisted/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /AssessmentRequest committed before execution/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /GroupingResult committed/);
    assert.equal(elements.synthesizeIssuesButton.textContent, "▶ Run Intervention Analysis");
    assert.equal(elements.issueSynthesisPauseButton.disabled, true);
    assert.equal(elements.issueSynthesisStopButton.disabled, true);
    controller.destroy();
}
console.log("PASS: persistence-first progress and phase events reach completion and restore run controls.");
console.log("PASS: all persistence-first run-control tests completed.");
