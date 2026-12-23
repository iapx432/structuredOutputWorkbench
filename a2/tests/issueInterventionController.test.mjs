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
        this.classList = { toggle: () => {} };
        this.hidden = false;
        this.max = 1;
        this.attributes = new Map();
    }
    setAttribute(name, value) { this.attributes.set(name, value); }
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
    replaceChildren(...children) { this.children = [...children]; }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    get firstElementChild() { return this.children[0] ?? null; }
    remove() { this.removed = true; }
}

globalThis.document = { createElement: () => new FakeElement() };

const schema = { schemaId: "journey-schema-v2", name: "Journey", version: 2, hash: "schema-hash", executionCount: 2 };
const executionRows = withFrozenFindingsScope(withTestExperiment([{
    schemaId: schema.schemaId,
    schemaName: schema.name,
    schemaVersion: schema.version,
    executionId: "exec-1",
    corpusClass: "core",
    definitionJson: JSON.stringify({ version: 2 }),
    analysisRecords: [{
        assessment: { assessmentId: "assessment-1" },
        finding: { findingId: "finding-1", category: "structural", title: "Endpoint role is ambiguous" }
    }]
}], TEST_EXPERIMENT), schema.schemaId);
const modelConfig = {
    id: "analysis-profile",
    version: 3,
    name: "Analysis profile",
    model: { provider: "ollama", tag: "lfm3:1.7b" },
    parameters: { num_ctx: 16384 },
    providerRequest: { stream: false }
};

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

function createOptions(overrides = {}) {
    const queryCalls = [];
    const clientCalls = { connect: 0, writes: 0 };
    const neo4jClient = {
        connect: async () => { clientCalls.connect++; },
        executeQuery: async (_cypher, _parameters) => { clientCalls.writes++; return { records: [{ ok: true }] }; }
    };
    const options = {
        experimentContext: createTestExperimentContext(),
        loadAvailableSchemas: async () => [schema],
        loadSchemaExecutions: async () => executionRows,
        loadRepository: async () => async (cypher, parameters = {}) => {
            queryCalls.push({ cypher, parameters });
            return { records: executionRows };
        },
        loadSemanticDescriptions: async () => ({ descriptions: {}, errors: [] }),
        loadIssueSynthesis: async () => [],
        modelBuilder: () => ({
            schema: { name: "Journey", version: 2 },
            groups: [], leaves: [], middleNodes: [], links: [],
            totals: { executionCount: 1, structuredExecutionCount: 1, validationFindingCount: 0 }
        }),
        findingsModelBuilder: () => ({
            findings: [{ id: "finding:1", instances: [{ findingId: "finding-1", executionId: "exec-1" }] }],
            findingLinks: [],
            totals: { assessmentCount: 1, findingCount: 1 }
        }),
        issueInterventionModelBuilder: () => ({
            groups: [], middleNodes: [], links: [],
            totals: { underlyingIssueCount: 0, interventionCount: 0 }
        }),
        renderer: () => {},
        loadAnalysisModelConfig: async () => modelConfig,
        loadPersistenceFirstNeo4jClient: async () => neo4jClient,
        persistenceFirstAnalysisRunner: async () => ({
            status: "COMPLETED",
            analysisRunId: "analysis-run-test",
            totals: { executions: 1, patterns: 2, candidates: 2, comparisons: 1, groups: 1 }
        }),
        ...overrides
    };
    return { options, queryCalls, clientCalls };
}

const flush = async () => { for (let index = 0; index < 12; index++) await new Promise(resolve => setImmediate(resolve)); };

{
    const elements = createElements();
    let runnerArgs = null;
    const { options, queryCalls, clientCalls } = createOptions({
        persistenceFirstAnalysisRunner: async args => {
            runnerArgs = args;
            args.onEvent({ level: "INFO", event: "Graph schema verified", at: "2026-12-05T19:00:00.000Z", details: { schemaVersion: "1.0.0" } });
            args.onEvent({ level: "INFO", event: "FindingBatchRequest committed before execution", details: { batch: "1/1" } });
            args.onProgress({ phase: "Finding batches", completed: 1, total: 1, detail: "1 validated batch persisted" });
            const canContinue = await args.waitForBoundary("candidate comparisons");
            assert.equal(canContinue, true);
            args.onProgress({ phase: "Complete", completed: 1, total: 1, detail: "1 group persisted" });
            return {
                status: "COMPLETED",
                analysisRunId: "analysis-run-test",
                totals: { executions: 1, patterns: 2, candidates: 2, comparisons: 1, groups: 1 }
            };
        }
    });
    const controller = installAnalysisWorkspace(elements, options);

    elements.analysisTab.dispatch("click");
    await flush();
    assert.equal(elements.synthesizeIssuesButton.disabled, false);
    assert.equal(elements.synthesizeIssuesButton.textContent, "▶ Run Intervention Analysis");

    elements.synthesizeIssuesButton.dispatch("click");
    await flush();

    assert.equal(clientCalls.connect, 1);
    assert.equal(clientCalls.writes, 0, "The controller delegates all graph writes to the orchestration runner.");
    assert.equal(runnerArgs.experiment.id, TEST_EXPERIMENT.id);
    assert.equal(runnerArgs.experiment.version, TEST_EXPERIMENT.version);
    assert.deepEqual(runnerArgs.executionRows, executionRows);
    assert.equal(runnerArgs.schema.schemaId, schema.schemaId);
    assert.equal(runnerArgs.schema.definitionJson, executionRows[0].definitionJson);
    assert.equal(runnerArgs.modelConfig, modelConfig);
    assert.equal(typeof runnerArgs.executeReadQuery, "function");
    assert.equal(typeof runnerArgs.executeQuery, "function");
    assert.equal(typeof runnerArgs.executeLLMRequest, "function");
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /Graph schema verified/);
    assert.match(elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /FindingBatchRequest committed before execution/);
    assert.match(elements.status.textContent, /2 patterns, 2 candidates, 1 comparisons, 1 groups/);
    assert.equal(elements.synthesizeIssuesButton.disabled, false);
    assert.equal(elements.synthesizeIssuesButton.textContent, "▶ Run Intervention Analysis");
    assert.equal(elements.issueSynthesisPauseButton.disabled, true);
    assert.equal(elements.issueSynthesisStopButton.disabled, true);
    controller.destroy();
}
console.log("PASS: analysis controller delegates the run to persistence-first orchestration and reports committed stages.");

{
    const elements = createElements();
    let runnerCalled = false;
    const { options } = createOptions({
        loadPersistenceFirstNeo4jClient: async () => ({ connect: async () => {}, executeQuery: null }),
        persistenceFirstAnalysisRunner: async () => { runnerCalled = true; return { status: "COMPLETED", totals: {} }; }
    });
    const controller = installAnalysisWorkspace(elements, options);
    elements.analysisTab.dispatch("click");
    await flush();
    elements.synthesizeIssuesButton.dispatch("click");
    await flush();
    assert.equal(runnerCalled, false);
    assert.match(elements.status.textContent, /does not expose executeQuery/);
    controller.destroy();
}
console.log("PASS: controller rejects a Neo4j client without a writable query boundary before starting a run.");
// A zero-finding assessment is complete input evidence. An unassessed saved
// execution must block orchestration and tell the user to run Analyse findings.
{
    const elements = createElements();
    let runnerCalled = false;
    const unassessedRows = withTestExperiment([{
        schemaId: schema.schemaId,
        schemaName: schema.name,
        schemaVersion: schema.version,
        executionId: "exec-not-assessed",
        corpusClass: "core",
        definitionJson: JSON.stringify({ version: 2 }),
        analysisRecords: []
    }], TEST_EXPERIMENT);
    const { options } = createOptions({
        loadSchemaExecutions: async () => unassessedRows,
        persistenceFirstAnalysisRunner: async () => { runnerCalled = true; return { status: "COMPLETED", totals: {} }; }
    });
    const controller = installAnalysisWorkspace(elements, options);
    elements.analysisTab.dispatch("click");
    await flush();
    assert.equal(elements.synthesizeIssuesButton.disabled, true);
    elements.synthesizeIssuesButton.dispatch("click");
    await flush();
    assert.equal(runnerCalled, false);
    assert.match(elements.status.textContent, /1 included execution\(s\) still lack a completed findings assessment/);
    controller.destroy();
}
console.log("PASS: controller blocks incomplete execution scopes before persistence-first analysis.");

{
    const elements = createElements();
    const zeroFindingRows = withFrozenFindingsScope(withTestExperiment([{
        schemaId: schema.schemaId,
        schemaName: schema.name,
        schemaVersion: schema.version,
        executionId: "exec-zero-findings",
        corpusClass: "core",
        definitionJson: JSON.stringify({ version: 2 }),
        analysisRecords: [{ assessment: { assessmentId: "assessment-zero", findingCount: 0 }, finding: null }]
    }], TEST_EXPERIMENT), schema.schemaId);
    const { options } = createOptions({
        loadSchemaExecutions: async () => zeroFindingRows
    });
    const controller = installAnalysisWorkspace(elements, options);
    elements.analysisTab.dispatch("click");
    await flush();
    assert.equal(elements.synthesizeIssuesButton.disabled, false,
        "A completed execution-level assessment with no Finding nodes is a valid complete input scope.");
    controller.destroy();
}
console.log("PASS: controller accepts complete zero-finding assessments as a valid source scope.");

// A completed assessment is insufficient unless its Findings Analysis run froze this exact population.
{
    const elements = createElements();
    let runnerCalled = false;
    const mismatchedScopeRows = withFrozenFindingsScope(executionRows, schema.schemaId).map(row => ({
        ...row,
        analysisRecords: row.analysisRecords.map(record => ({
            ...record,
            findingsAnalysisScope: { ...record.findingsAnalysisScope, executionIdsJson: '["different-execution"]' }
        }))
    }));
    const { options } = createOptions({
        loadSchemaExecutions: async () => mismatchedScopeRows,
        persistenceFirstAnalysisRunner: async () => { runnerCalled = true; return { status: "COMPLETED", totals: {} }; }
    });
    const controller = installAnalysisWorkspace(elements, options);
    elements.analysisTab.dispatch("click");
    await flush();
    elements.synthesizeIssuesButton.dispatch("click");
    await flush();
    assert.equal(runnerCalled, false);
    assert.match(elements.status.textContent, /frozen Findings Analysis run for this exact Experiment, schema and execution population/);
    controller.destroy();
}
console.log("PASS: controller rejects findings assessments whose frozen population does not match the selected Experiment scope.");
console.log("PASS: all persistence-first controller tests completed.");
