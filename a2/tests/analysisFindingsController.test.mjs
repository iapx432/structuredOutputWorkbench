import assert from "node:assert/strict";
import { installAnalysisWorkspace } from "../js/analysis/analysisController.js";
import { TEST_EXPERIMENT, createTestExperimentContext, withTestExperiment } from "./helpers/experimentContextFixture.mjs";

class FakeElement {
    constructor() {
        this.listeners = new Map();
        this.children = [];
        this.dataset = {};
        this.disabled = false;
        this.value = "";
        this.textContent = "";
    }
    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }
    removeEventListener(type, listener) {
        this.listeners.set(type, (this.listeners.get(type) ?? []).filter(item => item !== listener));
    }
    dispatch(type) {
        for (const listener of this.listeners.get(type) ?? []) listener({ type });
    }
    replaceChildren(...children) { this.children = [...children]; }
    append(child) { this.children.push(child); }
    appendChild(child) { this.children.push(child); return child; }
}

globalThis.document = {
    createElement() { return new FakeElement(); }
};

const schemaDefinition = JSON.stringify({ version: 2 });
const schemas = [{ schemaId: "schema-v2", name: "Journey", version: 2, hash: "abc123", executionCount: 1 }];
const rows = withTestExperiment([{
    schemaId: "schema-v2",
    executionId: "exec-findings-1",
    corpusClass: "core",
    definitionJson: schemaDefinition,
    question: "Drive from A to B",
    normalisedResultJson: "{}",
    thinkingContent: "A location property is singular.",
    finalContent: "{}",
    validationFindings: [],
    analysisRecords: []
}], TEST_EXPERIMENT);

const calls = { llm: 0, writes: [], renders: [], assessmentModelConfig: null };
let activeFindingsRunId = null;
const modelConfig = {
    id: "analysis-profile",
    version: 3,
    model: { provider: "ollama", tag: "analysis-model:1b" }
};

const findingsAnalysisRunFactory = async ({ scopeCriteria, executionRows, experiment }) => {
    activeFindingsRunId = `test-findings-run-${executionRows.map(row => row.executionId).join("-")}`;
    return {
        analysisRunId: activeFindingsRunId,
        updateStatus: async () => ({ status: "COMPLETED", scopeCriteria, experiment })
    };
};

const elements = {
    analysisTab: new FakeElement(),
    schemaSelect: new FakeElement(),
    corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
    findingsRunScope: new FakeElement(),
    refreshButton: new FakeElement(),
    generateFindingsButton: new FakeElement(),
    status: new FakeElement(),
    scopeSummary: new FakeElement(),
    chart: new FakeElement()
};

const controller = installAnalysisWorkspace(elements, {
    experimentContext: createTestExperimentContext(),
    loadAvailableSchemas: async () => schemas,
    loadSchemaExecutions: async () => rows,
    loadRepository: async () => async (_cypher, parameters = {}) => ({
        records: parameters.schemaId ? rows : schemas
    }),
    loadIssueSynthesis: async () => [],
    modelBuilder: (_schema, executionRows) => ({
        schema: { name: "Journey", version: 2, rootObjectName: "Journey" },
        groups: [],
        leaves: [{ id: "property:origin.value", propertyName: "origin", propertyPath: "origin.value" }],
        middleNodes: [],
        links: [],
        totals: { executionCount: executionRows.length, structuredExecutionCount: executionRows.length, validationFindingCount: 0 }
    }),
    findingsModelBuilder: executionRows => ({
        findings: [],
        findingLinks: [],
        totals: {
            assessmentCount: new Set(executionRows.flatMap(row => (row.analysisRecords ?? []).map(record => record.assessment?.assessmentId))).size,
            findingCount: 0
        }
    }),
    renderer: (_chart, model) => calls.renders.push(model),
    loadAnalysisModelConfig: async () => modelConfig,
    findingsAnalysisRunFactory,
    findingsRequestBuilder: () => ({
        modelConfig: { ...modelConfig, providerRequest: { think: false } },
        analysisMetadata: { thinkingTruncated: false, thinkingMode: "disabled" }
    }),
    executeFindingsRequest: async () => {
        assert.equal(elements.schemaSelect.disabled, true, "Schema scope is locked while findings for that scope are being generated.");
        assert.equal(elements.findingsRunScope.disabled, true, "Run scope is locked while findings are being generated.");
        calls.llm++;
        return {
            transport: { success: true },
            response: { normalised: { outcome: { httpSuccess: true } } }
        };
    },
    findingsResponseParser: () => ({ overallJudgement: "no_clear_issue", summary: "No material issue found.", findings: [] }),
    assessmentBuilder: ({ executionRow, modelConfig: assessmentModelConfig }) => {
        calls.assessmentModelConfig = assessmentModelConfig;
        return ({
        executionId: executionRow.executionId,
        assessmentId: "assessment-exec-findings-1",
        findings: [],
        analysisVersion: 1,
        promptVersion: 1,
        analysisModelProvider: modelConfig.model.provider,
        analysisModelTag: modelConfig.model.tag,
        analysisModelConfigId: modelConfig.id,
        analysisModelConfigVersion: modelConfig.version
        });
    },
    cypherBuilder: assessment => `WRITE:${assessment.executionId}`,
    persistAssessment: async cypher => {
        calls.writes.push(cypher);
        rows[0].analysisRecords = [{
            assessment: {
            assessmentId: "assessment-exec-findings-1",
            findingsAnalysisRunId: activeFindingsRunId,
            analysisVersion: 1,
            promptVersion: 1,
            analysisModelProvider: modelConfig.model.provider,
            analysisModelTag: modelConfig.model.tag,
            analysisModelConfigId: modelConfig.id,
            analysisModelConfigVersion: modelConfig.version
            },
            findingsAnalysisRun: {
                analysisRunId: activeFindingsRunId,
                schemaId: "schema-v2",
                analysisType: "FINDINGS_ANALYSIS",
                experimentId: TEST_EXPERIMENT.id,
                experimentVersion: TEST_EXPERIMENT.version,
                assetReferencesJson: JSON.stringify(TEST_EXPERIMENT.references)
            },
            findingsAnalysisScope: {
                schemaId: "schema-v2",
                executionIdsJson: '["exec-findings-1"]',
                experimentId: TEST_EXPERIMENT.id,
                experimentVersion: TEST_EXPERIMENT.version,
                assetReferencesJson: JSON.stringify(TEST_EXPERIMENT.references)
            },
            finding: null
        }];
        return { records: [{ executionId: "exec-findings-1" }] };
    }
});

const nextTurn = () => new Promise(resolve => setImmediate(resolve));
const flush = async () => { for (let i = 0; i < 6; i++) await nextTurn(); };

elements.analysisTab.dispatch("click");
await flush();
assert.equal(calls.renders.length, 1);
assert.equal(elements.generateFindingsButton.disabled, false);
console.log("PASS: the Analysis workspace enables findings generation when saved executions are available.");

elements.generateFindingsButton.dispatch("click");
await flush();
assert.equal(calls.llm, 1);
assert.equal(calls.assessmentModelConfig.providerRequest.think, false, "Persisted assessment provenance receives the analysis-specific request profile.");
assert.equal(modelConfig.providerRequest, undefined, "The shared model profile remains unchanged.");
assert.deepEqual(calls.writes, ["WRITE:exec-findings-1"]);
assert.equal(calls.renders.length, 2, "The view is reloaded from persisted findings after the analysis call.");
assert.equal(calls.renders[1].totals.executionCount, 1, "The observed-outcome totals remain available to the combined renderer model.");
assert.equal(calls.renders[1].totals.assessmentCount, 1, "The findings totals are merged with the observed-outcome totals.");
assert.equal(elements.schemaSelect.disabled, true, "Schema remains informational and is never an independent scope control.");
assert.equal(elements.findingsRunScope.disabled, false, "Findings run scope is restored after generation.");
assert.match(elements.scopeSummary.textContent, /1 analysed/);
assert.match(elements.status.textContent, /1 newly analysed/);
console.log("PASS: findings generation calls the LLM, persists the execution-level assessment and reloads the Analysis view.");

// A legacy schema-only Findings Analysis run is not valid provenance for the
// selected Experiment, even when the assessment/model versions otherwise match.
rows[0].analysisRecords[0].findingsAnalysisRun.experimentId = undefined;
elements.generateFindingsButton.dispatch("click");
await flush();
assert.equal(calls.llm, 2, "A schema-only Stage 2 assessment must be reassessed under the selected Experiment.");
assert.equal(rows[0].analysisRecords[0].findingsAnalysisRun.experimentId, TEST_EXPERIMENT.id);
console.log("PASS: schema-only Findings Analysis provenance is not reused across the Experiment isolation boundary.");

// The same execution/model profile is not analysed again after its experiment-scoped assessment is persisted.
elements.generateFindingsButton.dispatch("click");
await flush();
assert.equal(calls.llm, 2);
assert.match(elements.status.textContent, /already have findings/);
console.log("PASS: completed experiment-scoped analysis is reused for the same execution, analysis version and model profile.");

// A changed prompt version invalidates the previous assessment and permits a fresh run.
rows[0].analysisRecords[0].assessment.promptVersion = 0;
elements.generateFindingsButton.dispatch("click");
await flush();
assert.equal(calls.llm, 3);
assert.equal(calls.writes.length, 3);
console.log("PASS: changing the findings prompt version triggers re-analysis.");

controller.destroy();
assert.equal(elements.generateFindingsButton.listeners.get("click").length, 0);
console.log("PASS: findings controller removes its event handlers on cleanup.");

// A syntactically invalid model response should trigger exactly one recovery
// request, while preserving the original request and persisting only a valid result.
const retryRows = withTestExperiment([{
    schemaId: "schema-v2",
    executionId: "exec-findings-retry-1",
    corpusClass: "core",
    definitionJson: schemaDefinition,
    question: "Drive from A to B",
    normalisedResultJson: "{}",
    thinkingContent: "A location property is singular.",
    finalContent: "{}",
    validationFindings: [],
    analysisRecords: []
}], TEST_EXPERIMENT);
const retryCalls = { requests: [], parses: 0, writes: [] };
const retryElements = {
    analysisTab: new FakeElement(),
    schemaSelect: new FakeElement(),
    corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
    refreshButton: new FakeElement(),
    generateFindingsButton: new FakeElement(),
    status: new FakeElement(),
    scopeSummary: new FakeElement(),
    chart: new FakeElement()
};
const retryController = installAnalysisWorkspace(retryElements, {
    experimentContext: createTestExperimentContext(),
    loadAvailableSchemas: async () => schemas,
    loadSchemaExecutions: async () => retryRows,
    loadRepository: async () => async (_cypher, parameters = {}) => ({
        records: parameters.schemaId ? retryRows : schemas
    }),
    loadIssueSynthesis: async () => [],
    modelBuilder: (_schema, executionRows) => ({
        schema: { name: "Journey", version: 2, rootObjectName: "Journey" },
        groups: [],
        leaves: [{ id: "property:origin.value", propertyName: "origin", propertyPath: "origin.value" }],
        middleNodes: [],
        links: [],
        totals: { executionCount: executionRows.length, structuredExecutionCount: executionRows.length, validationFindingCount: 0 }
    }),
    findingsModelBuilder: () => ({ findings: [], findingLinks: [], totals: { assessmentCount: 0, findingCount: 0 } }),
    renderer: () => {},
    loadAnalysisModelConfig: async () => modelConfig,
    findingsAnalysisRunFactory,
    findingsRequestBuilder: () => ({
        messages: [{ role: "system", content: "analysis" }, { role: "user", content: "evidence" }],
        jsonSchema: { type: "object" },
        modelConfig,
        analysisMetadata: { promptVersion: 1 }
    }),
    executeFindingsRequest: async request => {
        retryCalls.requests.push(request);
        return { transport: { success: true }, response: { normalised: { outcome: { httpSuccess: true } } } };
    },
    findingsResponseParser: () => {
        retryCalls.parses++;
        if (retryCalls.parses === 1) {
            const error = new Error("The findings model returned no final response content.");
            error.code = "MISSING_FINAL_CONTENT";
            error.details = { responseLength: 0, thinkingLength: 180, thinkingPresent: true, finishReason: "stop" };
            throw error;
        }
        return { overallJudgement: "no_clear_issue", summary: "Recovered response.", findings: [] };
    },
    assessmentBuilder: ({ executionRow, requestMetadata }) => ({
        executionId: executionRow.executionId,
        assessmentId: "assessment-retry-1",
        findings: [],
        analysisVersion: 1,
        promptVersion: 1,
        recoveryAttempt: requestMetadata.recoveryAttempt ?? 0,
        analysisModelProvider: modelConfig.model.provider,
        analysisModelTag: modelConfig.model.tag,
        analysisModelConfigId: modelConfig.id,
        analysisModelConfigVersion: modelConfig.version
    }),
    cypherBuilder: assessment => `WRITE:${assessment.executionId}`,
    persistAssessment: async cypher => {
        retryCalls.writes.push(cypher);
        retryRows[0].analysisRecords = [{ assessment: {
            assessmentId: "assessment-retry-1",
            analysisVersion: 1,
            promptVersion: 1,
            analysisModelProvider: modelConfig.model.provider,
            analysisModelTag: modelConfig.model.tag,
            analysisModelConfigId: modelConfig.id,
            analysisModelConfigVersion: modelConfig.version
        }, issue: null, correction: null }];
        return { records: [{ executionId: retryRows[0].executionId }] };
    }
});

retryElements.analysisTab.dispatch("click");
await flush();
retryElements.generateFindingsButton.dispatch("click");
await flush();
assert.equal(retryCalls.requests.length, 2, "Invalid JSON should cause one additional model request.");
assert.equal(retryCalls.requests[0].messages.length, 2, "The original request remains unchanged.");
assert.equal(retryCalls.requests[1].messages.length, 3, "The retry appends one recovery instruction.");
assert.equal(retryCalls.writes.length, 1, "Only the successfully parsed retry is persisted.");
assert.match(retryElements.status.textContent, /1 retried/);
assert.match(retryElements.status.textContent, /0 failed/);
retryController.destroy();
console.log("PASS: missing final findings content is retried once and only a valid recovered assessment is persisted.");

// Findings Analysis has its own safe-boundary Run/Pause/Stop state machine.
// Pause waits for the current assessment to be persisted; Stop prevents any
// subsequent execution from starting while retaining completed assessments.
{
    const nextDeferred = () => {
        let resolve;
        const promise = new Promise(done => { resolve = done; });
        return { promise, resolve };
    };
    const waitForTurns = async (count = 12) => {
        for (let index = 0; index < count; index++) await new Promise(resolve => setImmediate(resolve));
    };

    const controlSchema = { schemaId: "schema-findings-controls", name: "Journey", version: 2, hash: "controls", executionCount: 2 };
    const controlRows = withTestExperiment(["exec-control-1", "exec-control-2"].map(executionId => ({
        schemaId: controlSchema.schemaId,
        executionId,
        corpusClass: "core",
        definitionJson: schemaDefinition,
        question: "Journey question",
        normalisedResultJson: "{}",
        thinkingContent: "",
        finalContent: "{}",
        validationFindings: [],
        analysisRecords: []
    })), TEST_EXPERIMENT);
    const controlElements = {
        analysisTab: new FakeElement(),
        schemaSelect: new FakeElement(),
    corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
        findingsRunScope: new FakeElement(),
        refreshButton: new FakeElement(),
        generateFindingsButton: new FakeElement(),
        findingsPauseButton: new FakeElement(),
        findingsStopButton: new FakeElement(),
        status: new FakeElement(),
        scopeSummary: new FakeElement(),
        chart: new FakeElement(),
        issueSynthesisConsole: new FakeElement(),
        issueSynthesisConsoleOutput: new FakeElement(),
        issueSynthesisConsoleCount: new FakeElement()
    };
    controlElements.findingsRunScope.value = "all";
    const requestStarted = [nextDeferred(), nextDeferred()];
    const requestRelease = [nextDeferred(), nextDeferred()];
    const controlCalls = { llm: 0, persisted: [] };
    const controlModelConfig = { id: "profile-findings-controls", version: 1, model: { provider: "ollama", tag: "qwen3.5:4b" } };

    const controlController = installAnalysisWorkspace(controlElements, {
        experimentContext: createTestExperimentContext(),
        loadAvailableSchemas: async () => [controlSchema],
        loadSchemaExecutions: async () => controlRows,
        loadRepository: async () => async (_cypher, parameters = {}) => ({ records: parameters.schemaId ? controlRows : [controlSchema] }),
        loadSemanticDescriptions: async () => ({ descriptions: {}, errors: [] }),
        loadIssueSynthesis: async () => [],
        loadPersistenceFirstGroupRows: async () => [],
        modelBuilder: (_schema, executionRows) => ({ schema: { name: "Journey", version: 2 }, groups: [], leaves: [], middleNodes: [], links: [], totals: { executionCount: executionRows.length, structuredExecutionCount: executionRows.length, validationFindingCount: 0 } }),
        findingsModelBuilder: executionRows => ({ findings: [], findingLinks: [], totals: { assessmentCount: executionRows.length, findingCount: 0 } }),
        persistenceFirstGroupModelBuilder: () => ({ issueGroups: [], groups: [], middleNodes: [], links: [], totals: { underlyingIssueCount: 0, interventionCount: 0 } }),
        renderer: () => {},
        loadAnalysisModelConfig: async () => controlModelConfig,
        findingsAnalysisRunFactory,
        findingsRequestBuilder: ({ executionRow }) => ({
            modelConfig: controlModelConfig,
            analysisMetadata: { analysisType: "findings", executionId: executionRow.executionId }
        }),
        executeFindingsRequest: async () => {
            const index = controlCalls.llm++;
            requestStarted[index]?.resolve();
            await requestRelease[index]?.promise;
            return { transport: { success: true }, response: { normalised: { outcome: { httpSuccess: true } } } };
        },
        findingsResponseParser: () => ({ overallJudgement: "no_clear_issue", summary: "No material issue.", findings: [] }),
        assessmentBuilder: ({ executionRow }) => ({
            executionId: executionRow.executionId,
            assessmentId: `assessment-${executionRow.executionId}`,
            findingCount: 0,
            analysisVersion: 1,
            promptVersion: 1,
            analysisModelProvider: controlModelConfig.model.provider,
            analysisModelTag: controlModelConfig.model.tag,
            analysisModelConfigId: controlModelConfig.id,
            analysisModelConfigVersion: controlModelConfig.version
        }),
        cypherBuilder: assessment => `WRITE:${assessment.executionId}`,
        persistAssessment: async cypher => {
            controlCalls.persisted.push(cypher);
            const executionId = cypher.slice("WRITE:".length);
            const row = controlRows.find(item => item.executionId === executionId);
            row.analysisRecords = [{ assessment: {
                assessmentId: `assessment-${executionId}`,
                analysisVersion: 1,
                promptVersion: 1,
                analysisModelProvider: controlModelConfig.model.provider,
                analysisModelTag: controlModelConfig.model.tag,
                analysisModelConfigId: controlModelConfig.id,
                analysisModelConfigVersion: controlModelConfig.version
            }, finding: null }];
            return { records: [{ executionId }] };
        }
    });

    controlElements.analysisTab.dispatch("click");
    await waitForTurns();
    assert.equal(controlElements.generateFindingsButton.textContent, "▶ Run Findings Analysis");
    assert.equal(controlElements.findingsPauseButton.disabled, true);
    assert.equal(controlElements.findingsStopButton.disabled, true);

    controlElements.generateFindingsButton.dispatch("click");
    await requestStarted[0].promise;
    assert.equal(controlElements.generateFindingsButton.disabled, true);
    assert.equal(controlElements.findingsPauseButton.disabled, false);
    assert.equal(controlElements.findingsStopButton.disabled, false);

    controlElements.findingsPauseButton.dispatch("click");
    assert.equal(controlElements.findingsPauseButton.textContent, "Ⅱ Pausing…");
    requestRelease[0].resolve();
    await waitForTurns();
    assert.deepEqual(controlCalls.persisted, ["WRITE:exec-control-1"]);
    assert.equal(controlElements.generateFindingsButton.disabled, false);
    assert.equal(controlElements.generateFindingsButton.textContent, "▶ Resume Findings Analysis");
    assert.equal(controlElements.findingsPauseButton.disabled, true);
    assert.equal(controlElements.findingsStopButton.disabled, false);
    assert.match(controlElements.status.textContent, /paused before execution 2 of 2/i);

    controlElements.generateFindingsButton.dispatch("click");
    await requestStarted[1].promise;
    controlElements.findingsStopButton.dispatch("click");
    assert.equal(controlElements.findingsStopButton.textContent, "■ Stopping…");
    requestRelease[1].resolve();
    await waitForTurns(20);

    assert.equal(controlCalls.llm, 2, "Stop must prevent any request after the active execution assessment.");
    assert.deepEqual(controlCalls.persisted, ["WRITE:exec-control-1", "WRITE:exec-control-2"]);
    assert.match(controlElements.status.textContent, /Findings Analysis stopped/i);
    assert.equal(controlElements.generateFindingsButton.textContent, "▶ Run Findings Analysis");
    assert.equal(controlElements.findingsPauseButton.disabled, true);
    assert.equal(controlElements.findingsStopButton.disabled, true);
    controlController.destroy();
}
console.log("PASS: Findings Analysis uses the same safe-boundary Run/Pause/Stop behaviour and retains completed assessments.");
