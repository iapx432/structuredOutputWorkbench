/* =========================================
   Analysis workspace controller

   Loads persisted experimental evidence, builds the
   property/outcome view, and coordinates on-demand
   LLM analysis for execution-level findings.
========================================= */

import {
    loadAvailableSchemas,
    loadSchemaExecutions,
    loadCurrentIssueSynthesis,
    loadLatestPersistenceFirstGroupRows,
    loadPersistenceFirstGroupRowsForAnalysisRun,
    loadValidationFailureComparisonRows
} from "./analysisRepository.js";
import { buildObservedOutcomeModel, formatAnalysisNumber } from "./analysisModel.js";
import { renderObservedOutcomeSankey } from "./sankeyRenderer.js";
import {
    ANALYSIS_VERSION,
    ANALYSIS_PROMPT_VERSION,
    buildFindingsAnalysisRequest,
    buildFindingsJsonRecoveryRequest,
    buildFindingsLayerModel,
    createFindingsAssessment,
    parseFindingsResponse,
    selectFindingsAnalysisBatch
} from "./analysisFindings.js";
import { buildAnalysisAssessmentCypher } from "./analysisFindingsPersistence.js";
import { loadSemanticPropertyDescriptions } from "./semanticDescriptions.js";
import {
    buildIssueInterventionAnalysisRequest,
    buildIssueInterventionAnalysisPlan,
    buildIssueInterventionConsolidationRequest,
    partitionIssueInterventionCandidates,
    buildIssueInterventionLayerModel,
    buildIssueInterventionRecoveryRequest,
    buildIssueInterventionJsonRepairRequest,
    buildUnassignedPatternClassificationRequest,
    parseUnassignedPatternClassificationResponse,
    buildUnassignedPatternClassificationRecoveryRequest,
    buildUnassignedPatternClassificationJsonRepairRequest,
    buildPatternOutcomeAccounting,
    createIssueInterventionSynthesis,
    parseIssueInterventionResponse
} from "./issueInterventionAnalysis.js";
import { buildIssueInterventionSynthesisCypher } from "./issueInterventionPersistence.js";
import { BatchExecutionController } from "../execution/batchExecutionController.js";
import { createInspectionController } from "./inspection/inspectionController.js";
import { runPersistenceFirstAnalysis } from "./persistenceFirst/operations/runPersistenceFirstAnalysis.js";
import { buildPersistenceFirstGroupLayerModel } from "./persistenceFirst/projections/buildIssueGroupLayerModel.js";
import { createValidationFailureComparisonController } from "./validationFailureComparisonController.js";
import { createComparisonSideMarker, getComparisonSideName } from "./inspection/comparisonSideMarker.js";
import { createAnalysisRunContext } from "./persistenceFirst/domain/analysisRun.js";
import { canonicalJson } from "./persistenceFirst/domain/identity.js";
import { createAnalysisGraphRepository } from "./persistenceFirst/persistence/analysisGraphRepository.js";
import {
    ANALYSIS_PURPOSES,
    buildExtendedQuestionOptions,
    resolveCorpusPopulation
} from "./corpusPopulation.js";


/**
 * Format one Analysis Console event. Progress is deliberately placed immediately
 * after the event name so the total work is visible before the detail fields.
 */
export function formatIssueSynthesisConsoleLine(level, event, details = {}) {
    const { at, progress, ...remainingDetails } = details;
    const timestamp = typeof at === "string" && at.trim() ? at : new Date().toISOString();
    const progressText = progress !== undefined && progress !== null && progress !== ""
        ? ` | progress ${String(progress)}`
        : "";
    const detailText = Object.entries(remainingDetails)
        .filter(([, value]) => value !== undefined && value !== null && value !== "")
        .map(([key, value]) => `${key}=${typeof value === "object" ? JSON.stringify(value) : String(value)}`)
        .join(" | ");
    return `${timestamp} [${String(level).toUpperCase()}] ${event}${progressText}${detailText ? ` | ${detailText}` : ""}`;
}


async function loadDefaultNeo4jRepository() {
    const neo4jClient = await import("../graph/providers/neo4j/neo4jClient.js");
    await neo4jClient.connect();
    return neo4jClient.executeReadQuery;
}


async function loadDefaultAnalysisModelConfig(experimentContext) {
    if (!experimentContext?.assets?.modelConfig) {
        throw new Error("The selected Current Experiment does not contain a resolved model configuration.");
    }
    return experimentContext.assets.modelConfig;
}


async function executeDefaultFindingsRequest(composedRequest) {
    const { executeLLMRequest } = await import("../llm/llmClient.js");
    return executeLLMRequest({ composedRequest });
}


async function persistDefaultAssessment(cypher) {
    const neo4jClient = await import("../graph/providers/neo4j/neo4jClient.js");
    const result = await neo4jClient.executeQuery(cypher);
    if (!Array.isArray(result.records) || result.records.length === 0) {
        throw new Error("The source Execution was not found; the analysis assessment was not attached.");
    }
    return result;
}

async function persistDefaultIssueSynthesis(cypher) {
    const neo4jClient = await import("../graph/providers/neo4j/neo4jClient.js");
    const result = await neo4jClient.executeQuery(cypher);
    if (!Array.isArray(result.records) || result.records.length === 0) {
        throw new Error("The schema was not found; the issue synthesis was not attached.");
    }
    return result;
}


async function createDefaultFindingsAnalysisRun({
    executeReadQuery,
    loadNeo4jClient,
    experiment,
    schema,
    executionRows,
    scopeCriteria,
    modelConfig
}) {
    const neo4jClient = await loadNeo4jClient();
    if (typeof neo4jClient.connect === "function") await neo4jClient.connect();
    if (typeof neo4jClient.executeQuery !== "function") {
        throw new Error("The Neo4j client does not expose executeQuery for Findings Analysis run persistence.");
    }

    const repository = createAnalysisGraphRepository({
        executeReadQuery,
        executeQuery: neo4jClient.executeQuery
    });
    const runContext = await createAnalysisRunContext({
        experiment,
        schema,
        executionRows,
        scopeCriteria,
        applicationVersion: "findings-analysis-corpus-population-v1"
    });
    runContext.analysisRun.analysisType = "FINDINGS_ANALYSIS";
    runContext.analysisRun.analysisPurpose = scopeCriteria.analysisPurpose;
    runContext.analysisRun.analysisModelConfigJson = JSON.stringify(modelConfig);
    runContext.analysisRun.corpusSelectionJson = JSON.stringify(scopeCriteria);

    await repository.createAnalysisRun({
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        schemaId: schema.schemaId,
        executionIds: runContext.executionIds,
        analysisRun: runContext.analysisRun,
        analysisScope: runContext.analysisScope,
        inputSnapshot: runContext.inputSnapshot
    });
    await repository.updateAnalysisRunStatus({
        analysisRunId: runContext.analysisRun.analysisRunId,
        status: "RUNNING",
        statusDetail: "Findings Analysis started with a frozen corpus-class population"
    });

    return {
        analysisRunId: runContext.analysisRun.analysisRunId,
        updateStatus: (status, statusDetail) => repository.updateAnalysisRunStatus({
            analysisRunId: runContext.analysisRun.analysisRunId,
            status,
            statusDetail
        })
    };
}


function setStatus(elements, message, state = "info") {
    elements.status.textContent = message;
    elements.status.dataset.state = state;
}


function setButtonBusy(button, busy, busyLabel = "Loading…", idleLabel = "↻ Refresh") {
    if (!button) return;
    button.disabled = busy;
    button.textContent = busy ? busyLabel : idleLabel;
}


function setSchemaOptions(select, schemas, selectedSchemaId = null) {
    select.replaceChildren();

    for (const schema of schemas) {
        const option = document.createElement("option");
        option.value = schema.schemaId;
        const hashLabel = typeof schema.hash === "string" && schema.hash.length > 0
            ? ` · ${schema.hash.slice(0, 8)}`
            : "";
        option.textContent = `${schema.name ?? "Schema"} v${schema.version ?? "?"}${hashLabel} · ${formatAnalysisNumber(schema.executionCount)} executions`;
        select.append(option);
    }

    if (selectedSchemaId && schemas.some(schema => schema.schemaId === selectedSchemaId)) {
        select.value = selectedSchemaId;
    }
    else if (schemas.length > 0) {
        select.value = schemas[0].schemaId;
    }

    select.disabled = schemas.length === 0;
}


function hasMatchingAssessment(row, modelConfig, experiment, executionIdsJson) {
    const expectedAssetReferencesJson = canonicalJson(experiment?.references ?? {});
    return (row.analysisRecords ?? []).some(record => {
        const assessment = record?.assessment;
        const run = record?.findingsAnalysisRun;
        const scope = record?.findingsAnalysisScope;
        const experimentMatches =
            run?.analysisType === "FINDINGS_ANALYSIS" &&
            run?.experimentId === experiment?.id &&
            Number(run?.experimentVersion) === Number(experiment?.version) &&
            run?.assetReferencesJson === expectedAssetReferencesJson &&
            scope?.experimentId === experiment?.id &&
            Number(scope?.experimentVersion) === Number(experiment?.version) &&
            scope?.assetReferencesJson === expectedAssetReferencesJson &&
            scope?.executionIdsJson === executionIdsJson;
        return experimentMatches &&
            Number(assessment?.analysisVersion) === ANALYSIS_VERSION &&
            Number(assessment?.promptVersion) === ANALYSIS_PROMPT_VERSION &&
            assessment?.analysisModelProvider === modelConfig.model.provider &&
            assessment?.analysisModelTag === modelConfig.model.tag &&
            assessment?.analysisModelConfigId === (modelConfig.id ?? "unversioned-model-config") &&
            Number(assessment?.analysisModelConfigVersion ?? 0) === Number(modelConfig.version ?? 0);
    });
}


/**
 * Install the Analysis workspace's on-demand Neo4j and LLM behaviour.
 * All external boundaries can be replaced in tests.
 */
export function installAnalysisWorkspace(elements, options = {}) {

    const loadRepository = options.loadRepository ?? loadDefaultNeo4jRepository;
    const loadSchemasForExperiment = options.loadAvailableSchemas ?? loadAvailableSchemas;
    const loadExecutionsForExperiment = options.loadSchemaExecutions ?? loadSchemaExecutions;
    const modelBuilder = options.modelBuilder ?? buildObservedOutcomeModel;
    const semanticDescriptionsLoader = options.loadSemanticDescriptions ?? loadSemanticPropertyDescriptions;
    const findingsModelBuilder = options.findingsModelBuilder ?? buildFindingsLayerModel;
    // The old synthesis projection is retained only for explicitly injected legacy tests/tools.
    // The application default reads the completed persistence-first GroupingResult.
    const useLegacyIssueProjection = Boolean(options.issueInterventionModelBuilder || options.loadIssueSynthesis);
    const issueInterventionModelBuilder = options.issueInterventionModelBuilder ?? buildIssueInterventionLayerModel;
    const loadIssueSynthesis = options.loadIssueSynthesis ?? loadCurrentIssueSynthesis;
    const persistenceFirstGroupModelBuilder = options.persistenceFirstGroupModelBuilder ?? buildPersistenceFirstGroupLayerModel;
    const loadPersistenceFirstGroups = options.loadPersistenceFirstGroupRows ?? loadLatestPersistenceFirstGroupRows;
    const renderer = options.renderer ?? renderObservedOutcomeSankey;
    const loadAnalysisModelConfig = options.loadAnalysisModelConfig ?? loadDefaultAnalysisModelConfig;
    const experimentContext = options.experimentContext ?? null;
    const executeFindingsRequest = options.executeFindingsRequest ?? executeDefaultFindingsRequest;
    const persistAssessment = options.persistAssessment ?? persistDefaultAssessment;
    const findingsRequestBuilder = options.findingsRequestBuilder ?? buildFindingsAnalysisRequest;
    const findingsResponseParser = options.findingsResponseParser ?? parseFindingsResponse;
    const assessmentBuilder = options.assessmentBuilder ?? createFindingsAssessment;
    const cypherBuilder = options.cypherBuilder ?? buildAnalysisAssessmentCypher;
    const issueSynthesisRequestBuilder = options.issueSynthesisRequestBuilder ?? buildIssueInterventionAnalysisRequest;
    const issueSynthesisPlanBuilder = options.issueSynthesisPlanBuilder ?? (options.issueSynthesisRequestBuilder
        ? args => {
            const request = issueSynthesisRequestBuilder(args);
            return {
                schemaId: args.schemaId,
                schemaName: args.schemaName,
                schemaVersion: args.schemaVersion,
                patternCorpus: request.patternCorpus,
                batches: [{ batchIndex: 0, batchCount: 1, patternCorpus: request.patternCorpus, request }],
                analysisMetadata: request.analysisMetadata
            };
        }
        : buildIssueInterventionAnalysisPlan);
    const issueSynthesisConsolidationRequestBuilder = options.issueSynthesisConsolidationRequestBuilder ?? buildIssueInterventionConsolidationRequest;
    const issueSynthesisCandidatePartitioner = options.issueSynthesisCandidatePartitioner ?? partitionIssueInterventionCandidates;
    const issueSynthesisResponseParser = options.issueSynthesisResponseParser ?? parseIssueInterventionResponse;
    const unassignedPatternRequestBuilder = options.unassignedPatternRequestBuilder ?? buildUnassignedPatternClassificationRequest;
    const unassignedPatternResponseParser = options.unassignedPatternResponseParser ?? parseUnassignedPatternClassificationResponse;
    const unassignedPatternRecoveryBuilder = options.unassignedPatternRecoveryBuilder ?? buildUnassignedPatternClassificationRecoveryRequest;
    const unassignedPatternJsonRepairBuilder = options.unassignedPatternJsonRepairBuilder ?? buildUnassignedPatternClassificationJsonRepairRequest;
    const patternOutcomeAccountingBuilder = options.patternOutcomeAccountingBuilder ?? buildPatternOutcomeAccounting;
    const issueSynthesisBuilder = options.issueSynthesisBuilder ?? createIssueInterventionSynthesis;
    const issueSynthesisCypherBuilder = options.issueSynthesisCypherBuilder ?? buildIssueInterventionSynthesisCypher;
    const persistIssueSynthesis = options.persistIssueSynthesis ?? persistDefaultIssueSynthesis;
    const findingsRunController = options.findingsRunController ?? new BatchExecutionController();
    const issueSynthesisRunController = options.issueSynthesisRunController ?? new BatchExecutionController();
    const persistenceFirstAnalysisRunner = options.persistenceFirstAnalysisRunner ?? runPersistenceFirstAnalysis;
    const loadPersistenceFirstNeo4jClient = options.loadPersistenceFirstNeo4jClient ?? (async () => import("../graph/providers/neo4j/neo4jClient.js"));
    const findingsAnalysisRunFactory = options.findingsAnalysisRunFactory ?? (args => createDefaultFindingsAnalysisRun({
        ...args,
        loadNeo4jClient: loadPersistenceFirstNeo4jClient
    }));
    const inspectionController = options.inspectionController ?? createInspectionController(elements.inspection, {
        resolver: options.inspectionDataResolver,
        formatterLookup: options.inspectionFormatterLookup
    });

    let executeReadQuery = null;
    let availableSchemas = [];
    let activeExperiment = null;
    let experimentRefreshPending = false;
    let unsubscribeExperimentContext = null;
    let currentExecutionRows = [];
    let currentSchemaDefinition = null;
    let currentSemanticDescriptions = {};
    let currentIssueSynthesisRows = [];
    let currentPersistenceFirstGroupRows = [];
    let currentInspectionContext = null;
    let currentValidationFailureEvents = [];
    let initialised = false;
    let analysisRequested = false;
    let requestSequence = 0;
    let issueSynthesisTransactionSequence = 0;
    let selectedExtendedQuestionKeys = new Set();
    let isLoading = false;
    let isGeneratingFindings = false;
    let isSynthesisingIssues = false;
    let issueSynthesisProgress = {
        visible: false,
        phase: "",
        completed: 0,
        total: 1,
        llmCallsStarted: 0,
        detail: ""
    };

    const validationFailureComparisonController = elements.validationFailureComparison
        ? createValidationFailureComparisonController({
            container: elements.validationFailureComparison,
            experimentCatalogue: experimentContext?.getAvailableExperiments?.() ?? [],
            loadComparison: async (experimentScopes, filters, paging) => {
                if (!executeReadQuery) executeReadQuery = await loadRepository();
                return (options.loadValidationFailureComparisonRows ?? loadValidationFailureComparisonRows)(
                    executeReadQuery,
                    experimentScopes,
                    filters,
                    paging
                );
            },
            onInspectRun: async (run, comparisonSide = null) => {
                if (!executeReadQuery) executeReadQuery = await loadRepository();
                const rows = await (options.loadPersistenceFirstGroupRowsForAnalysisRun ?? loadPersistenceFirstGroupRowsForAnalysisRun)(
                    executeReadQuery,
                    run.analysisRunId
                );
                if (rows.length !== 1 || rows[0]?.analysisRun?.analysisRunId !== run.analysisRunId) {
                    throw new Error(`AnalysisRun ${run.analysisRunId} could not be resolved as one exact persisted run.`);
                }
                const issueInterventionModel = persistenceFirstGroupModelBuilder(rows, { findings: [] });
                const events = issueInterventionModel.validationFailureEvents ?? [];
                if (events.length === 0) return false;
                const inspectionContext = {
                    observedModel: { middleNodes: [], links: [] },
                    findingsModel: { findings: [], findingLinks: [] },
                    issueInterventionModel,
                    schemaDefinition: null,
                    semanticDescriptions: {},
                    executionRows: [],
                    issueSynthesisRows: [],
                    persistenceFirstGroupRows: rows,
                    comparisonSide
                };
                inspectionController.clear();
                renderValidationFailureEventNavigation(events, inspectionContext, `${run.experimentId} v${run.experimentVersion} · ${run.analysisRunId}`);
                if (elements.validationFailureEventsNav) elements.validationFailureEventsNav.hidden = false;
                if (elements.validationFailureEventsButton) elements.validationFailureEventsButton.setAttribute?.("aria-expanded", "true");

                // Inspecting a comparison row should open the event itself, not
                // leave the Inspector on its generic Sankey empty state. Keep the
                // navigation list visible so additional events in this run can
                // still be selected explicitly.
                const firstEvent = events[0];
                inspectionController.inspect({
                    entityType: "validationFailureEvent",
                    entityId: firstEvent.validationFailureEventId ?? firstEvent.id
                }, inspectionContext);
                return true;
            },
            onReturnToCurrent: async () => {
                if (!currentInspectionContext) throw new Error("The current Analysis view has no loaded inspection context.");
                inspectionController.clear();
                renderValidationFailureEventNavigation(currentValidationFailureEvents, currentInspectionContext);
            }
        })
        : null;

    function getCorpusPurpose() {
        // No implicit purpose is permitted: every consumer must make its
        // analysis population explicit.
        return elements.corpusPopulationSelect?.value ?? "";
    }

    function getCorpusPopulation(executionRows = currentExecutionRows) {
        return resolveCorpusPopulation(executionRows, {
            purpose: getCorpusPurpose(),
            selectedExtendedQuestionKeys: [...selectedExtendedQuestionKeys]
        });
    }

    function getSelectedAnalysisRows() {
        const population = getCorpusPopulation();
        return population.canRun ? population.executionRows : [];
    }

    function hasCompletedFindingAssessment(executionRow) {
        return (executionRow?.analysisRecords ?? []).some(record =>
            typeof record?.assessment?.assessmentId === "string" && record.assessment.assessmentId.trim().length > 0
        );
    }

    function hasFrozenFindingsAssessmentForPopulation(executionRow, executionIdsJson, schemaId, experiment) {
        const expectedAssetReferencesJson = canonicalJson(experiment?.references ?? {});
        return (executionRow?.analysisRecords ?? []).some(record => {
            const assessment = record?.assessment;
            const run = record?.findingsAnalysisRun;
            const scope = record?.findingsAnalysisScope;
            return typeof assessment?.assessmentId === "string" && assessment.assessmentId.trim().length > 0 &&
                typeof assessment.findingsAnalysisRunId === "string" && assessment.findingsAnalysisRunId.trim().length > 0 &&
                run?.analysisType === "FINDINGS_ANALYSIS" &&
                run?.analysisRunId === assessment.findingsAnalysisRunId &&
                run?.schemaId === schemaId &&
                run?.experimentId === experiment?.id &&
                Number(run?.experimentVersion) === Number(experiment?.version) &&
                run?.assetReferencesJson === expectedAssetReferencesJson &&
                scope?.schemaId === schemaId &&
                scope?.experimentId === experiment?.id &&
                Number(scope?.experimentVersion) === Number(experiment?.version) &&
                scope?.assetReferencesJson === expectedAssetReferencesJson &&
                scope?.executionIdsJson === executionIdsJson;
        });
    }

    function getUnassessedExecutionCount() {
        return getSelectedAnalysisRows().filter(row => !hasCompletedFindingAssessment(row)).length;
    }

    function hasCompleteFindingAssessmentScope() {
        const selectedRows = getSelectedAnalysisRows();
        return selectedRows.length > 0 && selectedRows.every(hasCompletedFindingAssessment);
    }

    function renderExtendedQuestionSelection(executionRows = currentExecutionRows) {
        const container = elements.extendedQuestionOptions;
        const panel = elements.extendedQuestionSelection;
        if (!container || !panel) return;

        const options = buildExtendedQuestionOptions(executionRows);
        const availableKeys = new Set(options.map(item => item.questionKey));
        selectedExtendedQuestionKeys = new Set(
            [...selectedExtendedQuestionKeys].filter(key => availableKeys.has(key))
        );
        container.replaceChildren();

        const purpose = getCorpusPurpose();
        panel.hidden = purpose !== ANALYSIS_PURPOSES.ASSET_DEVELOPMENT || options.length === 0;
        if (options.length === 0) {
            if (elements.extendedQuestionSummary) elements.extendedQuestionSummary.textContent = "No Extended questions available";
            return;
        }

        for (const option of options) {
            const label = document.createElement("label");
            label.className = "analysis-extended-question-option";
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = option.questionKey;
            checkbox.checked = selectedExtendedQuestionKeys.has(option.questionKey);
            checkbox.disabled = isLoading || isGeneratingFindings || isSynthesisingIssues;
            const text = document.createElement("span");
            text.textContent = `${option.question} · ${option.executionIds.length} execution(s)`;
            label.append(checkbox, text);
            container.append(label);
        }

        if (elements.extendedQuestionSummary) {
            const selectedCount = selectedExtendedQuestionKeys.size;
            elements.extendedQuestionSummary.textContent = `Extended questions · ${selectedCount} selected of ${options.length}`;
        }
    }

    function updateCorpusPopulationControls() {
        const busy = isLoading || isGeneratingFindings || isSynthesisingIssues;
        if (elements.corpusPopulationSelect) elements.corpusPopulationSelect.disabled = busy;
        if (elements.extendedQuestionSelection) elements.extendedQuestionSelection.disabled = busy;
        if (elements.extendedQuestionOptions) {
            for (const checkbox of elements.extendedQuestionOptions.querySelectorAll?.('input[type="checkbox"]') ?? []) {
                checkbox.disabled = busy;
            }
        }
    }

    function renderIssueSynthesisProgress() {
        if (elements.issueSynthesisProgressRow) {
            elements.issueSynthesisProgressRow.hidden = !issueSynthesisProgress.visible;
        }
        if (elements.issueSynthesisProgress) {
            elements.issueSynthesisProgress.max = Math.max(1, issueSynthesisProgress.total);
            elements.issueSynthesisProgress.value = Math.max(
                0,
                Math.min(issueSynthesisProgress.completed, issueSynthesisProgress.total)
            );
            elements.issueSynthesisProgress.setAttribute?.(
                "aria-valuetext",
                `${issueSynthesisProgress.phase}: ${issueSynthesisProgress.completed} of ${issueSynthesisProgress.total}`
            );
        }
        if (elements.issueSynthesisProgressText) {
            const parts = [];
            if (issueSynthesisProgress.phase) {
                parts.push(`${issueSynthesisProgress.phase}: ${issueSynthesisProgress.completed} of ${issueSynthesisProgress.total}`);
            }
            parts.push(`${issueSynthesisProgress.llmCallsStarted} LLM request(s) started`);
            if (issueSynthesisProgress.detail) parts.push(issueSynthesisProgress.detail);
            elements.issueSynthesisProgressText.textContent = parts.join(" · ");
        }
    }

    function setIssueSynthesisProgress(phase, completed, total, detail = "") {
        issueSynthesisProgress = {
            ...issueSynthesisProgress,
            visible: true,
            phase,
            completed,
            total: Math.max(1, total),
            detail
        };
        renderIssueSynthesisProgress();
    }

    function updateIssueSynthesisProgressDetail(detail) {
        issueSynthesisProgress.detail = detail;
        renderIssueSynthesisProgress();
    }

    function appendIssueSynthesisConsole(level, event, details = {}) {
        const line = formatIssueSynthesisConsoleLine(level, event, details);
        const output = elements.issueSynthesisConsoleOutput;
        if (output) {
            const normalizedLevel = String(level ?? "INFO").toLowerCase();
            const timestampMatch = line.match(/^(\S+)\s+\[([^\]]+)\]\s+(.*)$/);
            const lineElement = document.createElement("div");
            lineElement.className = "analysis-console-line";

            const timestampElement = document.createElement("span");
            timestampElement.className = "analysis-console-timestamp";
            timestampElement.textContent = timestampMatch?.[1] ?? "";

            const levelElement = document.createElement("span");
            levelElement.className = `analysis-console-level analysis-console-level--${normalizedLevel}`;
            levelElement.textContent = `[${timestampMatch?.[2] ?? String(level).toUpperCase()}]`;

            const messageElement = document.createElement("span");
            messageElement.className = "analysis-console-message";
            messageElement.textContent = timestampMatch?.[3] ?? line;

            lineElement.append(timestampElement, levelElement, messageElement);
            output.appendChild(lineElement);

            // Keep the console useful and bounded during long analysis runs.
            while (output.children.length > 1200) output.firstElementChild?.remove();
            output.scrollTop = output.scrollHeight ?? output.textContent.length;
            if (elements.issueSynthesisConsoleCount) {
                elements.issueSynthesisConsoleCount.textContent = `${output.children.length} events`;
            }
        }
        // The in-app console is the primary event log. Fall back to DevTools only
        // when the console UI is not mounted.
        if (!output) {
            if (level === "ERROR") console.error(line, details);
            else if (level === "WARN") console.warn(line, details);
            else console.info(line, details);
        }
    }

    function createIssueSynthesisTransactionId(stage) {
        issueSynthesisTransactionSequence++;
        return `issue-analysis-${Date.now().toString(36)}-${issueSynthesisTransactionSequence.toString().padStart(4, "0")}-${String(stage ?? "stage").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
    }

    async function copyIssueSynthesisConsole() {
        const output = elements.issueSynthesisConsoleOutput;
        const text = output
            ? Array.from(output.children).map(line => Array.from(line.children ?? []).map(part => part.textContent ?? "").join(" ")).join("\n")
            : "";
        if (!text) {
            setStatus(elements, "The analysis console is empty.", "info");
            return;
        }
        try {
            if (globalThis.navigator?.clipboard?.writeText) {
                await globalThis.navigator.clipboard.writeText(text);
            }
            else if (output?.select && globalThis.document?.execCommand) {
                output.focus?.();
                output.select();
                if (!globalThis.document.execCommand("copy")) throw new Error("The browser did not confirm the copy operation.");
            }
            else {
                throw new Error("Clipboard access is unavailable; select the console text and copy it manually.");
            }
            setStatus(elements, "Analysis console copied to clipboard.", "ready");
        }
        catch (error) {
            setStatus(elements, error.message, "warning");
        }
    }

    function clearIssueSynthesisConsole() {
        if (elements.issueSynthesisConsoleOutput) elements.issueSynthesisConsoleOutput.replaceChildren();
        if (elements.issueSynthesisConsoleCount) elements.issueSynthesisConsoleCount.textContent = "0 events";
    }

    function updateFindingsRunControls() {
        const state = findingsRunController.state;
        const paused = state === "paused";
        const active = state !== "idle";

        if (elements.generateFindingsButton) {
            elements.generateFindingsButton.disabled =
                isLoading || isSynthesisingIssues ||
                (isGeneratingFindings && !paused) || !getCorpusPopulation().canRun;
            elements.generateFindingsButton.dataset.state = state;
            elements.generateFindingsButton.textContent = paused
                ? "▶ Resume Findings Analysis"
                : state === "running" || state === "pause-requested" ? "▶ Running Findings Analysis…"
                    : state === "stopping" ? "▶ Stopping Findings Analysis…"
                        : "▶ Run Findings Analysis";
            elements.generateFindingsButton.title = paused
                ? "Resume Findings Analysis from the next execution boundary."
                : "Run Findings Analysis for one pending execution or all pending executions in the explicitly selected corpus population.";
            elements.generateFindingsButton.setAttribute?.("aria-label", paused ? "Resume Findings Analysis" : "Run Findings Analysis");
        }

        if (elements.findingsPauseButton) {
            elements.findingsPauseButton.disabled = state !== "running";
            elements.findingsPauseButton.classList?.toggle("active", state === "pause-requested" || paused);
            elements.findingsPauseButton.textContent = state === "pause-requested" ? "Ⅱ Pausing…" : "Ⅱ Pause";
        }

        if (elements.findingsStopButton) {
            elements.findingsStopButton.disabled = !active || state === "stopping";
            elements.findingsStopButton.classList?.toggle("active", state === "stopping");
            elements.findingsStopButton.textContent = state === "stopping" ? "■ Stopping…" : "■ Stop";
        }
    }

    function updateIssueSynthesisControls() {
        const state = issueSynthesisRunController.state;
        const paused = state === "paused";
        const active = state !== "idle";

        if (elements.synthesizeIssuesButton) {
            elements.synthesizeIssuesButton.disabled =
                isLoading || isGeneratingFindings ||
                (isSynthesisingIssues && !paused) ||
                !hasCompleteFindingAssessmentScope();
            elements.synthesizeIssuesButton.dataset.state = state;
            elements.synthesizeIssuesButton.textContent = paused
                ? "▶ Resume Intervention Analysis"
                : state === "running" || state === "pause-requested" ? "▶ Running Intervention Analysis…"
                    : state === "stopping" ? "▶ Stopping Intervention Analysis…"
                        : "▶ Run Intervention Analysis";
            elements.synthesizeIssuesButton.setAttribute?.("aria-label", paused ? "Resume Intervention Analysis" : "Run Intervention Analysis");
            elements.synthesizeIssuesButton.title = paused
                ? "Resume Intervention Analysis from the next safe persistence checkpoint."
                : hasCompleteFindingAssessmentScope()
                    ? "Run Intervention Analysis for the exact selected corpus population; every included execution has a completed findings assessment."
                    : `Run Findings Analysis for the selected corpus population first (${getUnassessedExecutionCount()} included execution(s) still lack a completed findings assessment).`;
        }

        if (elements.issueSynthesisPauseButton) {
            elements.issueSynthesisPauseButton.disabled = state !== "running";
            elements.issueSynthesisPauseButton.classList?.toggle(
                "active",
                state === "pause-requested" || paused
            );
            elements.issueSynthesisPauseButton.textContent = state === "pause-requested"
                ? "Ⅱ Pausing…" : "Ⅱ Pause";
        }

        if (elements.issueSynthesisStopButton) {
            elements.issueSynthesisStopButton.disabled = !active || state === "stopping";
            elements.issueSynthesisStopButton.classList?.toggle("active", state === "stopping");
            elements.issueSynthesisStopButton.textContent = state === "stopping"
                ? "■ Stopping…" : "■ Stop";
        }
    }

    function setGenerateButtonState() {
        const busy = isLoading || isGeneratingFindings || isSynthesisingIssues;
        if (elements.findingsRunScope) elements.findingsRunScope.disabled = busy;
        updateCorpusPopulationControls();
        updateFindingsRunControls();
        updateIssueSynthesisControls();
    }

    function renderValidationFailureEventNavigation(events, inspectionContext, scopeLabel = "") {
        const control = elements.validationFailureEventsButton;
        const navigation = elements.validationFailureEventsNav;
        if (!control || !navigation) return;

        const eventRows = Array.isArray(events) ? events : [];
        control.hidden = eventRows.length === 0;
        control.textContent = `Validation failure events (${eventRows.length})`;
        control.title = scopeLabel ? `Events from ${scopeLabel}` : "Events from the current AnalysisRun context";
        control.setAttribute?.("aria-expanded", "false");
        navigation.hidden = true;
        navigation.replaceChildren();
        if (scopeLabel) {
            const scope = document.createElement("div");
            scope.className = "inspection-validation-event-scope";
            const comparisonSide = inspectionContext.comparisonSide;
            if (comparisonSide?.side) {
                scope.append(createComparisonSideMarker(comparisonSide.side, { size: 16 }));
                const sideText = document.createElement("span");
                sideText.textContent = `${getComparisonSideName(comparisonSide.side)} side · ${comparisonSide.experimentLabel} · ${scopeLabel}`;
                scope.append(sideText);
            }
            else {
                scope.textContent = `Comparison scope · ${scopeLabel}`;
            }
            navigation.append(scope);
        }

        for (const event of eventRows) {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "inspection-validation-event-nav-item";
            const comparisonSide = inspectionContext.comparisonSide;
            if (comparisonSide?.side) item.append(createComparisonSideMarker(comparisonSide.side, { size: 16 }));
            const summary = document.createElement("span");
            summary.className = "inspection-validation-event-nav-summary";
            const description = String(event.validationFailureSummary ?? event.errorMessage ?? event.description ?? "Response failed validation.");
            summary.textContent = `${event.stage ?? "Unknown stage"} · ${description.length > 150 ? `${description.slice(0, 147)}…` : description}`;
            const code = document.createElement("code");
            code.className = "inspection-validation-event-nav-code";
            code.textContent = event.validationFailureCode ?? "VALIDATION_FAILURE";
            item.append(summary, code);
            item.title = event.validationFailureEventId ?? event.id ?? "Validation failure event";
            item.addEventListener("click", () => {
                navigation.hidden = true;
                control.setAttribute?.("aria-expanded", "false");
                inspectionController.inspect({
                    entityType: "validationFailureEvent",
                    entityId: event.validationFailureEventId ?? event.id
                }, inspectionContext);
            });
            navigation.append(item);
        }
    }

    function handleValidationFailureEventsToggleClick() {
        const control = elements.validationFailureEventsButton;
        const navigation = elements.validationFailureEventsNav;
        if (!control || !navigation || control.hidden) return;
        navigation.hidden = !navigation.hidden;
        control.setAttribute?.("aria-expanded", String(!navigation.hidden));
    }

    function renderCurrentData(selectedSchema) {
        const population = getCorpusPopulation();
        const populationRows = population.executionRows;
        const observedModel = modelBuilder(
            currentSchemaDefinition,
            populationRows,
            currentSemanticDescriptions
        );
        const findingsModel = findingsModelBuilder(populationRows, observedModel);
        const issueInterventionModel = useLegacyIssueProjection
            ? issueInterventionModelBuilder(currentIssueSynthesisRows, findingsModel)
            : persistenceFirstGroupModelBuilder(currentPersistenceFirstGroupRows, findingsModel);
        const model = {
            ...observedModel,
            ...findingsModel,
            ...issueInterventionModel,
            totals: {
                ...observedModel.totals,
                ...findingsModel.totals,
                ...issueInterventionModel.totals
            }
        };
        inspectionController.clear();
        const inspectionContext = {
            observedModel,
            findingsModel,
            issueInterventionModel,
            schemaDefinition: currentSchemaDefinition,
            semanticDescriptions: currentSemanticDescriptions,
            executionRows: populationRows,
            issueSynthesisRows: currentIssueSynthesisRows,
            persistenceFirstGroupRows: currentPersistenceFirstGroupRows
        };
        currentInspectionContext = inspectionContext;
        currentValidationFailureEvents = issueInterventionModel.validationFailureEvents ?? [];
        renderValidationFailureEventNavigation(currentValidationFailureEvents, inspectionContext);
        renderer(elements.chart, model, {
            onInspect: selection => inspectionController.inspect(selection, inspectionContext)
        });

        const schemaIdentity = selectedSchema.hash
            ? `${selectedSchema.name ?? "Schema"} v${selectedSchema.version} (${selectedSchema.hash.slice(0, 8)})`
            : `${selectedSchema.name ?? "Schema"} v${selectedSchema.version ?? "?"}`;
        const purposeLabel = population.purpose === ANALYSIS_PURPOSES.ASSET_DEVELOPMENT
            ? "Asset development"
            : population.purpose === ANALYSIS_PURPOSES.RESILIENCE_TEST
                ? "Resilience testing"
                : "No analysis purpose selected";
        if (elements.corpusPopulationBanner) {
            if (population.purpose === ANALYSIS_PURPOSES.ASSET_DEVELOPMENT) {
                elements.corpusPopulationBanner.dataset.corpusClass = "core";
                elements.corpusPopulationBanner.textContent = population.blockingReason
                    ? `ASSET DEVELOPMENT — ${population.blockingReason}`
                    : `ASSET DEVELOPMENT — Includes all ${population.classCounts.core} Core execution(s) and the ${population.includedClassCounts.extended} execution(s) from ${population.selectedExtendedQuestionKeys.length} selected Extended question(s). Outliers and unclassified historical executions are excluded from asset-development evidence.`;
            }
            else if (population.purpose === ANALYSIS_PURPOSES.RESILIENCE_TEST) {
                elements.corpusPopulationBanner.dataset.corpusClass = "outlier";
                elements.corpusPopulationBanner.textContent =
                    `RESILIENCE TEST — Outliers only (${population.includedClassCounts.outlier} execution(s)). These results test boundary handling; do not change schema, semantics, guidance or other interpretation assets based solely on outlier results.`;
            }
            else {
                elements.corpusPopulationBanner.dataset.corpusClass = "unclassified";
                elements.corpusPopulationBanner.textContent =
                    "Select an analysis purpose to define the population. Outliers are never included in asset-development analysis.";
            }
        }
        const includedText = population.purpose === ANALYSIS_PURPOSES.ASSET_DEVELOPMENT
            ? `Core ${population.includedClassCounts.core} + Extended ${population.includedClassCounts.extended}`
            : population.purpose === ANALYSIS_PURPOSES.RESILIENCE_TEST
                ? `Outlier ${population.includedClassCounts.outlier}`
                : "Choose a purpose to define the population";
        const selectedExtendedCount = population.selectedExtendedQuestionKeys.length;
        const availableExtendedCount = population.extendedQuestionOptions.length;
        const unselectedExtendedCount = population.purpose === ANALYSIS_PURPOSES.ASSET_DEVELOPMENT
            ? Math.max(0, availableExtendedCount - selectedExtendedCount)
            : availableExtendedCount;
        const excludedText = population.purpose
            ? ` · excluded ${population.excludedCount} (unselected Extended questions ${unselectedExtendedCount}, Outlier ${population.classCounts.outlier}, unclassified ${population.classCounts.unclassified})`
            : ` · ${currentExecutionRows.length} saved execution(s) awaiting population selection`;

        const experimentIdentity = activeExperiment
            ? `${activeExperiment.name} · ${activeExperiment.id} v${activeExperiment.version}`
            : "No Current Experiment";
        elements.scopeSummary.textContent =
            `${experimentIdentity} · ${schemaIdentity} · ${purposeLabel} · ${includedText} · ` +
            `${formatAnalysisNumber(populationRows.length)} included execution(s)${excludedText} · ` +
            `${formatAnalysisNumber(findingsModel.totals.assessmentCount)} analysed · ` +
            `${formatAnalysisNumber(findingsModel.totals.findingCount)} findings · ` +
            `${formatAnalysisNumber(issueInterventionModel.totals.underlyingIssueCount)} IssueGroups`;

        if (!population.purpose) {
            setStatus(elements,
                "Select an analysis purpose. Asset development includes all Core executions and only the Extended questions you select; Outliers are excluded. Resilience testing includes Outliers only.",
                "warning");
        }
        else if (population.blockingReason) {
            setStatus(elements, population.blockingReason, "warning");
        }
        else if (populationRows.length === 0) {
            setStatus(elements,
                population.purpose === ANALYSIS_PURPOSES.ASSET_DEVELOPMENT
                    ? "The selected asset-development population is empty. Core executions are required; Extended questions are optional."
                    : "No Outlier executions are available in this Experiment scope.",
                "empty");
        }
        else if (observedModel.links.length === 0 && findingsModel.findings.length === 0) {
            setStatus(elements, "The selected corpus population is available, but these executions contain no property-level outcome evidence yet.", "empty");
        }
        else if (findingsModel.totals.assessmentCount === 0) {
            setStatus(elements, "The selected corpus population is loaded. Select Run Findings Analysis to assess only these executions.", "ready");
        }
        else if (issueInterventionModel.hasCompletedGroupingRun && issueInterventionModel.totals.underlyingIssueCount === 0) {
            const conflictCount = issueInterventionModel.totals.groupingConflictCount ?? 0;
            setStatus(elements, conflictCount > 0
                ? `Grouping completed with ${conflictCount} conflict component(s); no authoritative IssueGroups were created for this population.`
                : "The latest Intervention Analysis for this exact population completed, but produced no IssueGroups.", conflictCount > 0 ? "warning" : "ready");
        }
        else if (issueInterventionModel.totals.underlyingIssueCount === 0) {
            setStatus(elements, "Execution findings for this population are loaded. Select Run Intervention Analysis to create durable candidates, assessments and IssueGroups for this same population.", "ready");
        }
        else {
            setStatus(elements, "Persisted IssueGroups for this exact corpus population are loaded. Click nodes to inspect their membership and supporting evidence.", "ready");
        }

        setGenerateButtonState();
        return model;
    }

    async function initialise() {
        if (isLoading || isGeneratingFindings || isSynthesisingIssues) return;
        isLoading = true;
        setButtonBusy(elements.refreshButton, true);
        setGenerateButtonState();
        setStatus(elements, "Resolving Current Experiment and connecting to Neo4j…", "loading");

        try {
            const nextExperiment = experimentContext?.getCurrent?.() ?? null;
            if (!nextExperiment) {
                throw new Error("Select a valid Current Experiment before opening Analysis.");
            }
            const experimentChanged = activeExperiment && (
                activeExperiment.id !== nextExperiment.id ||
                activeExperiment.version !== nextExperiment.version
            );
            if (experimentChanged) {
                selectedExtendedQuestionKeys.clear();
                currentExecutionRows = [];
                currentIssueSynthesisRows = [];
                currentPersistenceFirstGroupRows = [];
                currentInspectionContext = null;
                currentValidationFailureEvents = [];
                currentSchemaDefinition = null;
                currentSemanticDescriptions = {};
                elements.chart.replaceChildren();
                elements.scopeSummary.textContent = `${nextExperiment.name} · ${nextExperiment.id} v${nextExperiment.version} · loading analytical evidence…`;
                inspectionController.clear();
            }
            activeExperiment = nextExperiment;
            executeReadQuery = await loadRepository();
            availableSchemas = await loadSchemasForExperiment(executeReadQuery, activeExperiment);
            const expectedSchemaVersion = Number(activeExperiment.assets?.schema?.version);
            const matchingSchemas = availableSchemas.filter(schema => Number(schema.version) === expectedSchemaVersion);
            if (matchingSchemas.length > 1) {
                throw new Error(
                    `Current Experiment ${activeExperiment.id} v${activeExperiment.version} resolved ${matchingSchemas.length} matching graph schemas; exactly one is required.`
                );
            }
            availableSchemas = matchingSchemas;
            setSchemaOptions(elements.schemaSelect, availableSchemas, availableSchemas[0]?.schemaId ?? null);
            elements.schemaSelect.disabled = true;
            initialised = true;

            if (availableSchemas.length === 0) {
                setSchemaOptions(elements.schemaSelect, [{
                    schemaId: "experiment-schema",
                    name: activeExperiment.assets.schema.name ?? "Schema",
                    version: expectedSchemaVersion,
                    executionCount: 0
                }], "experiment-schema");
                elements.schemaSelect.disabled = true;
                currentExecutionRows = [];
                renderExtendedQuestionSelection([]);
                currentSchemaDefinition = null;
                currentSemanticDescriptions = {};
                currentIssueSynthesisRows = [];
                currentPersistenceFirstGroupRows = [];
                currentInspectionContext = null;
                currentValidationFailureEvents = [];
                elements.chart.replaceChildren();
                inspectionController.clear();
                currentExecutionRows = [];
                renderExtendedQuestionSelection([]);
                currentSchemaDefinition = JSON.stringify(activeExperiment.assets.schema);
                currentSemanticDescriptions = {};
                currentIssueSynthesisRows = [];
                currentPersistenceFirstGroupRows = [];
                currentInspectionContext = null;
                currentValidationFailureEvents = [];
                elements.chart.replaceChildren();
                inspectionController.clear();
                elements.scopeSummary.textContent = `Experiment ${activeExperiment.id} v${activeExperiment.version} · no saved executions`;
                setStatus(elements, `No saved executions were found for ${activeExperiment.name}. Save an execution under this Experiment with graph persistence enabled, then refresh.`, "empty");
                setGenerateButtonState();
                return;
            }

            await loadSelectedSchemaData();
        }
        catch (error) {
            initialised = false;
            setStatus(elements, `Analysis data could not be loaded: ${error.message}`, "error");
        }
        finally {
            isLoading = false;
            setButtonBusy(elements.refreshButton, false);
            setGenerateButtonState();
            if (experimentRefreshPending && !isGeneratingFindings && !isSynthesisingIssues) {
                experimentRefreshPending = false;
                void initialise();
            }
        }
    }


    async function loadSelectedSchemaData() {
        const selectedSchema = availableSchemas[0];
        const experimentSnapshot = activeExperiment;

        if (!selectedSchema) {
            currentExecutionRows = [];
            renderExtendedQuestionSelection([]);
            currentSchemaDefinition = null;
            currentIssueSynthesisRows = [];
            currentPersistenceFirstGroupRows = [];
            currentInspectionContext = null;
            currentValidationFailureEvents = [];
            currentSemanticDescriptions = {};
            elements.chart.replaceChildren();
            elements.scopeSummary.textContent = "";
            inspectionController.clear();
            setStatus(elements, "Select a schema version to inspect.", "empty");
            setGenerateButtonState();
            return false;
        }

        const currentRequest = ++requestSequence;
        if (!experimentSnapshot) throw new Error("Current Experiment context is unavailable.");
        setStatus(elements, `Loading ${experimentSnapshot.name} · ${selectedSchema.name ?? "schema"} v${selectedSchema.version ?? "?"}…`, "loading");

        try {
            const executionRows = await loadExecutionsForExperiment(executeReadQuery, experimentSnapshot);
            const mismatchedRows = executionRows.filter(row =>
                row.experimentId !== experimentSnapshot.id || Number(row.experimentVersion) !== experimentSnapshot.version
            );
            if (mismatchedRows.length) {
                throw new Error(`The Analysis repository returned ${mismatchedRows.length} execution(s) outside the selected Experiment.`);
            }
            const wrongSchemaRows = executionRows.filter(row => row.schemaId !== selectedSchema.schemaId);
            if (wrongSchemaRows.length) {
                throw new Error(`The selected Experiment returned ${wrongSchemaRows.length} execution(s) using a different schema identity.`);
            }
            const expectedAssetReferences = canonicalJson(experimentSnapshot.references ?? {});
            const mismatchedAssetRows = executionRows.filter(row => {
                try {
                    return canonicalJson(JSON.parse(row.assetReferencesJson ?? "null")) !== expectedAssetReferences;
                }
                catch {
                    return true;
                }
            });
            if (mismatchedAssetRows.length) {
                throw new Error(
                    `The selected Experiment returned ${mismatchedAssetRows.length} execution(s) whose frozen asset references do not match ${experimentSnapshot.id} v${experimentSnapshot.version}.`
                );
            }
            if (currentRequest !== requestSequence) return;

            const schemaDefinition = executionRows.find(row => row.definitionJson)?.definitionJson;
            if (!schemaDefinition) {
                throw new Error("The selected Experiment's schema asset has no matching stored definitionJson.");
            }

            const semanticResult = await semanticDescriptionsLoader(executionRows);
            if (currentRequest !== requestSequence) return;
            currentSemanticDescriptions = semanticResult?.descriptions ?? {};
            if (semanticResult?.errors?.length) {
                console.warn("Some semantics assets could not be loaded for property descriptions.", semanticResult.errors);
            }

            currentExecutionRows = executionRows;
            renderExtendedQuestionSelection(executionRows);
            const population = getCorpusPopulation(executionRows);

            const issueSynthesisRows = useLegacyIssueProjection
                ? await loadIssueSynthesis(executeReadQuery, selectedSchema.schemaId, experimentSnapshot)
                : [];
            const persistenceFirstGroupRows = useLegacyIssueProjection
                ? []
                : await loadPersistenceFirstGroups(executeReadQuery, experimentSnapshot, population.executionRows);
            if (currentRequest !== requestSequence) return;

            currentSchemaDefinition = schemaDefinition;
            currentIssueSynthesisRows = issueSynthesisRows;
            currentPersistenceFirstGroupRows = persistenceFirstGroupRows;
            renderCurrentData(selectedSchema);
            return true;
        }
        catch (error) {
            if (currentRequest !== requestSequence) return;
            elements.chart.replaceChildren();
            inspectionController.clear();
            elements.scopeSummary.textContent = "";
            currentExecutionRows = [];
            currentSchemaDefinition = null;
            currentSemanticDescriptions = {};
            currentIssueSynthesisRows = [];
            currentPersistenceFirstGroupRows = [];
            currentInspectionContext = null;
            currentValidationFailureEvents = [];
            setStatus(elements, `The selected Experiment analysis could not be built: ${error.message}`, "error");
            return false;
        }
    }


    async function loadSelectedSchema() {
        if (isLoading || isGeneratingFindings || isSynthesisingIssues) return;
        issueSynthesisProgress = {
            visible: false,
            phase: "",
            completed: 0,
            total: 1,
            llmCallsStarted: 0,
            detail: ""
        };
        renderIssueSynthesisProgress();
        if (!executeReadQuery) {
            analysisRequested = true;
            await initialise();
            return;
        }

        isLoading = true;
        setButtonBusy(elements.refreshButton, true);
        setGenerateButtonState();
        try {
            await loadSelectedSchemaData();
        }
        finally {
            isLoading = false;
            setButtonBusy(elements.refreshButton, false);
            setGenerateButtonState();
        }
    }


    async function generateFindings() {
        if (findingsRunController.state === "paused") {
            findingsRunController.resume();
            updateFindingsRunControls();
            setStatus(elements, "Resuming Findings Analysis…", "loading");
            return;
        }
        if (isLoading || isGeneratingFindings || isSynthesisingIssues) return;
        if (!executeReadQuery) {
            analysisRequested = true;
            await initialise();
            if (!executeReadQuery) return;
        }
        if (!currentSchemaDefinition || currentExecutionRows.length === 0) return;
        const population = getCorpusPopulation();
        const rows = [...population.executionRows];
        if (!population.purpose) {
            setStatus(elements, "Select an analysis purpose before running Findings Analysis.", "warning");
            return;
        }
        if (population.blockingReason) {
            setStatus(elements, population.blockingReason, "warning");
            return;
        }
        if (rows.length === 0) {
            setStatus(elements, "The selected corpus population contains no eligible executions. Choose Extended questions or check the selected Experiment scope.", "warning");
            return;
        }
        if (!findingsRunController.start()) return;

        isGeneratingFindings = true;
        clearIssueSynthesisConsole();
        if (elements.issueSynthesisConsole) elements.issueSynthesisConsole.open = true;
        appendIssueSynthesisConsole("INFO", "Findings Analysis started", {
            experimentId: activeExperiment?.id ?? null,
            experimentVersion: activeExperiment?.version ?? null,
            schemaId: availableSchemas[0]?.schemaId ?? null,
            analysisPurpose: population.purpose,
            includedCorpusClasses: population.includedCorpusClasses,
            executionCount: rows.length,
            selectedExtendedQuestionCount: population.selectedExtendedQuestionKeys.length,
            scope: elements.findingsRunScope?.value || "one"
        });
        setGenerateButtonState();
        if (elements.refreshButton) elements.refreshButton.disabled = true;
        if (elements.schemaSelect) elements.schemaSelect.disabled = true;

        let analysedCount = 0;
        let failedCount = 0;
        let retriedCount = 0;
        let candidatesToProcess = [];
        let alreadyAnalysed = 0;
        let stopped = false;
        let findingsAnalysisRun = null;
        let findingsAnalysisRunFinalised = false;
        const findingsExperimentSnapshot = activeExperiment;

        try {
            setStatus(elements, "Loading the analysis model profile…", "loading");
            appendIssueSynthesisConsole("INFO", "Loading findings analysis model profile");
            const modelConfig = await loadAnalysisModelConfig(findingsExperimentSnapshot);
            if (!modelConfig?.model?.provider || !modelConfig?.model?.tag) {
                throw new Error("The analysis model profile is incomplete.");
            }
            appendIssueSynthesisConsole("INFO", "Findings analysis model profile loaded", {
                profileId: modelConfig.id ?? null,
                profileVersion: modelConfig.version ?? null,
                provider: modelConfig.model.provider,
                modelTag: modelConfig.model.tag,
                parameters: modelConfig.parameters ?? {},
                providerRequest: modelConfig.providerRequest ?? {}
            });

            const selectedSchema = availableSchemas[0];
            if (!selectedSchema) throw new Error("The selected Experiment has no saved schema-backed executions for Findings Analysis.");
            const experimentSnapshot = findingsExperimentSnapshot;
            if (!experimentSnapshot) throw new Error("Current Experiment context is unavailable for Findings Analysis.");
            findingsAnalysisRun = await findingsAnalysisRunFactory({
                executeReadQuery,
                experiment: {
                    id: experimentSnapshot.id,
                    version: experimentSnapshot.version,
                    references: experimentSnapshot.references
                },
                schema: {
                    schemaId: selectedSchema.schemaId,
                    name: selectedSchema.name ?? "Schema",
                    version: selectedSchema.version,
                    definitionJson: currentSchemaDefinition
                },
                executionRows: rows,
                scopeCriteria: population.scopeCriteria,
                modelConfig
            });
            if (!findingsAnalysisRun?.analysisRunId || typeof findingsAnalysisRun.updateStatus !== "function") {
                throw new Error("Findings Analysis run persistence did not return a valid run identity and status updater.");
            }
            appendIssueSynthesisConsole("INFO", "Findings analysis population frozen", {
                analysisRunId: findingsAnalysisRun.analysisRunId,
                analysisPurpose: population.purpose,
                includedCorpusClasses: population.includedCorpusClasses,
                executionCount: rows.length,
                includedClassCounts: population.includedClassCounts,
                excludedExecutionCount: population.excludedCount,
                selectedExtendedQuestionKeys: population.selectedExtendedQuestionKeys
            });

            const findingsExecutionIdsJson = JSON.stringify(rows.map(row => row.executionId).sort());
            const candidates = rows.filter(row => !hasMatchingAssessment(
                row,
                modelConfig,
                findingsExperimentSnapshot,
                findingsExecutionIdsJson
            ));
            candidatesToProcess = selectFindingsAnalysisBatch(
                candidates,
                elements.findingsRunScope?.value || "one"
            );
            alreadyAnalysed = rows.length - candidates.length;
            appendIssueSynthesisConsole("INFO", "Findings execution plan created", {
                progress: `0/${candidatesToProcess.length}`,
                executionCount: rows.length,
                alreadyAssessedForModel: alreadyAnalysed,
                pendingForModel: candidates.length,
                selectedForThisRun: candidatesToProcess.length,
                deferred: candidates.length - candidatesToProcess.length
            });

            if (candidates.length === 0) {
                setStatus(elements, `All ${rows.length} executions already have findings from analysis v${ANALYSIS_VERSION} using ${modelConfig.model.tag}.`, "ready");
                appendIssueSynthesisConsole("INFO", "No findings requests required", {
                    analysisRunId: findingsAnalysisRun.analysisRunId,
                    executionCount: rows.length,
                    analysisVersion: ANALYSIS_VERSION,
                    modelTag: modelConfig.model.tag
                });
                await findingsAnalysisRun.updateStatus("COMPLETED", "All executions in the frozen corpus population already had matching findings assessments.");
                findingsAnalysisRunFinalised = true;
                return;
            }

            for (let index = 0; index < candidatesToProcess.length; index++) {
                const canContinue = await findingsRunController.waitUntilRunnable(() => {
                    updateFindingsRunControls();
                    setStatus(elements, `Findings Analysis paused before execution ${index + 1} of ${candidatesToProcess.length}. Select Resume to continue or Stop to exit.`, "loading");
                });
                updateFindingsRunControls();
                if (!canContinue) {
                    stopped = true;
                    appendIssueSynthesisConsole("WARN", "Findings Analysis stopped at execution boundary", {
                        completed: analysedCount + failedCount,
                        total: candidatesToProcess.length
                    });
                    break;
                }
                const row = candidatesToProcess[index];
                const progress = `${index + 1}/${candidatesToProcess.length}`;
                setStatus(
                    elements,
                    `Analysing execution ${index + 1} of ${candidatesToProcess.length} · ${analysedCount} saved · ${failedCount} failed…`,
                    "loading"
                );
                appendIssueSynthesisConsole("INFO", "Execution finding assessment started", {
                    progress,
                    executionId: row.executionId
                });

                try {
                    const executionObservedModel = modelBuilder(currentSchemaDefinition, [row], currentSemanticDescriptions);
                    const composedRequest = findingsRequestBuilder({
                        executionRow: row,
                        schemaDefinition: currentSchemaDefinition,
                        observedModel: executionObservedModel,
                        modelConfig
                    });
                    const assertSuccessfulAnalysisResponse = result => {
                        if (
                            result?.transport?.success !== true ||
                            result?.response?.normalised?.outcome?.httpSuccess !== true
                        ) {
                            const message = result?.transport?.error ??
                                result?.response?.normalised?.outcome?.error ??
                                "The findings request did not complete successfully.";
                            throw new Error(message);
                        }
                    };

                    let requestUsed = composedRequest;
                    appendIssueSynthesisConsole("INFO", "LLM request started", {
                        progress,
                        stage: "execution_finding_assessment",
                        executionId: row.executionId,
                        attempt: 1,
                        analysisVersion: requestUsed.analysisMetadata?.analysisVersion ?? ANALYSIS_VERSION,
                        promptVersion: requestUsed.analysisMetadata?.promptVersion ?? ANALYSIS_PROMPT_VERSION,
                        modelTag: requestUsed.model ?? modelConfig.model.tag
                    });
                    let analysisExecution = await executeFindingsRequest(requestUsed);
                    assertSuccessfulAnalysisResponse(analysisExecution);

                    let findingsPayload;
                    try {
                        findingsPayload = findingsResponseParser(
                            analysisExecution,
                            executionObservedModel
                        );
                    }
                    catch (initialError) {
                        if (!new Set(["INVALID_FINDINGS_JSON", "MISSING_FINAL_CONTENT"]).has(initialError?.code)) {
                            throw initialError;
                        }

                        retriedCount++;
                        const failureDescription = initialError.code === "MISSING_FINAL_CONTENT"
                            ? "returned no final content"
                            : "returned invalid JSON";
                        console.warn(
                            `Findings response for execution ${row.executionId} ${failureDescription}; retrying once.`,
                            initialError.details ?? initialError.message
                        );
                        appendIssueSynthesisConsole("WARN", "Findings response requires JSON recovery", {
                            progress,
                            executionId: row.executionId,
                            reason: initialError.code,
                            message: initialError.message
                        });
                        setStatus(
                            elements,
                            `${initialError.code === "MISSING_FINAL_CONTENT" ? "Empty final response" : "Malformed JSON"} for execution ${index + 1} of ${candidatesToProcess.length}; retrying once…`,
                            "loading"
                        );

                        requestUsed = buildFindingsJsonRecoveryRequest(composedRequest, initialError);
                        appendIssueSynthesisConsole("INFO", "LLM recovery request started", {
                            progress,
                            stage: "execution_finding_assessment_recovery",
                            executionId: row.executionId,
                            attempt: 2,
                            modelTag: requestUsed.model ?? modelConfig.model.tag
                        });
                        try {
                            analysisExecution = await executeFindingsRequest(requestUsed);
                            assertSuccessfulAnalysisResponse(analysisExecution);
                            findingsPayload = findingsResponseParser(
                                analysisExecution,
                                executionObservedModel
                            );
                        }
                        catch (retryError) {
                            throw new Error(
                                `Findings response recovery failed. Initial response: ${initialError.message} Retry response: ${retryError.message}`
                            );
                        }
                    }

                    const responsePerformance = analysisExecution?.response?.normalised?.performance ?? {};
                    const responseTokens = responsePerformance.tokenUsage ?? {};
                    appendIssueSynthesisConsole("INFO", "LLM response validated", {
                        progress,
                        executionId: row.executionId,
                        finishReason: analysisExecution?.response?.normalised?.outcome?.finishReason ?? null,
                        promptTokens: responseTokens.promptTokens ?? null,
                        outputTokens: responseTokens.outputTokens ?? null
                    });
                    const assessment = {
                        ...assessmentBuilder({
                            executionRow: row,
                            findingsPayload,
                            analysisExecution,
                            // Persist the exact analysis-only model request profile
                            // (including think:false), without changing the active
                            // experiment's model configuration.
                            modelConfig: requestUsed.modelConfig ?? modelConfig,
                            requestMetadata: requestUsed.analysisMetadata
                        }),
                        findingsAnalysisRunId: findingsAnalysisRun.analysisRunId
                    };
                    const cypher = cypherBuilder(assessment);
                    await persistAssessment(cypher);
                    analysedCount++;
                    appendIssueSynthesisConsole("INFO", "Finding assessment committed", {
                        progress,
                        executionId: row.executionId,
                        findingCount: assessment.findingCount ?? findingsPayload.findings?.length ?? null,
                        assessmentId: assessment.assessmentId ?? null,
                        analysisRunId: findingsAnalysisRun.analysisRunId
                    });
                }
                catch (error) {
                    failedCount++;
                    appendIssueSynthesisConsole("ERROR", "Execution finding assessment failed", {
                        progress,
                        executionId: row.executionId,
                        message: error.message
                    });
                    console.error(`Findings analysis failed for execution ${row.executionId}:`, error);
                }
            }

            stopped = stopped || findingsRunController.stopRequested;
            // Re-read the persisted findings so the diagram always reflects
            // what was successfully committed to Neo4j, not transient output.
            const summary = [
                `${analysedCount} newly analysed`,
                `${alreadyAnalysed} already analysed`,
                `${retriedCount} retried`,
                `${failedCount} failed`,
                candidates.length - candidatesToProcess.length > 0
                    ? `${candidates.length - candidatesToProcess.length} still pending`
                    : null
            ].filter(Boolean).join(" · ");
            appendIssueSynthesisConsole(failedCount > 0 ? "WARN" : "INFO", "Findings Analysis completed", {
                progress: `${analysedCount + failedCount}/${candidatesToProcess.length}`,
                analysed: analysedCount,
                alreadyAssessedForModel: alreadyAnalysed,
                retried: retriedCount,
                failed: failedCount,
                stillPending: candidates.length - candidatesToProcess.length
            });
            const runStatus = stopped ? "STOPPED" : failedCount > 0 ? (analysedCount > 0 ? "PARTIAL" : "FAILED") : "COMPLETED";
            await findingsAnalysisRun.updateStatus(runStatus, summary);
            findingsAnalysisRunFinalised = true;
            appendIssueSynthesisConsole("INFO", "Findings analysis run status committed", {
                analysisRunId: findingsAnalysisRun.analysisRunId,
                status: runStatus,
                summary
            });
            appendIssueSynthesisConsole("INFO", "Refreshing persisted execution findings");
            const refreshSucceeded = await loadSelectedSchemaData();
            if (!refreshSucceeded) {
                appendIssueSynthesisConsole("WARN", "Findings refresh did not complete", { message: "The findings run completed, but the analysis view could not be refreshed." });
            }
            setStatus(
                elements,
                stopped ? `Findings Analysis stopped. Completed assessments were retained: ${summary}.` : `Findings Analysis completed: ${summary}.${refreshSucceeded ? "" : " The view could not be refreshed."}`,
                stopped || failedCount > 0 || !refreshSucceeded ? "warning" : "ready"
            );
        }
        catch (error) {
            if (findingsAnalysisRun && !findingsAnalysisRunFinalised) {
                try {
                    await findingsAnalysisRun.updateStatus("FAILED", error.message);
                    findingsAnalysisRunFinalised = true;
                }
                catch (statusError) {
                    appendIssueSynthesisConsole("ERROR", "Findings analysis run status could not be committed", { message: statusError.message });
                }
            }
            appendIssueSynthesisConsole("ERROR", "Findings Analysis failed", { message: error.message });
            setStatus(elements, `Findings analysis could not be started: ${error.message}`, "error");
        }
        finally {
            findingsRunController.finish();
            isGeneratingFindings = false;
            if (elements.refreshButton) elements.refreshButton.disabled = false;
            if (elements.schemaSelect) elements.schemaSelect.disabled = true;
            setGenerateButtonState();
            if (experimentRefreshPending) {
                experimentRefreshPending = false;
                void initialise();
            }
        }
    }


    async function generateIssueSynthesis() {
        if (isLoading || isGeneratingFindings || isSynthesisingIssues) return;
        if (!executeReadQuery) {
            analysisRequested = true;
            await initialise();
            if (!executeReadQuery) return;
        }
        if (!currentSchemaDefinition || currentExecutionRows.length === 0) return;
        const population = getCorpusPopulation();
        const analysisExecutionRows = population.executionRows;
        if (!population.purpose) {
            setStatus(elements, "Select an analysis purpose before running Intervention Analysis.", "warning");
            return;
        }
        if (population.blockingReason) {
            setStatus(elements, population.blockingReason, "warning");
            return;
        }
        if (analysisExecutionRows.length === 0) {
            setStatus(elements, "The selected corpus population contains no eligible executions. Intervention Analysis cannot run on an empty population.", "warning");
            return;
        }
        const unassessedExecutionCount = analysisExecutionRows.filter(row => !hasCompletedFindingAssessment(row)).length;
        if (unassessedExecutionCount > 0) {
            setStatus(elements,
                `Run Findings Analysis for the selected corpus population before Intervention Analysis. ${unassessedExecutionCount} included execution(s) still lack a completed findings assessment. A completed assessment with zero findings is valid.`,
                "warning");
            return;
        }
        const selectedSchema = availableSchemas[0];
        const frozenExecutionIdsJson = JSON.stringify(analysisExecutionRows.map(row => row.executionId).sort());
        const executionsOutsideFrozenFindingsPopulation = analysisExecutionRows.filter(row =>
            !hasFrozenFindingsAssessmentForPopulation(row, frozenExecutionIdsJson, selectedSchema?.schemaId, activeExperiment)
        );
        if (executionsOutsideFrozenFindingsPopulation.length > 0) {
            setStatus(elements,
                `${executionsOutsideFrozenFindingsPopulation.length} included execution(s) do not have a completed Findings assessment linked to a frozen Findings Analysis run for this exact Experiment, schema and execution population. Re-run Findings Analysis for the selected population before Intervention Analysis.`,
                "warning");
            return;
        }
        if (!issueSynthesisRunController.start()) return;
        const interventionExperimentSnapshot = activeExperiment;
        if (!interventionExperimentSnapshot) {
            issueSynthesisRunController.finish();
            setStatus(elements, "Current Experiment context is unavailable for Intervention Analysis.", "error");
            return;
        }

        clearIssueSynthesisConsole();
        if (elements.issueSynthesisConsole) elements.issueSynthesisConsole.open = true;
        appendIssueSynthesisConsole("INFO", "Intervention Analysis started", {
            experimentId: activeExperiment?.id ?? null,
            experimentVersion: activeExperiment?.version ?? null,
            schemaId: availableSchemas[0]?.schemaId ?? null,
            analysisPurpose: population.purpose,
            includedCorpusClasses: population.includedCorpusClasses,
            executionCount: analysisExecutionRows.length,
            completedFindingAssessments: analysisExecutionRows.filter(hasCompletedFindingAssessment).length,
            pendingFindingAssessments: unassessedExecutionCount
        });
        issueSynthesisProgress = {
            visible: true,
            phase: "Preparing Intervention Analysis",
            completed: 0,
            total: 1,
            llmCallsStarted: 0,
            detail: "Verifying graph schema and freezing the execution population"
        };
        renderIssueSynthesisProgress();
        isSynthesisingIssues = true;
        setGenerateButtonState();
        if (elements.refreshButton) elements.refreshButton.disabled = true;
        if (elements.schemaSelect) elements.schemaSelect.disabled = true;

        try {
            const selectedSchema = availableSchemas[0];
            if (!selectedSchema) throw new Error("The selected Experiment has no saved schema-backed executions for Intervention Analysis.");
            appendIssueSynthesisConsole("INFO", "Analysis scope resolved", {
                schemaName: selectedSchema.name ?? "Schema",
                schemaVersion: selectedSchema.version ?? null,
                schemaId: selectedSchema.schemaId,
                experimentId: activeExperiment?.id ?? null,
                experimentVersion: activeExperiment?.version ?? null,
                analysisPurpose: population.purpose,
                includedCorpusClasses: population.includedCorpusClasses,
                executions: analysisExecutionRows.length,
                assessedExecutions: analysisExecutionRows.filter(hasCompletedFindingAssessment).length,
                excludedExecutions: population.excludedCount
            });
            appendIssueSynthesisConsole("INFO", "Loading analysis model configuration");
            const modelConfig = await loadAnalysisModelConfig(interventionExperimentSnapshot);
            if (!modelConfig?.model?.provider || !modelConfig?.model?.tag || !modelConfig?.id) {
                throw new Error("The analysis model configuration must include provider, model tag and a persisted configuration ID.");
            }
            appendIssueSynthesisConsole("INFO", "Analysis model configuration loaded", {
                profileId: modelConfig.id,
                profileVersion: modelConfig.version ?? null,
                provider: modelConfig.model.provider,
                modelTag: modelConfig.model.tag,
                parameters: modelConfig.parameters ?? {},
                providerRequest: modelConfig.providerRequest ?? {}
            });

            appendIssueSynthesisConsole("INFO", "Connecting to Neo4j");
            const neo4jClient = await loadPersistenceFirstNeo4jClient();
            if (typeof neo4jClient.connect === "function") await neo4jClient.connect();
            if (typeof neo4jClient.executeQuery !== "function") {
                throw new Error("The Neo4j client does not expose executeQuery for persistence-first analysis.");
            }
            appendIssueSynthesisConsole("INFO", "Neo4j connection ready");
            appendIssueSynthesisConsole("INFO", "Starting persistence-first analysis orchestration");

            const experimentSnapshot = interventionExperimentSnapshot;
            if (!experimentSnapshot) throw new Error("Current Experiment context is unavailable for Intervention Analysis.");
            const result = await persistenceFirstAnalysisRunner({
                executeReadQuery,
                experiment: {
                    id: experimentSnapshot.id,
                    version: experimentSnapshot.version,
                    references: experimentSnapshot.references
                },
                executeQuery: neo4jClient.executeQuery,
                executionRows: analysisExecutionRows,
                scopeCriteria: population.scopeCriteria,
                schema: {
                    schemaId: selectedSchema.schemaId,
                    name: selectedSchema.name ?? "Schema",
                    version: selectedSchema.version,
                    definitionJson: currentSchemaDefinition
                },
                modelConfig,
                executeLLMRequest: executeFindingsRequest,
                waitForBoundary: async label => {
                    const canContinue = await issueSynthesisRunController.waitUntilRunnable(() => {
                        updateIssueSynthesisControls();
                        updateIssueSynthesisProgressDetail(`Paused before ${label}`);
                        setStatus(elements, `Analysis paused before ${label}. Select Resume to continue or Stop to exit.`, "loading");
                    });
                    updateIssueSynthesisControls();
                    if (!canContinue) return false;
                    updateIssueSynthesisProgressDetail(`${label} in progress`);
                    return true;
                },
                onEvent: event => {
                    if (event.event === "LLM request started") issueSynthesisProgress.llmCallsStarted++;
                    appendIssueSynthesisConsole(event.level, event.event, {
                        at: event.at,
                        ...event.details
                    });
                    renderIssueSynthesisProgress();
                },
                onProgress: progress => {
                    setIssueSynthesisProgress(progress.phase, progress.completed, progress.total, progress.detail);
                    if (progress.phase === "Complete") {
                        setStatus(elements, `Intervention Analysis completed: ${progress.detail}.`, "ready");
                    }
                    else {
                        setStatus(elements, `${progress.phase}: ${progress.detail}`, "loading");
                    }
                }
            });

            if (result.status === "COMPLETED") {
                const refreshed = await loadSelectedSchemaData();
                const refreshText = refreshed
                    ? "The current evidence view has been refreshed from the persisted GroupingResult."
                    : "The analysis completed, but the evidence view could not be refreshed.";
                setStatus(elements,
                    `Intervention Analysis completed. ${result.totals.patterns} patterns, ${result.totals.candidates} candidates, ${result.totals.comparisons} comparisons, ${result.totals.groups} groups. ${refreshText}`,
                    refreshed ? "ready" : "warning");
            }
            else if (result.status === "INCOMPLETE_ASSESSMENTS") {
                setStatus(elements,
                    `Analysis run ${result.analysisRunId} is incomplete: ${result.totals.comparisons} comparisons completed and ${result.totals.outstandingComparisons} remain outstanding. A non-authoritative grouping preview was saved.`,
                    "warning");
            }
            else if (result.status === "STOPPED_INCOMPLETE") {
                setStatus(elements,
                    `Intervention Analysis run ${result.analysisRunId} was stopped at a persistence checkpoint. Completed records were retained; no final grouping was asserted.`,
                    "warning");
            }
        }
        catch (error) {
            appendIssueSynthesisConsole("ERROR", "Intervention Analysis failed", {
                analysisRunId: error.analysisRunId,
                message: error.message,
                code: error.code
            });
            setStatus(elements,
                `Intervention Analysis failed${error.analysisRunId ? ` (${error.analysisRunId})` : ""}: ${error.message}`,
                "error");
        }
        finally {
            issueSynthesisRunController.finish();
            isSynthesisingIssues = false;
            if (elements.refreshButton) elements.refreshButton.disabled = false;
            if (elements.schemaSelect) elements.schemaSelect.disabled = true;
            setGenerateButtonState();
            if (experimentRefreshPending) {
                experimentRefreshPending = false;
                void initialise();
            }
        }
    }

    function handleTabClick() {
        analysisRequested = true;
        if (!initialised && !isLoading) void initialise();
    }

    function handleRefreshClick() {
        analysisRequested = true;
        if (!isLoading && !isGeneratingFindings && !isSynthesisingIssues) void initialise();
    }

    function handleCorpusPopulationChange() {
        if (!isLoading && !isGeneratingFindings && !isSynthesisingIssues) void loadSelectedSchema();
    }

    function handleExtendedQuestionSelectionChange(event) {
        if (isLoading || isGeneratingFindings || isSynthesisingIssues) return;
        const target = event?.target;
        if (target?.type !== "checkbox" || typeof target.value !== "string") return;
        if (target.checked) selectedExtendedQuestionKeys.add(target.value);
        else selectedExtendedQuestionKeys.delete(target.value);
        if (elements.extendedQuestionSummary) {
            const availableCount = buildExtendedQuestionOptions(currentExecutionRows).length;
            elements.extendedQuestionSummary.textContent = `Extended questions · ${selectedExtendedQuestionKeys.size} selected of ${availableCount}`;
        }
        void loadSelectedSchema();
    }

    function handleGenerateFindingsClick() {
        void generateFindings();
    }

    function handleFindingsPauseClick() {
        if (!findingsRunController.requestPause()) return;
        updateFindingsRunControls();
        setStatus(elements, "Pause requested. The current execution assessment will finish and be persisted before Findings Analysis pauses.", "loading");
    }

    function handleFindingsStopClick() {
        if (!findingsRunController.requestStop()) return;
        appendIssueSynthesisConsole("WARN", "Findings Analysis stop requested", {
            behaviour: "finish and persist the active execution assessment; do not start another execution"
        });
        updateFindingsRunControls();
        setStatus(elements, "Stop requested. The current execution assessment will finish and be persisted; completed assessments will be retained.", "loading");
    }

    function handleSynthesizeIssuesClick() {
        if (issueSynthesisRunController.state === "paused") {
            issueSynthesisRunController.resume();
            updateIssueSynthesisControls();
            updateIssueSynthesisProgressDetail("Resuming after pause");
            setStatus(elements, "Resuming Intervention Analysis…", "loading");
            return;
        }
        void generateIssueSynthesis();
    }

    function handleIssueSynthesisPauseClick() {
        if (!issueSynthesisRunController.requestPause()) return;
        updateIssueSynthesisControls();
        setStatus(
            elements,
            "Pause requested. The current LLM transaction will finish before analysis pauses.",
            "loading"
        );
        updateIssueSynthesisProgressDetail("Pause requested; current transaction will finish");
    }

    function handleIssueSynthesisStopClick() {
        if (!issueSynthesisRunController.requestStop()) return;
        appendIssueSynthesisConsole("WARN", "Stop requested", { behaviour: "finish the active request and persistence checkpoint; retain completed records and withhold final grouping" });
        updateIssueSynthesisControls();
        setStatus(
            elements,
            "Stop requested. The current LLM request and persistence checkpoint will finish; completed records will be retained and final grouping withheld.",
            "loading"
        );
        updateIssueSynthesisProgressDetail("Stop requested; current request and persistence checkpoint will finish");
    }

    function handleCopyIssueSynthesisConsoleClick() {
        void copyIssueSynthesisConsole();
    }

    function handleClearIssueSynthesisConsoleClick() {
        clearIssueSynthesisConsole();
    }

    elements.analysisTab.addEventListener("click", handleTabClick);
    elements.refreshButton.addEventListener("click", handleRefreshClick);
    // Schema is displayed as configuration context only; Current Experiment owns scope.
    if (experimentContext?.subscribe) {
        unsubscribeExperimentContext = experimentContext.subscribe(event => {
            if (event.type !== "selected" || !analysisRequested) return;
            if (!initialised) {
                if (isLoading) experimentRefreshPending = true;
                else void initialise();
                return;
            }
            experimentRefreshPending = true;
            if (!isLoading && !isGeneratingFindings && !isSynthesisingIssues) {
                experimentRefreshPending = false;
                void initialise();
            }
        });
    }
    elements.corpusPopulationSelect?.addEventListener("change", handleCorpusPopulationChange);
    elements.extendedQuestionOptions?.addEventListener("change", handleExtendedQuestionSelectionChange);
    elements.generateFindingsButton?.addEventListener("click", handleGenerateFindingsClick);
    elements.findingsPauseButton?.addEventListener("click", handleFindingsPauseClick);
    elements.findingsStopButton?.addEventListener("click", handleFindingsStopClick);
    elements.synthesizeIssuesButton?.addEventListener("click", handleSynthesizeIssuesClick);
    elements.issueSynthesisPauseButton?.addEventListener("click", handleIssueSynthesisPauseClick);
    elements.issueSynthesisStopButton?.addEventListener("click", handleIssueSynthesisStopClick);
    elements.issueSynthesisConsoleCopyButton?.addEventListener("click", handleCopyIssueSynthesisConsoleClick);
    elements.issueSynthesisConsoleClearButton?.addEventListener("click", handleClearIssueSynthesisConsoleClick);
    elements.validationFailureEventsButton?.addEventListener("click", handleValidationFailureEventsToggleClick);

    return {
        refresh: initialise,
        loadSelectedSchema,
        generateFindings,
        generateIssueSynthesis,
        appendEventLog: appendIssueSynthesisConsole,
        destroy() {
            requestSequence++;
            elements.analysisTab.removeEventListener("click", handleTabClick);
            elements.refreshButton.removeEventListener("click", handleRefreshClick);
            unsubscribeExperimentContext?.();
            elements.corpusPopulationSelect?.removeEventListener("change", handleCorpusPopulationChange);
            elements.extendedQuestionOptions?.removeEventListener("change", handleExtendedQuestionSelectionChange);
            elements.generateFindingsButton?.removeEventListener("click", handleGenerateFindingsClick);
            elements.findingsPauseButton?.removeEventListener("click", handleFindingsPauseClick);
            elements.findingsStopButton?.removeEventListener("click", handleFindingsStopClick);
            elements.synthesizeIssuesButton?.removeEventListener("click", handleSynthesizeIssuesClick);
            elements.issueSynthesisPauseButton?.removeEventListener("click", handleIssueSynthesisPauseClick);
            elements.issueSynthesisStopButton?.removeEventListener("click", handleIssueSynthesisStopClick);
            elements.issueSynthesisConsoleCopyButton?.removeEventListener("click", handleCopyIssueSynthesisConsoleClick);
            elements.issueSynthesisConsoleClearButton?.removeEventListener("click", handleClearIssueSynthesisConsoleClick);
            elements.validationFailureEventsButton?.removeEventListener("click", handleValidationFailureEventsToggleClick);
            validationFailureComparisonController?.destroy();
            inspectionController.destroy();
            if (findingsRunController.state !== "idle") {
                findingsRunController.requestStop();
            }
            if (issueSynthesisRunController.state !== "idle") {
                issueSynthesisRunController.requestStop();
            }
        }
    };
}
