import assert from "node:assert/strict";

import { formatIssueSynthesisConsoleLine, installAnalysisWorkspace } from "../js/analysis/analysisController.js";


class FakeElement {
    constructor() {
        this.listeners = new Map();
        this.children = [];
        this.dataset = {};
        this.disabled = false;
        this.hidden = false;
        this.checked = false;
        this.type = "";
        this.className = "";
        this.attributes = {};
        this.value = "";
        this._textContent = "";
    }

    get textContent() {
        return this.children.length
            ? this.children.map(child => child.textContent ?? "").join("")
            : this._textContent;
    }

    set textContent(value) {
        this._textContent = String(value ?? "");
        this.children = [];
    }

    get value() {
        return this._value;
    }
    set value(value) { this._value = value; }
    get textContent() {
        return this.children.length ? this.children.map(child => child.textContent ?? "").join("") : this._textContent;
    }
    set textContent(value) { this._textContent = String(value ?? ""); this.children = []; }
    setAttribute(name, value) { this.attributes[name] = String(value); }

    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }

    removeEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        this.listeners.set(type, listeners.filter(item => item !== listener));
    }

    dispatch(type) {
        for (const listener of this.listeners.get(type) ?? []) {
            listener({ type });
        }
    }

    replaceChildren(...children) {
        this.children = [...children];
    }

    append(...children) {
        this.children.push(...children);
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }

    get firstElementChild() {
        return this.children[0] ?? null;
    }

    remove() {
        this.removed = true;
    }
}


globalThis.document = {
    createElement() {
        return new FakeElement();
    }
};

const elements = {
    analysisTab: new FakeElement(),
    validationFailureComparison: new FakeElement(),
    validationFailureEventsButton: new FakeElement(),
    validationFailureEventsNav: new FakeElement(),
    schemaSelect: new FakeElement(),
    corpusPopulationSelect: Object.assign(new FakeElement(), { value: "asset_development" }),
    refreshButton: new FakeElement(),
    generateFindingsButton: new FakeElement(),
    findingsRunScope: new FakeElement(),
    issueSynthesisConsole: new FakeElement(),
    issueSynthesisConsoleOutput: new FakeElement(),
    issueSynthesisConsoleCount: new FakeElement(),
    status: new FakeElement(),
    scopeSummary: new FakeElement(),
    chart: new FakeElement()
};

const schemas = [
    { schemaId: "schema-v2", name: "Journey", version: 2, hash: "abcdef012345", executionCount: 3 },
    { schemaId: "schema-v1", name: "Journey", version: 1, hash: "123456789abc", executionCount: 2 }
];

const queriedSchemas = [];
const queriedExperiments = [];
let currentExperiment = {
    id: "journey-baseline",
    version: 4,
    name: "Journey Baseline",
    references: { schema: { id: "journey-interpreter", version: 2 } },
    assets: { schema: { id: "journey-interpreter", version: 2 } }
};
let experimentListener = null;
const experimentContext = {
    getCurrent: () => currentExperiment,
    getAvailableExperiments: () => [
        { id: "guidance-isolation", version: 6, label: "Guidance isolation · v6" }
    ],
    subscribe(listener) { experimentListener = listener; return () => { experimentListener = null; }; }
};
const renderedModels = [];
const inspectionCalls = [];
let latestRenderOptions = null;
const persistedAssessments = [];
const inspectionController = {
    clear() {},
    inspect(selection, context) { inspectionCalls.push({ selection, context }); },
    destroy() {}
};

const controller = installAnalysisWorkspace(elements, {
    experimentContext,
    loadRepository: async () => async (cypher, parameters = {}) => {
        if (cypher.includes("count(DISTINCT execution)")) return { records: schemas };
        queriedExperiments.push(`${parameters.experimentId}@${parameters.experimentVersion}`);
        const schemaId = Number(parameters.experimentVersion) === 4 ? "schema-v2" : "schema-v1";
        queriedSchemas.push(schemaId);
        return {
            records: [{
                experimentId: parameters.experimentId,
                experimentVersion: parameters.experimentVersion,
                assetReferencesJson: JSON.stringify(currentExperiment.references),
                schemaId,
                definitionJson: JSON.stringify({ version: schemaId === "schema-v2" ? 2 : 1 }),
                executionId: `execution-${schemaId}`,
                corpusClass: "core",
                question: "Test journey question",
                analysisRecords: [],
                validationFindings: []
            }]
        };
    },
    loadSemanticDescriptions: async () => ({
        descriptions: { locationName: "Semantic meaning from the active semantics asset." },
        errors: []
    }),
    loadIssueSynthesis: async () => [],
    modelBuilder: (schemaDefinition, _executionRows, semanticDescriptions) => ({
        schema: JSON.parse(schemaDefinition),
        semanticDescription: semanticDescriptions.locationName,
        links: [{ count: 1 }],
        totals: {
            executionCount: 3,
            structuredExecutionCount: 2,
            validationFindingCount: 1
        }
    }),
    findingsModelBuilder: () => ({
        findings: [],
        findingLinks: [],
        totals: { assessmentCount: 0, findingCount: 0 }
    }),
    renderer: (_chart, model, renderOptions) => {
        renderedModels.push(model);
        latestRenderOptions = renderOptions;
    },
    loadAnalysisModelConfig: async () => ({
        id: "findings-profile-test",
        version: 1,
        model: { provider: "ollama", tag: "lfm3:1.7b" },
        parameters: { temperature: 0.1 }
    }),
    findingsAnalysisRunFactory: async ({ executionRows }) => ({
        analysisRunId: `test-findings-run-${executionRows.map(row => row.executionId).join("-")}`,
        updateStatus: async () => ({ status: "COMPLETED" })
    }),
    findingsRequestBuilder: ({ modelConfig }) => ({
        model: modelConfig.model.tag,
        modelConfig,
        analysisMetadata: { analysisVersion: 4, promptVersion: 3 }
    }),
    executeFindingsRequest: async () => ({
        transport: { success: true },
        response: { normalised: {
            outcome: { httpSuccess: true, finishReason: "stop" },
            performance: { tokenUsage: { promptTokens: 23, outputTokens: 7 } }
        } }
    }),
    findingsResponseParser: () => ({ findings: [{ title: "Test finding" }] }),
    assessmentBuilder: () => ({ assessmentId: "assessment-test", findingCount: 1 }),
    cypherBuilder: () => "persist test assessment",
    persistAssessment: async () => { persistedAssessments.push("committed"); },
    loadValidationFailureComparisonRows: async (_executeReadQuery, scopes, filters, paging) => ({
        readModel: { id: "validation-failure.comparison", version: 1 },
        records: [{
            experimentId: "guidance-isolation",
            experimentVersion: 6,
            analysisRunId: "historical-guidance-run-6",
            analysisPurpose: "asset_development",
            executionCount: 1,
            stage: "pattern_association",
            validationCode: "INVALID_EVIDENCE_REFERENCE",
            provider: "ollama",
            modelTag: "qwen3.5:4b",
            modelConfigId: "cfg-guidance-6",
            failedAttemptCount: 1,
            requestCount: 1,
            initialAttemptFailureCount: 1,
            recoveryAttemptFailureCount: 0,
            recoveredFailureCount: 1,
            unrecoveredFailureCount: 0
        }],
        paging: { skip: paging.skip, limit: paging.limit, hasMore: false }
    }),
    loadPersistenceFirstGroupRowsForAnalysisRun: async (_executeReadQuery, analysisRunId) => [{
        analysisRun: { analysisRunId },
        validationFailureEvents: [{ validationFailureEventId: "event-guidance-6", id: "event-guidance-6" }]
    }],
    persistenceFirstGroupModelBuilder: rows => ({
        analysisRun: rows[0]?.analysisRun ?? null,
        validationFailureEvents: rows[0]?.validationFailureEvents ?? []
    }),
    inspectionController
});


const formattedProgressLine = formatIssueSynthesisConsoleLine("INFO", "LLM request started", {
    at: "2026-12-06T07:38:01.581Z",
    progress: "3/8",
    stage: "finding_batch",
    requestId: "finding-batch-request-3"
});
assert.equal(
    formattedProgressLine,
    "2026-12-06T07:38:01.581Z [INFO] LLM request started | progress 3/8 | stage=finding_batch | requestId=finding-batch-request-3"
);
assert.match(formatIssueSynthesisConsoleLine("INFO", "Analyse Findings started", { at: "2026-12-06T07:38:01.581Z", executionCount: 8 }), /\[INFO\] Analyse Findings started \| executionCount=8/);
console.log("PASS: Analysis Console places total-work progress immediately after each event name.");

async function waitForCondition(predicate, description, timeoutMs = 2000) {
    const deadline = Date.now() + timeoutMs;
    while (!predicate()) {
        if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${description}.`);
        await new Promise(resolve => setTimeout(resolve, 2));
    }
}


// Opening Analysis loads available schema versions and then the default version.
elements.analysisTab.dispatch("click");
await waitForCondition(
    () => elements.schemaSelect.children.length === 1 && elements.status.dataset.state === "ready",
    "the initial Experiment-scoped Analysis view to finish loading"
);

assert.equal(elements.schemaSelect.children.length, 1);
assert.equal(elements.schemaSelect.value, "schema-v2");
assert.equal(elements.schemaSelect.disabled, true);
assert.deepEqual(queriedSchemas, ["schema-v2"]);
assert.deepEqual(queriedExperiments, ["journey-baseline@4"]);
assert.equal(renderedModels.length, 1);
assert.equal(renderedModels[0].schema.version, 2);
assert.equal(renderedModels[0].semanticDescription, "Semantic meaning from the active semantics asset.");
assert.match(elements.scopeSummary.textContent, /Asset development · Core 1 \+ Extended 0/);
assert.equal(elements.status.dataset.state, "ready");
assert.equal(elements.refreshButton.disabled, false);
assert.equal(typeof latestRenderOptions.onInspect, "function");
latestRenderOptions.onInspect({ entityType: "schemaProperty", entityId: "property:locationName.value" });
assert.equal(inspectionCalls.length, 1);
assert.equal(inspectionCalls[0].selection.entityType, "schemaProperty");
assert.equal(JSON.parse(inspectionCalls[0].context.schemaDefinition).version, 2);
assert.equal(inspectionCalls[0].context.executionRows.length, 1);
console.log("PASS: opening Analysis wires semantic Sankey selections to the inspection controller with loaded source context.");
console.log("PASS: opening Analysis loads schema choices and renders the default schema scope.");



// Inspecting a comparison row must immediately select its first validation
// failure event; leaving the Inspector on the generic Sankey prompt is ambiguous.
function findDescendants(root, predicate) {
    const matches = predicate(root) ? [root] : [];
    return [...matches, ...(root.children ?? []).flatMap(child => findDescendants(child, predicate))];
}
const comparisonCheckbox = findDescendants(elements.validationFailureComparison, item => item.type === "checkbox")[0];
assert.ok(comparisonCheckbox, "The comparison should expose its explicitly selectable Experiment version.");
comparisonCheckbox.checked = true;
const comparisonRunButton = findDescendants(elements.validationFailureComparison, item => item.className === "validation-failure-comparison-run")[0];
comparisonRunButton.dispatch("click");
await waitForCondition(
    () => findDescendants(elements.validationFailureComparison, item => item.className === "validation-failure-comparison-inspect").length === 1,
    "the historical validation-failure comparison row to render"
);
const comparisonInspectButton = findDescendants(elements.validationFailureComparison, item => item.className === "validation-failure-comparison-inspect")[0];
comparisonInspectButton.dispatch("click");
await waitForCondition(
    () => inspectionCalls.some(call => call.selection.entityType === "validationFailureEvent"),
    "the first historical validation-failure event to be selected in the Inspector"
);
const historicalEventSelection = inspectionCalls.find(call => call.selection.entityType === "validationFailureEvent");
assert.equal(historicalEventSelection.selection.entityId, "event-guidance-6");
assert.equal(historicalEventSelection.context.issueInterventionModel.validationFailureEvents.length, 1);
assert.equal(elements.validationFailureEventsNav.hidden, false, "Event navigation remains available for additional events.");
console.log("PASS: Inspect events from a comparison row automatically opens the first event while retaining the historical event navigation list.");

// Changing Current Experiment rebuilds the view; schema is no longer an independent scope selector.
currentExperiment = {
    ...currentExperiment,
    version: 1,
    references: { schema: { id: "journey-interpreter", version: 1 } },
    assets: { schema: { id: "journey-interpreter", version: 1 } }
};
experimentListener({ type: "selected", current: currentExperiment });
await waitForCondition(
    () => queriedExperiments.length === 2 && renderedModels.length === 2,
    "the Analysis view to reload after switching Current Experiment"
);

assert.deepEqual(queriedSchemas, ["schema-v2", "schema-v1"]);
assert.deepEqual(queriedExperiments, ["journey-baseline@4", "journey-baseline@1"]);
assert.equal(renderedModels.length, 2);
assert.equal(renderedModels[1].schema.version, 1);
console.log("PASS: changing Current Experiment reloads only that Experiment's execution evidence; schema is informational.");

// The explicit Analyse findings button also opens the shared Analysis Console
// and reports its per-execution LLM work with progress n/N before request details.
elements.findingsRunScope.value = "all";
await controller.generateFindings();
assert.equal(elements.issueSynthesisConsole.open, true);
assert.equal(persistedAssessments.length, 1);
const findingsConsoleLines = elements.issueSynthesisConsoleOutput.children.map(line => line.children.map(part => part.textContent).join(" "));
assert.match(findingsConsoleLines[0], /Findings Analysis started/);
assert.ok(findingsConsoleLines.some(line => line.includes("Findings execution plan created | progress 0/1")));
assert.ok(findingsConsoleLines.some(line => line.includes("LLM request started | progress 1/1 | stage=execution_finding_assessment | executionId=execution-schema-v1")));
assert.ok(findingsConsoleLines.some(line => line.includes("LLM response validated | progress 1/1")));
assert.ok(findingsConsoleLines.some(line => line.includes("Finding assessment committed | progress 1/1")));
assert.ok(findingsConsoleLines.some(line => line.includes("Findings Analysis completed | progress 1/1")));
console.log("PASS: Analyse findings opens the Analysis Console and logs per-execution request, validation and persistence progress.");


controller.destroy();
assert.equal(elements.analysisTab.listeners.get("click").length, 0);
assert.equal(experimentListener, null);
console.log("PASS: Analysis controller removes its event handlers on cleanup.");
