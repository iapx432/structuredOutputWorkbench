import assert from "node:assert/strict";
import { installAnalysisWorkspace } from "../js/analysis/analysisController.js";
import { TEST_EXPERIMENT, createTestExperimentContext, withTestExperiment } from "./helpers/experimentContextFixture.mjs";

class FakeElement {
    constructor() {
        this.listeners = new Map();
        this.children = [];
        this.dataset = {};
        this.disabled = false;
        this.hidden = false;
        this.checked = false;
        this.type = "";
        this.value = "";
        this._textContent = "";
        this.classList = { toggle() {} };
        this.attributes = new Map();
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
    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }
    removeEventListener(type, listener) {
        this.listeners.set(type, (this.listeners.get(type) ?? []).filter(item => item !== listener));
    }
    dispatch(type, event = {}) {
        for (const listener of this.listeners.get(type) ?? []) {
            listener({ type, target: this, ...event });
        }
    }
    replaceChildren(...children) { this.children = [...children]; }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    querySelectorAll(selector) {
        if (selector !== 'input[type="checkbox"]') return [];
        const found = [];
        const visit = node => {
            for (const child of node.children ?? []) {
                if (child.tagName === "input" && child.type === "checkbox") found.push(child);
                visit(child);
            }
        };
        visit(this);
        return found;
    }
    remove() { this.removed = true; }
}

globalThis.document = { createElement: tagName => Object.assign(new FakeElement(), { tagName }) };

const schema = { schemaId: "schema-corpus-test", name: "Journey", version: 2, hash: "corpus-hash", executionCount: 6 };
const executionRows = withTestExperiment([
    { schemaId: schema.schemaId, executionId: "core-1", corpusClass: "core", question: "Core question", definitionJson: '{"version":2}', analysisRecords: [] },
    { schemaId: schema.schemaId, executionId: "extended-a-1", corpusClass: "extended", questionId: "EXT-A", questionSetId: "journey-set", questionSetVersion: 2, question: "Extended question A", definitionJson: '{"version":2}', analysisRecords: [] },
    { schemaId: schema.schemaId, executionId: "extended-a-2", corpusClass: "extended", questionId: "EXT-A", questionSetId: "journey-set", questionSetVersion: 2, question: "Extended question A", definitionJson: '{"version":2}', analysisRecords: [] },
    { schemaId: schema.schemaId, executionId: "extended-b-1", corpusClass: "extended", questionId: "EXT-B", questionSetId: "journey-set", questionSetVersion: 2, question: "Extended question B", definitionJson: '{"version":2}', analysisRecords: [] },
    { schemaId: schema.schemaId, executionId: "outlier-1", corpusClass: "outlier", question: "Outlier question", definitionJson: '{"version":2}', analysisRecords: [] },
    { schemaId: schema.schemaId, executionId: "legacy-1", corpusClass: null, question: "Unclassified historical question", definitionJson: '{"version":2}', analysisRecords: [] }
], TEST_EXPERIMENT);

const elements = {
    analysisTab: new FakeElement(),
    schemaSelect: new FakeElement(),
    corpusPopulationSelect: new FakeElement(),
    corpusPopulationBanner: new FakeElement(),
    extendedQuestionSelection: new FakeElement(),
    extendedQuestionSummary: new FakeElement(),
    extendedQuestionOptions: new FakeElement(),
    findingsRunScope: new FakeElement(),
    refreshButton: new FakeElement(),
    generateFindingsButton: new FakeElement(),
    synthesizeIssuesButton: new FakeElement(),
    issueSynthesisPauseButton: new FakeElement(),
    issueSynthesisStopButton: new FakeElement(),
    issueSynthesisProgressRow: new FakeElement(),
    issueSynthesisProgress: new FakeElement(),
    issueSynthesisProgressText: new FakeElement(),
    issueSynthesisConsole: new FakeElement(),
    issueSynthesisConsoleOutput: new FakeElement(),
    issueSynthesisConsoleCount: new FakeElement(),
    status: new FakeElement(),
    scopeSummary: new FakeElement(),
    chart: new FakeElement()
};

const runSnapshots = [];
const processedExecutionIds = [];
const modelConfig = { id: "analysis-qwen", version: 1, model: { provider: "ollama", tag: "qwen3.5:4b" } };

const controller = installAnalysisWorkspace(elements, {
    experimentContext: createTestExperimentContext(),
    loadAvailableSchemas: async () => [schema],
    loadSchemaExecutions: async () => executionRows,
    loadRepository: async () => async (_cypher, parameters = {}) => ({ records: parameters.schemaId ? executionRows : [schema] }),
    loadSemanticDescriptions: async () => ({ descriptions: {}, errors: [] }),
    loadIssueSynthesis: async () => [],
    modelBuilder: () => ({ links: [], groups: [], leaves: [], middleNodes: [], totals: { executionCount: 0, structuredExecutionCount: 0, validationFindingCount: 0 } }),
    findingsModelBuilder: () => ({ findings: [], findingLinks: [], totals: { assessmentCount: 0, findingCount: 0 } }),
    issueInterventionModelBuilder: () => ({ groups: [], middleNodes: [], links: [], totals: { underlyingIssueCount: 0, interventionCount: 0 } }),
    renderer: () => {},
    loadAnalysisModelConfig: async () => modelConfig,
    findingsAnalysisRunFactory: async args => {
        runSnapshots.push({
            executionIds: args.executionRows.map(row => row.executionId),
            scopeCriteria: args.scopeCriteria
        });
        return {
            analysisRunId: `findings-run-${runSnapshots.length}`,
            updateStatus: async status => ({ status })
        };
    },
    findingsRequestBuilder: ({ executionRow }) => {
        processedExecutionIds.push(executionRow.executionId);
        return { model: modelConfig.model.tag, analysisMetadata: { analysisVersion: 1, promptVersion: 1 } };
    },
    executeFindingsRequest: async () => ({ transport: { success: true }, response: { normalised: { outcome: { httpSuccess: true } } } }),
    findingsResponseParser: () => ({ findings: [] }),
    assessmentBuilder: ({ executionRow }) => ({ assessmentId: `assessment-${executionRow.executionId}`, executionId: executionRow.executionId, findingCount: 0 }),
    cypherBuilder: () => "persist assessment",
    persistAssessment: async () => {}
});

const flush = async () => { for (let index = 0; index < 10; index++) await new Promise(resolve => setImmediate(resolve)); };

// The shipped UI requires an explicit population purpose; it does not silently default to Core.
elements.analysisTab.dispatch("click");
await flush();
assert.equal(elements.corpusPopulationSelect.value, "");
assert.equal(elements.generateFindingsButton.disabled, true);
assert.match(elements.status.textContent, /Select an analysis purpose/);
assert.match(elements.corpusPopulationBanner.textContent, /Outliers are never included in asset-development analysis/);

// Asset development includes all Core and only the explicitly selected Extended question.
elements.corpusPopulationSelect.value = "asset_development";
elements.corpusPopulationSelect.dispatch("change");
await flush();
assert.equal(elements.extendedQuestionSelection.hidden, false);
assert.match(elements.extendedQuestionSummary.textContent, /0 selected of 2/);
const extendedALabel = elements.extendedQuestionOptions.children.find(label => label.children[1]?.textContent.startsWith("Extended question A"));
assert.ok(extendedALabel);
const extendedACheckbox = extendedALabel.children[0];
extendedACheckbox.checked = true;
elements.extendedQuestionOptions.dispatch("change", { target: extendedACheckbox });
await flush();
assert.match(elements.scopeSummary.textContent, /Core 1 \+ Extended 2/);
assert.match(elements.scopeSummary.textContent, /unselected Extended questions 1/);
assert.match(elements.corpusPopulationBanner.textContent, /ASSET DEVELOPMENT/);
assert.match(elements.corpusPopulationBanner.textContent, /Outliers and unclassified historical executions are excluded/);

// Run all pending work for the selected scope and verify exact frozen population + processing IDs.
elements.findingsRunScope.value = "all";
await controller.generateFindings();
assert.deepEqual(runSnapshots[0].executionIds, ["core-1", "extended-a-1", "extended-a-2"]);
assert.deepEqual(runSnapshots[0].scopeCriteria.selectedExecutionIds, ["core-1", "extended-a-1", "extended-a-2"]);
assert.deepEqual(runSnapshots[0].scopeCriteria.includedCorpusClasses, ["core", "extended"]);
assert.deepEqual(processedExecutionIds.slice(0, 3), ["core-1", "extended-a-1", "extended-a-2"]);

// Resilience testing is an independent population containing Outliers only.
elements.corpusPopulationSelect.value = "resilience_test";
elements.corpusPopulationSelect.dispatch("change");
await flush();
assert.equal(elements.extendedQuestionSelection.hidden, true);
assert.match(elements.scopeSummary.textContent, /Resilience testing · Outlier 1/);
assert.match(elements.corpusPopulationBanner.textContent, /RESILIENCE TEST — Outliers only/);
assert.match(elements.corpusPopulationBanner.textContent, /do not change schema, semantics, guidance/);
await controller.generateFindings();
assert.deepEqual(runSnapshots[1].executionIds, ["outlier-1"]);
assert.deepEqual(runSnapshots[1].scopeCriteria.selectedExecutionIds, ["outlier-1"]);
assert.deepEqual(runSnapshots[1].scopeCriteria.includedCorpusClasses, ["outlier"]);
assert.deepEqual(processedExecutionIds.slice(3), ["outlier-1"]);

controller.destroy();
console.log("PASS: Findings Analysis requires explicit population selection, freezes the selected Core + Extended set, and isolates Outlier resilience runs.");
