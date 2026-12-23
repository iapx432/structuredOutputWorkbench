import assert from "node:assert/strict";
import { installAnalysisWorkspace } from "../js/analysis/analysisController.js";
import { TEST_EXPERIMENT, createTestExperimentContext, withTestExperiment, withFrozenFindingsScope } from "./helpers/experimentContextFixture.mjs";
import { LIST_ANALYSIS_SCHEMAS_CYPHER, LOAD_SCHEMA_EXECUTIONS_CYPHER } from "../js/analysis/analysisRepository.js";

class FakeElement {
    constructor() {
        this.listeners = new Map();
        this.children = [];
        this.dataset = {};
        this.disabled = false;
        this._value = "";
        this._textContent = "";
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
    dispatch(type) {
        for (const listener of this.listeners.get(type) ?? []) listener({ type });
    }
    replaceChildren(...items) { this.children = [...items]; }
    append(...items) { this.children.push(...items); }
    appendChild(item) { this.children.push(item); return item; }
    get firstElementChild() { return this.children[0] ?? null; }
    remove() { this.removed = true; }
}

globalThis.document = { createElement: () => new FakeElement() };

const elements = {
    analysisTab: new FakeElement(),
    schemaSelect: new FakeElement(),
    corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
    refreshButton: new FakeElement(),
    status: new FakeElement(),
    scopeSummary: new FakeElement(),
    chart: new FakeElement(),
    validationFailureEventsButton: new FakeElement(),
    validationFailureEventsNav: new FakeElement()
};
const schemas = [{ schemaId: "schema-pf", name: "Journey", version: 2, hash: "abcd1234", executionCount: 1 }];
const executions = withFrozenFindingsScope(withTestExperiment([{
    schemaId: "schema-pf",
    schemaName: "Journey",
    schemaVersion: 2,
    definitionJson: JSON.stringify({ version: 2, rootObject: "Journey", objects: { Journey: { type: "object", members: {} } } }),
    executionId: "execution-pf",
    corpusClass: "core",
    startedAt: "2026-12-05T22:00:00.000Z",
    normalisedResultJson: "{}",
    analysisRecords: [{ assessment: { assessmentId: "assessment-pf" }, finding: {
        findingId: "source-finding-pf", category: "structural", targetAssetType: "schema",
        title: "Origin and destination are not distinguished", description: "The schema exposes only one location member.",
        recommendationTitle: "Introduce endpoint roles", recommendationText: "Add separate origin and destination members.",
        disposition: "change", priority: "high", confidence: 0.9,
        affectedPropertyPathsJson: "[]", relatedOutcomeIdsJson: "[]"
    } }]
}], TEST_EXPERIMENT), "schema-pf");
const projectionRows = [{
    analysisRun: { analysisRunId: "analysis-run-pf", schemaId: "schema-pf", status: "COMPLETED" },
    groupingRun: { groupingRunId: "grouping-run-pf", status: "COMPLETED" },
    groupingResult: { groupingResultId: "grouping-result-pf", complete: true, candidateCount: 1, completedAssessmentCount: 0 },
    issueGroups: [{
        issueGroup: { issueGroupId: "issue-group-pf", groupingRunId: "grouping-run-pf", membershipCount: 1 },
        members: [{
            membership: { groupMembershipId: "membership-pf", membershipRole: "SINGLETON" },
            candidate: { candidateId: "candidate-pf", candidateRef: "CAND001", title: "The location property is overloaded", description: "The model must distinguish origin from destination.", categoriesJson: '["structural"]' },
            categoryAssignments: [{ category: "structural" }],
            interventionProposals: [{ interventionProposalId: "proposal-pf", candidateId: "candidate-pf", title: "Add origin and destination", description: "Use separate schema members.", targetAssetType: "schema", disposition: "change", priority: "high", confidence: 0.92 }],
            sourceOccurrences: [{ findingId: "source-finding-pf", executionId: "execution-pf" }]
        }]
    }],
    patternOutcomes: [],
    groupingConflicts: [],
    candidateDispositions: [{ candidateId: "candidate-pf", disposition: "SINGLETON", issueGroupId: "issue-group-pf" }],
    runCandidates: [{ candidateId: "candidate-pf", candidateRef: "CAND001", title: "The location property is overloaded", description: "The model must distinguish origin from destination." }],
    validationFailureEvents: [{
        event: {
            llmExecutionAttemptId: "attempt-navigation-pf",
            validationFailureEventId: "attempt-navigation-pf",
            isValidationFailure: true,
            validationFailureCode: "INVALID_EVIDENCE_REFERENCE",
            validationFailureSummary: "Unknown evidence reference.",
            validationFailureAt: "2026-12-10T07:24:01.886Z",
            validationFailureDetailsJson: JSON.stringify({ analysisRunId: "analysis-run-pf", message: "Unknown evidence reference." }),
            affectedCandidateIdsJson: '["candidate-pf"]',
            affectedCandidateRefsJson: '["CAND001"]',
            affectedPatternRefsJson: '["PAT001"]',
            affectedPatternSnapshotIdsJson: '[]',
            affectedEvidenceRefsJson: '["title"]',
            stage: "pattern_association",
            attemptNumber: 2,
            status: "FAILED",
            requestJson: '{"messages":[]}',
            responseText: '{"error":"rejected"}'
        },
        request: { findingBatchRequestId: "request-pf" },
        batch: { findingBatchId: "batch-pf" },
        patternSnapshots: [],
        requestAttempts: [{ llmExecutionAttemptId: "attempt-navigation-pf", stage: "pattern_association", attemptNumber: 2, status: "FAILED" }]
    }]
}];
const renderedModels = [];
const inspectionCalls = [];
const inspectionController = {
    clear() {},
    inspect(selection, context) { inspectionCalls.push({ selection, context }); },
    destroy() {}
};

const controller = installAnalysisWorkspace(elements, {
    experimentContext: createTestExperimentContext(),
    loadAvailableSchemas: async () => schemas,
    loadSchemaExecutions: async () => executions,
    loadRepository: async () => async cypher => ({
        records: cypher === LIST_ANALYSIS_SCHEMAS_CYPHER ? schemas
            : cypher === LOAD_SCHEMA_EXECUTIONS_CYPHER ? executions
                : []
    }),
    loadPersistenceFirstGroupRows: async () => projectionRows,
    loadSemanticDescriptions: async () => ({ descriptions: {}, errors: [] }),
    modelBuilder: () => ({
        schema: { name: "Journey", version: 2, rootObjectName: "Journey" },
        groups: [], leaves: [], middleNodes: [], links: [],
        totals: { executionCount: 1, structuredExecutionCount: 1, validationFindingCount: 0 }
    }),
    findingsModelBuilder: () => ({
        findings: [{ id: "finding:source", label: "Location ambiguity", category: "structural", count: 1, instances: [{ findingId: "source-finding-pf", executionId: "execution-pf" }] }],
        findingLinks: [],
        totals: { assessmentCount: 1, findingCount: 1 }
    }),
    renderer: (_chart, model, options) => renderedModels.push({ model, options }),
    inspectionController
});

function nextTurn() { return new Promise(resolve => setImmediate(resolve)); }
elements.analysisTab.dispatch("click");
await nextTurn();
await nextTurn();

assert.equal(renderedModels.length, 1);
assert.equal(renderedModels[0].model.issueGroups.length, 1);
assert.equal(renderedModels[0].model.issueGroups[0].id, "issue-group-pf");
assert.equal(renderedModels[0].model.issueGroups[0].interventions[0].id, "proposal-pf");
assert.match(elements.scopeSummary.textContent, /1 IssueGroups/);
assert.match(elements.status.textContent, /Persisted IssueGroups/);
renderedModels[0].options.onInspect({ entityType: "issueGroup", entityId: "issue-group-pf" });
assert.equal(inspectionCalls.length, 1);
assert.equal(inspectionCalls[0].selection.entityType, "issueGroup");
assert.equal(inspectionCalls[0].context.persistenceFirstGroupRows, projectionRows);
assert.equal(elements.validationFailureEventsButton.hidden, false);
assert.equal(elements.validationFailureEventsButton.textContent, "Validation failure events (1)");
elements.validationFailureEventsButton.dispatch("click");
assert.equal(elements.validationFailureEventsNav.hidden, false);
assert.equal(elements.validationFailureEventsNav.children.length, 1);
elements.validationFailureEventsNav.children[0].dispatch("click");
assert.equal(inspectionCalls[1].selection.entityType, "validationFailureEvent");
assert.equal(inspectionCalls[1].selection.entityId, "attempt-navigation-pf");
assert.equal(elements.validationFailureEventsNav.hidden, true);

controller.destroy();
console.log("PASS: Analysis loads the latest persistence-first IssueGroup projection and supplies it to Sankey inspection.");

// A completed persistence-first run must immediately reload the persisted
// grouping projection rather than leave a stale pre-run evidence view.
const refreshElements = {
    analysisTab: new FakeElement(),
    schemaSelect: new FakeElement(),
    corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
    refreshButton: new FakeElement(),
    status: new FakeElement(),
    scopeSummary: new FakeElement(),
    chart: new FakeElement(),
    synthesizeIssuesButton: new FakeElement(),
    issueSynthesisConsole: { open: false },
    issueSynthesisConsoleOutput: new FakeElement()
};
let runnerCompleted = false;
let groupLoadCount = 0;
const refreshModels = [];
const refreshController = installAnalysisWorkspace(refreshElements, {
    experimentContext: createTestExperimentContext(),
    loadAvailableSchemas: async () => schemas,
    loadSchemaExecutions: async () => executions,
    loadRepository: async () => async cypher => ({
        records: cypher === LIST_ANALYSIS_SCHEMAS_CYPHER ? schemas
            : cypher === LOAD_SCHEMA_EXECUTIONS_CYPHER ? executions
                : []
    }),
    loadPersistenceFirstGroupRows: async () => {
        groupLoadCount++;
        return runnerCompleted ? projectionRows : [];
    },
    loadSemanticDescriptions: async () => ({ descriptions: {}, errors: [] }),
    modelBuilder: () => ({
        schema: { name: "Journey", version: 2, rootObjectName: "Journey" },
        groups: [], leaves: [], middleNodes: [], links: [], totals: { executionCount: 1 }
    }),
    findingsModelBuilder: () => ({
        findings: [{ id: "finding:source", label: "Location ambiguity", category: "structural", count: 1, instances: [{ findingId: "source-finding-pf", executionId: "execution-pf" }] }],
        findingLinks: [], totals: { assessmentCount: 1, findingCount: 1 }
    }),
    renderer: (_chart, model) => refreshModels.push(model),
    loadAnalysisModelConfig: async () => ({ id: "model-config-pf", model: { provider: "ollama", tag: "lfm3:1.7b" } }),
    loadPersistenceFirstNeo4jClient: async () => ({ executeQuery: async () => ({ records: [] }) }),
    persistenceFirstAnalysisRunner: async ({ executionRows, schema, onEvent }) => {
        assert.equal(executionRows.length, 1);
        assert.equal(schema.schemaId, "schema-pf");
        const startConsole = refreshElements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n");
        assert.match(startConsole, /Intervention Analysis started/,
            "The console should receive a start event before the long-running orchestrator is invoked.");
        onEvent({
            level: "INFO",
            event: "LLM request started",
            at: "2026-12-06T07:38:01.581Z",
            details: { progress: "1/3", stage: "finding_batch", requestId: "test-request-1" }
        });
        runnerCompleted = true;
        return {
            status: "COMPLETED",
            analysisRunId: "analysis-run-pf-completed",
            totals: { patterns: 1, candidates: 1, comparisons: 0, groups: 1 }
        };
    }
});
refreshElements.analysisTab.dispatch("click");
for (let index = 0; index < 6; index++) await nextTurn();
assert.equal(refreshModels.length, 1, "The initial Analysis workspace load should render once.");
assert.equal(refreshElements.synthesizeIssuesButton.disabled, false);
assert.equal(refreshModels.length, 1);
assert.equal(refreshModels[0].issueGroups.length, 0);
refreshElements.synthesizeIssuesButton.dispatch("click");
for (let index = 0; index < 8; index++) await nextTurn();
assert.equal(groupLoadCount, 2, "The projection should be loaded once on initial view and once after a completed run.");
assert.equal(refreshModels.length, 2);
assert.equal(refreshModels[1].issueGroups.length, 1);
assert.equal(refreshModels[1].issueGroups[0].id, "issue-group-pf");
assert.match(refreshElements.status.textContent, /current evidence view has been refreshed from the persisted GroupingResult/);
assert.equal(refreshElements.issueSynthesisConsole.open, true, "Starting issue analysis should open the Analysis Console automatically.");
assert.match(refreshElements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" ")).join("\n"), /2026-12-06T07:38:01\.581Z \[INFO\] LLM request started \| progress 1\/3 \| stage=finding_batch \| requestId=test-request-1/,
    "The console should expose LLM transaction progress before request details.");
refreshController.destroy();
console.log("PASS: the Analysis Console opens immediately, logs the run start and formats per-request progress near the beginning of the line.");
console.log("PASS: completing persistence-first analysis refreshes the Sankey from the persisted GroupingResult.");
