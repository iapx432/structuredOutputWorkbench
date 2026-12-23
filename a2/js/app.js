/* =========================================
   Application entry point

   Connects the external asset, LLM and UI modules.
   Supports sequential repeated executions of one fixed request.
========================================= */

import { CONFIG } from "./config/config.js";
import { MODES } from "./interpretation/modes.js";
import { executeLLMRequest } from "./llm/llmClient.js";
import { EXPERIMENT_CATALOGUE, getExperimentReferenceKey } from "./assets/experimentCatalogue.js";
import { currentExperimentContext } from "./experiment/currentExperimentContext.js";
import { toResolvedExperimentSnapshot } from "./experiment/experimentContext.js";
import { CORPUS_CLASSES, validateCorpusClass } from "./assets/questionCorpus.js";
import { retrieveExperimentTaxonomy } from "./assets/experimentTaxonomyRetrieval.js";
import { composeExternalRequest } from "./interpretation/externalRequestComposer.js";
import { resolveReferenceContextValues } from "./interpretation/referenceContext.js";
import { createExecutionRecord } from "./llm/execution/executionRecord.js";
import {
    getUIElements,
    getSelectedMode
} from "./ui/ui.js";
import {
    appendResponse,
    appendStructuredResponse
} from "./ui/answerRenderer.js";
import { appendBatchPropertyReport } from "./ui/batchPropertyReportRenderer.js";
import { createProtocolEntry } from "./ui/protocolRenderer.js";
import { appendBatchVisualisation } from "./ui/batchVisualisation.js";
import {
    installWorkspaceNavigation,
    installAnalysisSplitter,
    installAnalysisConsoleSplitter
} from "./ui/workspace.js";
import { installAnalysisWorkspace } from "./analysis/analysisController.js";
import { executionRecordToCypher } from "./llm/execution/executionRecordToCypher.js";
import { validationAssessmentToCypher } from "./llm/execution/validationAssessmentToCypher.js";
import { BatchExecutionController } from "./execution/batchExecutionController.js";
import { createBatchProgressSnapshot } from "./execution/batchProgress.js";
import { installConnectionSetup } from "./ui/connectionSetup.js";
import { installDocsViewer } from "./ui/docsViewer.js";
import {
    SCHEMA_EVIDENCE_MAP_DEFAULT_REPEAT_COUNT,
    SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT,
    composeSchemaEvidenceMapRequest,
    parseCombinedSchemaEvidenceMapResponse,
    buildSchemaEvidenceMap
} from "./analysis/schemaEvidenceMap.js";
import { renderSchemaEvidenceMap } from "./ui/schemaEvidenceMapRenderer.js";


const {
    answer,
    protocol,
    executionViewTab,
    analysisViewTab,
    docsViewTab,
    executionView,
    analysisView,
    docsView,
    docsSearch,
    docsSearchStatus,
    docsNavigation,
    docsTitle,
    docsPath,
    docsArticle,
    docsToc,
    analysisWorkspaceLayout,
    analysisConsoleSplitter,
    analysisSplitLayout,
    analysisSplitter,
    analysisCanvas,
    analysisInspection,
    analysisValidationFailureEventsButton,
    analysisValidationFailureEventsNav,
    analysisValidationFailureComparison,
    analysisStatus,
    analysisSchemaSelect,
    analysisCorpusPopulationSelect,
    analysisCorpusBanner,
    analysisExtendedQuestionSelection,
    analysisExtendedQuestionSummary,
    analysisExtendedQuestionOptions,
    analysisFindingsRunScope,
    analysisRefreshButton,
    analysisGenerateFindingsButton,
    analysisFindingsPauseButton,
    analysisFindingsStopButton,
    analysisSynthesizeIssuesButton,
    analysisIssuePauseButton,
    analysisIssueStopButton,
    analysisIssueProgressRow,
    analysisIssueProgress,
    analysisIssueProgressText,
    analysisIssueConsole,
    analysisIssueConsoleOutput,
    analysisIssueConsoleCount,
    analysisIssueConsoleCopyButton,
    analysisIssueConsoleClearButton,
    analysisScopeSummary,
    schemaEvidenceMapRepeatCount,
    schemaEvidenceMapRunButton,
    schemaEvidenceMapStopButton,
    schemaEvidenceMapProgressRow,
    schemaEvidenceMapProgress,
    schemaEvidenceMapProgressText,
    schemaEvidenceMapPanel,
    schemaEvidenceMapContent,
    question,
    questionAnalysisModeSelect,
    corpusClassSelect,
    corpusClassBanner,
    status,
    currentExperimentContextControl,
    currentExperimentSelect,
    repeatCountInput,
    runButton,
    pauseButton,
    stopButton,
    copyContextButton,
    saveExecutionGraphCheckbox
} = getUIElements();


let isThinking = false;
let latestPortableContext = null;
let activeProgressUpdater = null;
let classifiedQuestionSnapshot = null;
let lastQuestionBatchCompleted = false;
let experimentContextReady = false;
let experimentContextSelectionPending = false;
let experimentContextInitialized = false;
let applicationUnlocked = false;
let latestSchemaEvidenceContext = null;
let schemaEvidenceMapRunning = false;
let schemaEvidenceMapStopRequested = false;

const batchExecutionController = new BatchExecutionController();


installWorkspaceNavigation({
    executionTab: executionViewTab,
    analysisTab: analysisViewTab,
    docsTab: docsViewTab,
    executionView,
    analysisView,
    docsView
});

installDocsViewer({
    search: docsSearch,
    searchStatus: docsSearchStatus,
    navigation: docsNavigation,
    title: docsTitle,
    path: docsPath,
    article: docsArticle,
    toc: docsToc
});

installAnalysisSplitter({
    container: analysisSplitLayout,
    splitter: analysisSplitter,
    revealTrigger: analysisViewTab
});

installAnalysisConsoleSplitter({
    container: analysisWorkspaceLayout,
    splitter: analysisConsoleSplitter,
    revealTrigger: analysisViewTab
});


const analysisWorkspace = installAnalysisWorkspace({
    analysisTab: analysisViewTab,
    schemaSelect: analysisSchemaSelect,
    corpusPopulationSelect: analysisCorpusPopulationSelect,
    corpusPopulationBanner: analysisCorpusBanner,
    extendedQuestionSelection: analysisExtendedQuestionSelection,
    extendedQuestionSummary: analysisExtendedQuestionSummary,
    extendedQuestionOptions: analysisExtendedQuestionOptions,
    findingsRunScope: analysisFindingsRunScope,
    refreshButton: analysisRefreshButton,
    generateFindingsButton: analysisGenerateFindingsButton,
    findingsPauseButton: analysisFindingsPauseButton,
    findingsStopButton: analysisFindingsStopButton,
    synthesizeIssuesButton: analysisSynthesizeIssuesButton,
    issueSynthesisPauseButton: analysisIssuePauseButton,
    issueSynthesisStopButton: analysisIssueStopButton,
    issueSynthesisProgressRow: analysisIssueProgressRow,
    issueSynthesisProgress: analysisIssueProgress,
    issueSynthesisProgressText: analysisIssueProgressText,
    issueSynthesisConsole: analysisIssueConsole,
    issueSynthesisConsoleOutput: analysisIssueConsoleOutput,
    issueSynthesisConsoleCount: analysisIssueConsoleCount,
    issueSynthesisConsoleCopyButton: analysisIssueConsoleCopyButton,
    issueSynthesisConsoleClearButton: analysisIssueConsoleClearButton,
    status: analysisStatus,
    scopeSummary: analysisScopeSummary,
    chart: analysisCanvas,
    inspection: analysisInspection,
    validationFailureEventsButton: analysisValidationFailureEventsButton,
    validationFailureEventsNav: analysisValidationFailureEventsNav,
    validationFailureComparison: analysisValidationFailureComparison
}, {
    // Analysis reads the same resolved Current Experiment snapshot as Question execution.
    experimentContext: currentExperimentContext
});


function setApplicationUnlocked(unlocked) {

    applicationUnlocked = Boolean(unlocked);
    document.body.dataset.appState = applicationUnlocked ? "ready" : "locked";

    const lockedElements = [
        document.getElementById("workspace-tabs"),
        document.getElementById("answer-panel"),
        analysisView,
        docsView,
        document.getElementById("controls-row"),
        question,
        corpusClassBanner,
        document.getElementById("execution-control-row")
    ].filter(Boolean);

    for (const target of lockedElements) {
        target.inert = !applicationUnlocked;
    }

    if (!applicationUnlocked) {
        status.textContent = "Workbench locked. Verify both provider connections and select Continue.";
    }
}


function hasActiveWorkbenchOperation() {

    if (schemaEvidenceMapRunning) {
        return true;
    }

    if (batchExecutionController.state !== "idle") {
        return true;
    }

    if (analysisStatus?.dataset?.state === "loading") {
        return true;
    }

    const activeStates = new Set(["running", "pause-requested", "stopping"]);
    const analysisControls = [
        document.getElementById("analysis-findings-run"),
        document.getElementById("analysis-synthesize-issues")
    ];

    return analysisControls.some(control =>
        activeStates.has(control?.dataset?.state ?? "")
    );

}


function initializeQuestionAnalysisModes() {

    if (!questionAnalysisModeSelect) {
        return;
    }

    // MODES is the single source of truth. New analysis modes become
    // available here when they are added to the mode definitions.
    for (const [modeId, definition] of Object.entries(MODES)) {
        const option = document.createElement("option");
        option.value = modeId;
        option.textContent = definition.label;
        option.title = definition.tooltip;
        questionAnalysisModeSelect.appendChild(option);
    }

    updateQuestionAnalysisModeDescription();

}


function updateQuestionAnalysisModeDescription() {

    const selectedMode = getSelectedMode();
    const definition = MODES[selectedMode];
    const description = definition?.tooltip ??
        "Select the interpretation assets to apply to this question.";

    if (questionAnalysisModeSelect) {
        questionAnalysisModeSelect.title = description;
    }

    const control = document.getElementById("question-analysis-mode-control");
    if (control) {
        control.title = description;
    }

    updateBatchControlUI();

}


initializeQuestionAnalysisModes();
questionAnalysisModeSelect?.addEventListener(
    "change",
    updateQuestionAnalysisModeDescription
);


function updateCorpusClassBanner() {

    if (!corpusClassBanner) {
        return;
    }

    const corpusClass = corpusClassSelect?.value ?? "";
    const messages = {
        core: "CORE — Supported operating domain. This is the principal asset-development population.",
        extended: "EXTENDED — Supported, but less common or more demanding. Include selectively in asset-development analysis.",
        outlier: "OUTLIER — Outside the current support envelope. Use for resilience testing; do not change interpretation assets based solely on this result."
    };

    corpusClassBanner.dataset.corpusClass = corpusClass || "unclassified";
    corpusClassBanner.textContent = messages[corpusClass] ??
        "Select a corpus class before running. The classification is saved with every execution.";

}

corpusClassSelect?.addEventListener("change", () => {
    classifiedQuestionSnapshot = corpusClassSelect.value
        ? question.value.trim()
        : null;
    updateCorpusClassBanner();
    updateBatchControlUI();
});

question?.addEventListener("input", () => {

    // Keep the completion indication visible until the next question is entered.
    if (lastQuestionBatchCompleted && question.value.trim().length > 0) {
        lastQuestionBatchCompleted = false;
        updateBatchControlUI();
    }

    // A class belongs to the exact question text that was classified.
    // Editing the question invalidates that selection while the batch is idle.
    if (
        batchExecutionController.state === "idle" &&
        classifiedQuestionSnapshot !== null &&
        question.value.trim() !== classifiedQuestionSnapshot
    ) {
        corpusClassSelect.value = "";
        classifiedQuestionSnapshot = null;
        updateCorpusClassBanner();
        updateBatchControlUI();
    }

});

updateCorpusClassBanner();


function updateBatchControlUI() {

    const state = batchExecutionController.state;

    if (runButton) {
        const executionInProgress = ["running", "pause-requested", "stopping"].includes(state);
        const selectionsRequired = state === "idle";
        const modeRequired = selectionsRequired && !MODES[getSelectedMode()];
        const corpusClassRequired = selectionsRequired &&
            !CORPUS_CLASSES.includes(corpusClassSelect?.value ?? "");
        const experimentContextRequired = selectionsRequired &&
            (!experimentContextReady || experimentContextSelectionPending ||
                !currentExperimentContext.getCurrent());
        const requiredSelectionMissing = modeRequired || corpusClassRequired ||
            experimentContextRequired;

        const completionPending = state === "idle" && lastQuestionBatchCompleted;
        runButton.disabled = executionInProgress || schemaEvidenceMapRunning || requiredSelectionMissing;
        runButton.dataset.state = completionPending ? "complete" : state;
        runButton.textContent = state === "paused" ? "▶ Resume Question Analysis" :
            state === "running" ? "▶ Running Question Analysis…" :
                completionPending ? "✓ Question Analysis Complete" : "▶ Run Question Analysis";
        runButton.title = completionPending
            ? "The previous question batch has finished. Enter a new question to start another batch."
            : state === "paused"
                ? "Resume Question Analysis (Enter)."
                : modeRequired
                    ? "Choose a Question Analysis Mode before running."
                    : corpusClassRequired
                        ? "Select a Corpus class before running."
                        : experimentContextRequired
                            ? "Select a valid Current Experiment and wait for it to finish loading."
                            : "Run Question Analysis (Enter).";
    }

    if (pauseButton) {
        pauseButton.disabled = state !== "running";
        pauseButton.classList.toggle(
            "active",
            state === "pause-requested" || state === "paused"
        );
        pauseButton.textContent = state === "pause-requested"
            ? "Ⅱ Pausing" : "Ⅱ Pause";
    }

    if (stopButton) {
        stopButton.disabled = state === "idle" || state === "stopping";
        stopButton.classList.toggle("active", state === "stopping");
        stopButton.textContent = state === "stopping"
            ? "■ Stopping" : "■ Stop";
    }

}


function updateSchemaEvidenceMapControls() {

    const hasContext = Boolean(
        latestSchemaEvidenceContext?.question &&
        latestSchemaEvidenceContext?.resolvedExperiment?.assets?.schema &&
        latestSchemaEvidenceContext?.resolvedExperiment?.assets?.semantics &&
        latestSchemaEvidenceContext?.sourceComposedRequest?.mode === "schema"
    );

    if (schemaEvidenceMapRepeatCount) {
        schemaEvidenceMapRepeatCount.disabled = schemaEvidenceMapRunning;
        schemaEvidenceMapRepeatCount.min = "1";
        schemaEvidenceMapRepeatCount.max = String(SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT);
        if (!schemaEvidenceMapRepeatCount.value) {
            schemaEvidenceMapRepeatCount.value = String(SCHEMA_EVIDENCE_MAP_DEFAULT_REPEAT_COUNT);
        }
    }

    if (schemaEvidenceMapRunButton) {
        schemaEvidenceMapRunButton.disabled =
            !hasContext ||
            schemaEvidenceMapRunning ||
            isThinking ||
            batchExecutionController.state !== "idle";
        schemaEvidenceMapRunButton.title = hasContext
            ? `Map evidence spans for the last completed Schema-mode Question Analysis. Source: ${latestSchemaEvidenceContext.question}`
            : "Run a successful Question Analysis in Schema mode to enable the evidence map.";
        schemaEvidenceMapRunButton.dataset.state = schemaEvidenceMapRunning ? "running" : "idle";
        schemaEvidenceMapRunButton.textContent = schemaEvidenceMapRunning
            ? "▶ Mapping evidence…"
            : "▶ Run Schema Evidence Map";
    }

    if (schemaEvidenceMapStopButton) {
        schemaEvidenceMapStopButton.disabled = !schemaEvidenceMapRunning;
    }

}


function setModeControlsDisabled(disabled) {

    if (questionAnalysisModeSelect) {
        questionAnalysisModeSelect.disabled = disabled;
    }

    if (corpusClassSelect) {
        corpusClassSelect.disabled = disabled;
    }

    if (repeatCountInput) {
        repeatCountInput.disabled = disabled;
    }

    // Keep the persistence choice fixed for the duration of a batch.
    if (saveExecutionGraphCheckbox) {
        saveExecutionGraphCheckbox.disabled = disabled;
    }

    if (currentExperimentSelect) {
        currentExperimentSelect.disabled = disabled;
    }

}


function updateCurrentExperimentIndicator(context, state = "ready") {

    if (!currentExperimentContextControl) {
        return;
    }

    currentExperimentContextControl.dataset.state = state;

    if (context) {
        const reference = `${context.id} v${context.version}`;
        currentExperimentContextControl.title = [
            `Current workspace experiment: ${context.name} (${reference}).`,
            context.description,
            "Question execution and Analysis both use this selected Experiment as their shared workspace context."
        ].filter(Boolean).join("\n");
    }
    else {
        currentExperimentContextControl.title =
            "No valid Current Experiment is selected. Select an available experiment.";
    }

}


async function selectWorkspaceExperiment(reference, { initial = false } = {}) {

    if (!currentExperimentSelect) {
        return null;
    }

    const previous = currentExperimentContext.getCurrent();
    const requestedLabel = EXPERIMENT_CATALOGUE.find(item =>
        item.id === reference.id && item.version === reference.version
    )?.label ?? `${reference.id} v${reference.version}`;

    currentExperimentSelect.disabled = true;
    experimentContextSelectionPending = true;
    updateCurrentExperimentIndicator(previous, "loading");
    updateBatchControlUI();
    if (status) {
        status.textContent = `Loading experiment context: ${requestedLabel}…`;
    }

    try {
        const context = await currentExperimentContext.select(reference);
        experimentContextReady = true;
        currentExperimentSelect.value = getExperimentReferenceKey(context);
        updateCurrentExperimentIndicator(context, "ready");

        if (status) {
            status.textContent = initial
                ? `Current experiment context loaded: ${context.name} (v${context.version}).`
                : `Current experiment context selected: ${context.name} (v${context.version}).`;
        }

        return context;
    }
    catch (error) {
        const retainedContext = currentExperimentContext.getCurrent();
        experimentContextReady = Boolean(retainedContext);
        currentExperimentSelect.value = retainedContext
            ? getExperimentReferenceKey(retainedContext)
            : "";
        updateCurrentExperimentIndicator(
            retainedContext,
            retainedContext ? "ready" : "error"
        );

        if (status) {
            status.textContent = `Could not select experiment: ${error.message}`;
        }

        console.error("Current Experiment selection failed:", error);
        return null;
    }
    finally {
        experimentContextSelectionPending = false;
        currentExperimentSelect.disabled =
            batchExecutionController.state !== "idle";
        updateBatchControlUI();
    }

}


function initializeExperimentContext() {

    if (!currentExperimentSelect || experimentContextInitialized) {
        return;
    }

    experimentContextInitialized = true;
    currentExperimentSelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select an experiment...";
    placeholder.disabled = true;
    placeholder.selected = true;
    currentExperimentSelect.appendChild(placeholder);

    for (const reference of EXPERIMENT_CATALOGUE) {
        const option = document.createElement("option");
        option.value = getExperimentReferenceKey(reference);
        option.textContent = reference.label;
        option.title = `${reference.id} v${reference.version}`;
        currentExperimentSelect.appendChild(option);
    }

    currentExperimentSelect.addEventListener("change", () => {
        const reference = EXPERIMENT_CATALOGUE.find(item =>
            getExperimentReferenceKey(item) === currentExperimentSelect.value
        );

        if (!reference) {
            const current = currentExperimentContext.getCurrent();
            currentExperimentSelect.value = current
                ? getExperimentReferenceKey(current)
                : "";
            return;
        }

        selectWorkspaceExperiment(reference);
    });

    const defaultReference = CONFIG.execution?.externalExperiment;
    const isAvailable = EXPERIMENT_CATALOGUE.some(item =>
        item.id === defaultReference?.id && item.version === defaultReference?.version
    );

    if (!isAvailable) {
        experimentContextReady = false;
        currentExperimentSelect.disabled = false;
        updateCurrentExperimentIndicator(null, "error");
        if (status) {
            status.textContent = "The configured startup Experiment is not present in the experiment catalogue.";
        }
        updateBatchControlUI();
        return;
    }

    currentExperimentSelect.value = getExperimentReferenceKey(defaultReference);
    selectWorkspaceExperiment(defaultReference, { initial: true });

}


function getRepeatCount() {

    const value = Number(repeatCountInput?.value ?? 1);

    if (!Number.isSafeInteger(value) || value < 1) {
        throw new Error("Repeat count must be a positive whole number.");
    }

    return value;

}


function createPortableContextText({ messages, mode, request, executionSource }) {

    const provider = request?.provider ?? request?.modelConfig?.model?.provider ?? "unknown";
    const model = request?.model ??
        request?.modelConfig?.model?.tag ??
        CONFIG[provider]?.model ?? null;
    const responseConstraint = request?.requestBody?.format ??
        request?.jsonSchema ??
        null;

    const portableContext = {
        purpose: "Reproduce or compare this LLM interpretation request.",
        executionSource,
        provider,
        model,
        mode,
        modeDescription: MODES[mode].label,
        messages,
        responseConstraint
    };

    return [
        "LLM INTERPRETATION CONTEXT",
        "",
        "Please interpret the user question using the context below. " +
            "This is a context-engineering comparison; preserve the " +
            "distinction between instructions, semantic information and " +
            "formal output constraints.",
        "",
        JSON.stringify(portableContext, null, 2)
    ].join("\n");

}


function getFinalContent(execution) {

    const generatedContent =
        execution?.response?.normalised?.generatedContent ?? [];

    const finalItem = generatedContent.find(
        item => item.channel === "final" &&
            item.contentType === "text" &&
            typeof item.content === "string"
    );

    return finalItem?.content ?? "";

}


function getThinkingContent(execution) {

    const generatedContent =
        execution?.response?.normalised?.generatedContent ?? [];

    const thinkingItem = generatedContent.find(
        item => item.channel === "thinking" &&
            item.contentType === "text" &&
            typeof item.content === "string"
    );

    return thinkingItem?.content ?? "";

}


function getProtocolResponse(execution) {

    const rawResponse = execution?.response?.raw?.response;

    if (!rawResponse) {
        return null;
    }

    return {
        status: rawResponse.status ?? null,
        statusText: rawResponse.statusText ?? "",
        headers: rawResponse.headers ?? {},
        bodyText: rawResponse.body?.text ?? "",

        performance:
            execution?.response?.normalised?.performance ?? null
    };

}


function createExecutionConfiguration(selectedMode, messages, options = {}) {

    const {
        request = null,
        resolvedExperiment = null,
        composedRequest = null
    } = options;

    const systemMessage = messages.find(
        message => message.role === "system"
    );

    const providerName = request?.provider ??
        composedRequest?.provider;

    if (!providerName) {
        throw new Error("Execution configuration is missing its provider identity.");
    }
    const providerConfig = CONFIG[providerName] ?? {};
    const requestBody = request?.requestBody ?? {};
    const modelTag = request?.model ??
        requestBody.model ??
        composedRequest?.model ??
        providerConfig.model ??
        null;
    const parameters = requestBody.options ??
        composedRequest?.modelConfig?.parameters ??
        (providerConfig.num_ctx !== undefined
            ? { num_ctx: providerConfig.num_ctx }
            : {});
    const formatConstraint = requestBody.format ??
        composedRequest?.jsonSchema ??
        null;

    const configuration = {
        host: CONFIG.host ?? "",
        provider: {
            name: providerName,
            url: request?.url ?? providerConfig.url ?? ""
        },
        model: {
            requestedTag: modelTag ?? "unknown",
            resolvedName: null,
            digest: null,
            metadata: null
        },
        generation: {
            parameters
        },
        responseFormat: {
            enabled: Boolean(formatConstraint),
            type: formatConstraint ? "json-schema" : undefined
        },
        interpretation: selectedMode ?? "",
        instructions: systemMessage?.content ?? null,
        schema: selectedMode === "schema"
            ? resolvedExperiment?.assets?.schema
            : undefined
    };

    return configuration;

}


function createSyntheticFailureExecution({
    error,
    request,
    provider,
    questionSubmittedAt,
    durationSeconds
}) {

    return {
        provider: provider ?? request?.provider ?? "unknown",
        request,
        timestamps: {
            questionSubmittedAt,
            transportFailedAt: new Date().toISOString()
        },
        transport: {
            success: false,
            error: error.message ?? String(error),
            durationSeconds
        },
        response: null
    };

}


/**
 * Execute one repetition and render its protocol/answer output.
 * The messages passed to this function are built once per batch,
 * so all repetitions use the same prompt and reference context.
 */
async function executeOneRun({
    userQuestion,
    selectedMode,
    questionSubmittedAt,
    runNumber,
    repeatCount,
    composedRequest,
    schemaAsset,
    taxonomyRetrieval,
    initialBatchProgress,
    onProtocolEntry
}) {

    const runStartTime = performance.now();
    let protocolEntry = null;
    let requestForFailure = null;
    let execution;

    const displayQuestion = repeatCount > 1
        ? `${userQuestion} · Run ${runNumber} of ${repeatCount}`
        : userQuestion;

    const registerProtocolEntry = actualRequest => {
        protocolEntry = createProtocolEntry(
            protocol,
            actualRequest,
            composedRequest?.promptComponents ?? null,
            initialBatchProgress,
            taxonomyRetrieval
        );
        onProtocolEntry?.(protocolEntry);
    };

    try {

        const onRequestReady = actualRequest => {
            requestForFailure = actualRequest;
            registerProtocolEntry(actualRequest);
        };

        execution = await executeLLMRequest({
            composedRequest,
            onRequestReady
        });

    }
    catch (error) {

        const durationSeconds =
            (performance.now() - runStartTime) / 1000;

        if (!protocolEntry && requestForFailure) {
            try {
                registerProtocolEntry(requestForFailure);
            }
            catch (protocolError) {
                console.error("Protocol inspector error:", protocolError);
            }
        }

        protocolEntry?.setLocalError(error.message);

        appendResponse(
            answer,
            displayQuestion,
            `**Execution failed:** ${error.message}`,
            durationSeconds,
            selectedMode
        );

        return {
            succeeded: false,
            error,
            durationSeconds,
            protocolEntry,
            execution: createSyntheticFailureExecution({
                error,
                request: requestForFailure,
                provider: composedRequest?.provider,
                questionSubmittedAt,
                durationSeconds
            }),
            request: requestForFailure
        };

    }


    // Retain the batch submission time while each execution has its
    // own request, response and completion timestamps.

    execution.timestamps = {
        ...(execution.timestamps ?? {}),
        questionSubmittedAt
    };

    if (
        execution.transport?.success !== true &&
        !execution.timestamps.transportFailedAt
    ) {
        execution.timestamps.transportFailedAt = new Date().toISOString();
    }


    if (!protocolEntry) {

        registerProtocolEntry(execution?.request ?? requestForFailure);

    }


    const protocolResponse = getProtocolResponse(execution);
    const thinkingContent = getThinkingContent(execution);
    const transportSucceeded = execution?.transport?.success === true;
    const httpSucceeded =
        execution?.response?.normalised?.outcome?.httpSuccess === true;
    const content = getFinalContent(execution);
    const hasGeneratedFinal = content.length > 0;
    const succeeded =
        transportSucceeded && httpSucceeded && hasGeneratedFinal;


    if (protocolResponse) {

        protocolEntry.setResponse(
            protocolResponse,
            succeeded,
            thinkingContent
        );


    }
    else {

        protocolEntry.setLocalError(
            execution?.transport?.error ??
            execution?.response?.normalised?.outcome?.error ??
            "No response was returned."
        );


    }


    const durationSeconds =
        (performance.now() - runStartTime) / 1000;


    if (!succeeded) {

        const errorMessage =
            execution?.transport?.error ??
            execution?.response?.normalised?.outcome?.error ??
            (!httpSucceeded
                ? `LLM request failed: HTTP ${protocolResponse?.status ?? "error"} ${protocolResponse?.statusText ?? ""}`.trim()
                : "The model returned no final text content.");

        appendResponse(
            answer,
            displayQuestion,
            `**Execution failed:** ${errorMessage}`,
            durationSeconds,
            selectedMode
        );

        return {
            succeeded: false,
            error: new Error(errorMessage),
            durationSeconds,
            protocolEntry,
            execution,
            request: requestForFailure
        };

    }


    let validationAssessment = null;
    let interpretationData = null;

    if (selectedMode === "reasoning") {

        appendResponse(
            answer,
            displayQuestion,
            content,
            durationSeconds,
            selectedMode
        );

    }
    else {

        const structuredResult = appendStructuredResponse(
            answer,
            displayQuestion,
            content,
            selectedMode,
            durationSeconds,
            schemaAsset
        );
        validationAssessment = structuredResult.getAssessment();
        interpretationData = structuredResult.getData();

        if (!structuredResult.isValid()) {
            console.warn(
                `Structured response validation for run ${runNumber}:`,
                structuredResult.getErrors()
            );
        }

    }


    return {
        succeeded: true,
        error: null,
        durationSeconds,
        protocolEntry,
        execution,
        request: requestForFailure,
        validationAssessment,
        interpretationData
    };

}


function createRecordForRun({
    execution,
    request,
    userQuestion,
    selectedMode,
    corpusClass,
    messages,
    batch,
    resolvedExperiment = null,
    composedRequest = null,
    referenceContextValues = null
}) {

    return createExecutionRecord({
        configuration: createExecutionConfiguration(
            selectedMode,
            messages,
            {
                request,
                resolvedExperiment,
                composedRequest
            }
        ),
        execution,
        context: {
            question: userQuestion,
            mode: selectedMode,
            corpusClass,
            questionSource: "interactive",
            questionSet: resolvedExperiment?.references?.questionSet
                ? {
                    id: resolvedExperiment.references.questionSet.id,
                    version: resolvedExperiment.references.questionSet.version
                }
                : null,
            batch,
            executionSource: "external",
            experiment: resolvedExperiment
                ? {
                    id: resolvedExperiment.experiment.id,
                    version: resolvedExperiment.experiment.version
                }
                : null,
            assetReferences: resolvedExperiment?.references ?? null,
            referenceContextValues,
            referenceContextDefinition:
                resolvedExperiment?.references?.referenceContext ?? null,
            promptComponents: composedRequest?.promptComponents ?? null
        }
    });

}


async function persistExecutionRecord(executionRecord) {

    const cypher = await executionRecordToCypher(executionRecord);

    console.log(
        `Execution record Cypher (${executionRecord.identity.executionId}):`,
        cypher
    );

    const { executeQuery } = await import(
        "./graph/providers/neo4j/neo4jClient.js"
    );

    const saveResult = await executeQuery(cypher);
    const counters = saveResult.summary?.counters ?? {};

    return {
        saveResult,
        nodesCreated: counters.nodesCreated ?? 0,
        relationshipsCreated: counters.relationshipsCreated ?? 0,
        instanceName: saveResult.connection?.instanceName ?? "Neo4j"
    };

}


async function persistValidationAssessment(executionId, assessment) {

    const cypher = validationAssessmentToCypher(executionId, assessment);

    console.log(
        `Validation assessment Cypher (${assessment.assessmentId}):`,
        cypher
    );

    const { executeQuery } = await import(
        "./graph/providers/neo4j/neo4jClient.js"
    );

    const saveResult = await executeQuery(cypher);

    if (!Array.isArray(saveResult.records) || saveResult.records.length === 0) {
        throw new Error(
            `No existing Execution found for '${executionId}'. ` +
            "The validation assessment was not attached."
        );
    }

    const counters = saveResult.summary?.counters ?? {};

    return {
        saveResult,
        nodesCreated: counters.nodesCreated ?? 0,
        relationshipsCreated: counters.relationshipsCreated ?? 0,
        instanceName: saveResult.connection?.instanceName ?? "Neo4j"
    };

}


async function sendQuestion() {

    if (!applicationUnlocked) {
        return;
    }

    // Run and Enter both resume a paused batch instead of starting a new one.
    if (batchExecutionController.state === "paused") {
        batchExecutionController.resume();
        updateBatchControlUI();
        activeProgressUpdater?.();
        return;
    }

    const userQuestion = question.value.trim();

    if (
        !experimentContextReady ||
        experimentContextSelectionPending ||
        !currentExperimentContext.getCurrent()
    ) {
        status.textContent = "Select a valid Current Experiment before running.";
        currentExperimentSelect?.focus();
        updateBatchControlUI();
        return;
    }

    if (
        userQuestion.length === 0 ||
        isThinking ||
        schemaEvidenceMapRunning ||
        batchExecutionController.state !== "idle"
    ) {
        return;
    }


    let repeatCount;

    try {
        repeatCount = getRepeatCount();
    }
    catch (error) {
        status.textContent = error.message;
        repeatCountInput?.focus();
        return;
    }


    const questionSubmittedAt = new Date().toISOString();
    const batchStartedAt = new Date().toISOString();
    const batchId = crypto.randomUUID();
    const selectedMode = getSelectedMode();
    const executionSource = "external";
    const saveExecutionGraph =
        saveExecutionGraphCheckbox?.checked === true;

    if (!MODES[selectedMode]) {
        status.textContent = "Choose a Question Analysis Mode before running.";
        questionAnalysisModeSelect?.focus();
        updateBatchControlUI();
        return;
    }

    let corpusClass;

    try {
        corpusClass = validateCorpusClass(
            corpusClassSelect?.value,
            "Select a corpus class"
        );
    }
    catch (error) {
        status.textContent = error.message;
        corpusClassSelect?.focus();
        updateCorpusClassBanner();
        return;
    }

    if (classifiedQuestionSnapshot !== userQuestion) {
        corpusClassSelect.value = "";
        classifiedQuestionSnapshot = null;
        updateCorpusClassBanner();
        status.textContent = "The question changed after its corpus class was selected. Select the class again.";
        corpusClassSelect?.focus();
        return;
    }

    // Capture the selected, already-resolved workspace context once for this
    // complete execution batch. Repeats must not reload or drift to another
    // experiment if the workspace selection changes later.
    let resolvedExperimentSnapshot;

    try {
        resolvedExperimentSnapshot = toResolvedExperimentSnapshot(
            currentExperimentContext.getCurrent()
        );
    }
    catch (error) {
        status.textContent = `Current Experiment is not ready for execution: ${error.message}`;
        currentExperimentSelect?.focus();
        updateBatchControlUI();
        return;
    }

    if (!batchExecutionController.start()) {
        return;
    }

    lastQuestionBatchCompleted = false;

    console.info("Question execution context captured", {
        experimentId: resolvedExperimentSnapshot.experiment.id,
        experimentVersion: resolvedExperimentSnapshot.experiment.version,
        assetReferences: resolvedExperimentSnapshot.references
    });

    isThinking = true;
    setModeControlsDisabled(true);
    updateBatchControlUI();
    updateSchemaEvidenceMapControls();

    const batchStartTime = performance.now();

    let timer = null;
    let currentRun = 1;
    let currentPhase = "Preparing request";

    let successfulRuns = 0;
    let failedRuns = 0;
    let savedRuns = 0;
    let saveFailures = 0;
    let validationAssessments = 0;
    let validationAssessmentSaveFailures = 0;
    let recordFailures = 0;
    const batchExecutions = [];
    const batchPropertyRuns = [];
    let activeProtocolEntry = null;
    let latestProtocolEntry = null;
    let latestProtocolRunNumber = 0;
    let batchTerminalState = null;
    // Keep the frozen schema asset in the batch scope so the completion
    // handler can use it after the execution try/catch has finished.
    let schemaAsset = null;


    const getProtocolBatchProgress = (executionNumber = currentRun) => {
        const completedRuns = successfulRuns + failedRuns;
        const controllerState = batchExecutionController.state;
        const state = batchTerminalState ?? (
            controllerState === "paused"
                ? "paused"
                : currentPhase === "Executing LLM request"
                    ? "running"
                    : controllerState === "stopping"
                        ? "stopping"
                        : "processing"
        );

        return createBatchProgressSnapshot({
            currentExecutionNumber: executionNumber,
            totalExecutions: repeatCount,
            completedExecutions: completedRuns,
            // The current runner executes one question in one batch, repeated
            // N times. These coordinates become dynamic when Question Corpus
            // execution is introduced; no future batch/question counts are
            // fabricated here.
            batchNumber: 1,
            batchCount: 1,
            questionNumber: 1,
            questionCount: 1,
            repeatNumber: executionNumber,
            repeatCount,
            state
        });
    };

    const updateProgress = () => {

        const elapsedSeconds = Math.floor(
            (performance.now() - batchStartTime) / 1000
        );

        const completedRuns = successfulRuns + failedRuns;
        const controlStatus = {
            "pause-requested": "Pause requested; current execution will finish · ",
            paused: "Paused · ",
            stopping: "Stop requested; current execution will finish · "
        }[batchExecutionController.state] ?? "";

        status.textContent =
            controlStatus +
            `Run ${Math.min(currentRun, repeatCount)} of ${repeatCount} · ` +
            `${currentPhase} · ` +
            `${completedRuns} completed · ` +
            `${successfulRuns} successful · ` +
            `${failedRuns} failed · ` +
            `${elapsedSeconds}s`;

        const progressEntry = activeProtocolEntry ?? (
            batchExecutionController.state === "paused"
                ? latestProtocolEntry
                : null
        );
        if (progressEntry) {
            const progressRunNumber = activeProtocolEntry
                ? currentRun
                : (latestProtocolRunNumber || currentRun);
            progressEntry.updateBatchProgress?.(
                getProtocolBatchProgress(progressRunNumber)
            );
        }

    };

    activeProgressUpdater = updateProgress;

    updateProgress();

    timer = setInterval(updateProgress, 1000);


    try {

        // Build the interpretation messages exactly once. This is important
        // for repeatability: relative-date reference context, instructions,
        // semantics and schema guidance stay fixed for the complete batch.

        let messages;
        let resolvedExperiment = null;
        let composedRequest = null;
        let referenceContextValues = null;
        let taxonomyRetrieval = null;

        currentPhase = "Using selected experiment assets";
        updateProgress();

        resolvedExperiment = resolvedExperimentSnapshot;

        if (resolvedExperiment.assets.taxonomy) {
            currentPhase = "Retrieving taxonomy terms";
            updateProgress();

            taxonomyRetrieval = retrieveExperimentTaxonomy({
                resolvedExperiment,
                question: userQuestion
            });

            console.info("Taxonomy Retrieval", {
                strategy: taxonomyRetrieval.strategy,
                strategyVersion: taxonomyRetrieval.strategyVersion,
                taxonomy: taxonomyRetrieval.taxonomy,
                candidateCount: taxonomyRetrieval.candidateCount,
                selectedCount: taxonomyRetrieval.selectedCount,
                selectedTerms: taxonomyRetrieval.selectedTerms,
                matches: taxonomyRetrieval.matches,
                includedInLLMRequest: false
            });
        }

        currentPhase = "Preparing StructuredOutput request";
        updateProgress();

        const runtimeNow = new Date();
        const runtimeContext = {};

        if (selectedMode !== "reasoning") {
            referenceContextValues = resolveReferenceContextValues(
                resolvedExperiment.assets.referenceContext,
                { now: runtimeNow }
            );

            runtimeContext.now = runtimeNow;
            runtimeContext.values = referenceContextValues;
        }

        composedRequest = composeExternalRequest({
            resolvedExperiment,
            userQuestion,
            mode: selectedMode,
            runtimeContext
        });

        schemaAsset = resolvedExperiment.assets.schema;
        messages = composedRequest.messages;

        latestPortableContext = createPortableContextText({
            messages,
            mode: selectedMode,
            request: composedRequest,
            executionSource
        });

        copyContextButton.disabled = false;


        for (currentRun = 1; currentRun <= repeatCount; currentRun++) {

            activeProtocolEntry = null;

            const canContinue = await batchExecutionController.waitUntilRunnable(() => {
                updateBatchControlUI();
                updateProgress();
            });

            if (!canContinue) {
                break;
            }

            updateBatchControlUI();
            currentPhase = "Executing LLM request";
            updateProgress();

            const runResult = await executeOneRun({
                userQuestion,
                selectedMode,
                questionSubmittedAt,
                runNumber: currentRun,
                repeatCount,
                composedRequest,
                schemaAsset,
                taxonomyRetrieval,
                initialBatchProgress: getProtocolBatchProgress(currentRun),
                onProtocolEntry: entry => {
                    activeProtocolEntry = entry;
                    latestProtocolEntry = entry;
                    latestProtocolRunNumber = currentRun;
                    entry.updateBatchProgress?.(getProtocolBatchProgress(currentRun));
                }
            });

            if (runResult.succeeded) {
                successfulRuns++;
            }
            else {
                failedRuns++;
            }

            currentPhase = "Processing execution result";
            updateProgress();

            if (selectedMode === "semantics" || selectedMode === "schema") {
                batchPropertyRuns.push({
                    sequenceNumber: currentRun,
                    data: runResult.interpretationData ?? null,
                    validationAssessment: runResult.validationAssessment ?? null,
                    executionStatus: runResult.succeeded ? "completed" : "failed",
                    errorMessage: runResult.error?.message ?? null
                });
            }

            const batchExecution = {
                sequenceNumber: currentRun,
                executionId: null,
                succeeded: runResult.succeeded,
                durationSeconds: runResult.durationSeconds,
                performance:
                    runResult.execution?.response?.normalised?.performance ?? null,
                validationStatus:
                    runResult.validationAssessment?.validationStatus ?? "not_applicable",
                validationFindingCount:
                    runResult.validationAssessment?.findingCount ?? 0,
                protocolElement: runResult.protocolEntry?.element ?? null
            };

            batchExecutions.push(batchExecution);


            // Every returned execution, including an unsuccessful transport
            // or HTTP response, gets its own immutable execution record.

            currentPhase = "Creating execution record";
            updateProgress();

            let executionRecord = null;

            try {

                executionRecord = createRecordForRun({
                    execution: runResult.execution,
                    userQuestion,
                    selectedMode,
                    corpusClass,
                    messages,
                    request: runResult.request,
                    resolvedExperiment,
                    composedRequest,
                    referenceContextValues,
                    batch: {
                        batchId,
                        sequenceNumber: currentRun,
                        requestedCount: repeatCount,
                        startedAt: batchStartedAt
                    }
                });

                batchExecution.executionId =
                    executionRecord.identity?.executionId ?? null;

                console.groupCollapsed(
                    `Execution ${currentRun}/${repeatCount} · ` +
                    executionRecord.identity.executionId
                );

                console.log("Execution Record:", executionRecord);
                console.log(
                    "Serialised Execution Record:",
                    JSON.stringify(executionRecord, null, 2)
                );

                console.groupEnd();

            }
            catch (recordError) {

                recordFailures++;

                console.error(
                    `Could not create execution record for run ${currentRun}:`,
                    recordError
                );

            }


            if (executionRecord) {

                if (saveExecutionGraph) {

                    currentPhase = "Saving execution graph to Neo4j";
                    updateProgress();

                    try {

                        const persistence = await persistExecutionRecord(
                            executionRecord
                        );

                        savedRuns++;

                        console.log(
                            `Run ${currentRun}/${repeatCount} saved to ${persistence.instanceName}:`,
                            persistence.saveResult
                        );

                        // Validation is separate, append-only evidence. It is
                        // persisted only after its parent Execution exists.
                        if (runResult.validationAssessment) {
                            try {
                                const validationPersistence = await persistValidationAssessment(
                                    executionRecord.identity.executionId,
                                    runResult.validationAssessment
                                );
                                validationAssessments++;
                                console.log(
                                    `Validation assessment for run ${currentRun}/${repeatCount} saved:`,
                                    validationPersistence.saveResult
                                );
                            }
                            catch (validationSaveError) {
                                validationAssessmentSaveFailures++;
                                console.error(
                                    `Validation assessment save failed for run ${currentRun}/${repeatCount}:`,
                                    validationSaveError
                                );
                            }
                        }

                    }
                    catch (saveError) {

                        saveFailures++;

                        console.error(
                            `Neo4j save failed for run ${currentRun}/${repeatCount}:`,
                            saveError
                        );

                    }

                }
                else {

                    // Preserve the ability to inspect the generated Cypher
                    // without writing it to the database.
                    try {

                        const cypher = await executionRecordToCypher(
                            executionRecord
                        );

                        console.log(
                            `Execution record Cypher (run ${currentRun}/${repeatCount}):`,
                            cypher
                        );

                        if (runResult.validationAssessment) {
                            console.log(
                                `Validation assessment Cypher (run ${currentRun}/${repeatCount}):`,
                                validationAssessmentToCypher(
                                    executionRecord.identity.executionId,
                                    runResult.validationAssessment
                                )
                            );
                        }

                    }
                    catch (cypherError) {

                        recordFailures++;

                        console.error(
                            `Could not generate Cypher for run ${currentRun}/${repeatCount}:`,
                            cypherError
                        );

                    }

                }

            }


            // Yield at the end of each run so the browser can paint progress
            // and respond to UI events before starting the next model call.

            await new Promise(resolve => setTimeout(resolve, 0));

        }


        const completedRuns = successfulRuns + failedRuns;
        const stoppedEarly =
            batchExecutionController.stopRequested &&
            completedRuns < repeatCount;

        batchTerminalState = stoppedEarly ? "stopped" : "complete";
        latestProtocolEntry?.updateBatchProgress?.(
            getProtocolBatchProgress(latestProtocolRunNumber || currentRun)
        );

        const completionParts = stoppedEarly
            ? [`Batch stopped after ${completedRuns} of ${repeatCount} executions: ${successfulRuns} successful, ${failedRuns} failed.`]
            : [`Batch complete: ${successfulRuns} successful, ${failedRuns} failed.`];

        completionParts.unshift(`Corpus class: ${corpusClass.toUpperCase()}.`);

        if (saveExecutionGraph) {
            completionParts.push(
                `${savedRuns} executions saved to Neo4j, ${saveFailures} execution save failures.`
            );
            completionParts.push(
                `${validationAssessments} validation assessments saved, ` +
                `${validationAssessmentSaveFailures} assessment save failures.`
            );
        }
        else {
            completionParts.push("Neo4j saving was disabled.");
        }

        if (recordFailures > 0) {
            completionParts.push(
                `${recordFailures} execution-record/Cypher errors.`
            );
        }

        // Freeze the exact Question and Experiment context that the separate
        // Schema Evidence Map will inspect. The map is enabled only after at
        // least one successful Schema-mode execution has completed.
        if (
            selectedMode === "schema" &&
            successfulRuns > 0 &&
            schemaAsset &&
            resolvedExperimentSnapshot.assets.semantics
        ) {
            latestSchemaEvidenceContext = Object.freeze({
                question: userQuestion,
                batchId,
                experiment: {
                    id: resolvedExperimentSnapshot.experiment.id,
                    version: resolvedExperimentSnapshot.experiment.version,
                    name: resolvedExperimentSnapshot.experiment.name
                },
                resolvedExperiment: resolvedExperimentSnapshot,
                sourceComposedRequest: composedRequest,
                sourceReferenceContextValues: referenceContextValues,
                sourceExecutionCount: successfulRuns,
                sourceRepeatCount: repeatCount,
                capturedAt: new Date().toISOString()
            });
            updateSchemaEvidenceMapControls();
        }

        // Keep the question available when a batch is stopped early so it
        // can be adjusted or resumed as a new batch.
        if (!stoppedEarly && successfulRuns > 0) {
            question.value = "";
        }

        currentPhase = stoppedEarly ? "Batch stopped" : "Batch complete";
        status.textContent = completionParts.join(" ");

        console.log("Batch execution summary:", {
            batchId,
            batchStartedAt,
            corpusClass,
            repeatCount,
            completedRuns,
            stoppedEarly,
            successfulRuns,
            failedRuns,
            savedRuns,
            saveFailures,
            validationAssessments,
            validationAssessmentSaveFailures,
            recordFailures
        });

    }
    catch (error) {

        batchTerminalState = "failed";
        latestProtocolEntry?.updateBatchProgress?.(
            getProtocolBatchProgress(latestProtocolRunNumber || currentRun)
        );
        status.textContent = `Batch could not continue: ${error.message}`;

        appendResponse(
            answer,
            userQuestion,
            `**Batch error:** ${error.message}`,
            (performance.now() - batchStartTime) / 1000,
            selectedMode
        );

        console.error("Batch execution error:", error);

    }
    finally {

        if (batchExecutions.length > 0) {
            try {
                appendBatchVisualisation(protocol, {
                    batchId,
                    startedAt: batchStartedAt,
                    question: userQuestion,
                    requestedCount: repeatCount,
                    executions: batchExecutions
                });
            }
            catch (visualisationError) {
                console.error(
                    "Could not render batch visualisation:",
                    visualisationError
                );
            }
        }

        if ((selectedMode === "semantics" || selectedMode === "schema") && batchPropertyRuns.length > 0) {
            try {
                appendBatchPropertyReport(answer, {
                    schemaAsset,
                    runs: batchPropertyRuns,
                    requestedCount: repeatCount
                });
            }
            catch (reportError) {
                console.error("Could not render batch property report:", reportError);
            }
        }

        clearInterval(timer);
        activeProgressUpdater = null;
        batchExecutionController.finish();
        isThinking = false;

        // Never carry a previous question's classification onto changed text
        // or onto the next question after a completed batch.
        if (
            classifiedQuestionSnapshot !== null &&
            question.value.trim() !== classifiedQuestionSnapshot
        ) {
            corpusClassSelect.value = "";
            classifiedQuestionSnapshot = null;
            updateCorpusClassBanner();
        }

        setModeControlsDisabled(false);
        lastQuestionBatchCompleted = true;
        updateBatchControlUI();
        updateSchemaEvidenceMapControls();
        question.focus();

    }

}


function getSchemaEvidenceMapResponseDetails(execution) {

    const rawResponse = execution?.response?.raw?.response;
    if (!rawResponse) return null;

    return {
        status: rawResponse.status ?? null,
        statusText: rawResponse.statusText ?? "",
        headers: rawResponse.headers ?? {},
        bodyText: rawResponse.body?.text ?? "",
        performance: execution?.response?.normalised?.performance ?? null
    };

}


async function runSchemaEvidenceMap() {

    if (!latestSchemaEvidenceContext || schemaEvidenceMapRunning || isThinking) {
        return;
    }

    const requestedCount = Number(schemaEvidenceMapRepeatCount?.value ?? SCHEMA_EVIDENCE_MAP_DEFAULT_REPEAT_COUNT);
    if (
        !Number.isSafeInteger(requestedCount) ||
        requestedCount < 1 ||
        requestedCount > SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT
    ) {
        if (schemaEvidenceMapProgressRow) schemaEvidenceMapProgressRow.hidden = false;
        if (schemaEvidenceMapProgressText) {
            schemaEvidenceMapProgressText.textContent = `Repeat count must be an integer from 1 to ${SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT}.`;
        }
        schemaEvidenceMapRepeatCount?.focus();
        return;
    }

    const context = latestSchemaEvidenceContext;
    const resolvedExperiment = context.resolvedExperiment;
    const questionText = context.question;
    const schemaAsset = resolvedExperiment.assets.schema;
    const taxonomyAsset = resolvedExperiment.assets.taxonomy ?? null;

    let composedRequest;
    try {
        composedRequest = composeSchemaEvidenceMapRequest({
            resolvedExperiment,
            question: questionText,
            sourceComposedRequest: context.sourceComposedRequest
        });
    }
    catch (error) {
        if (schemaEvidenceMapProgressRow) schemaEvidenceMapProgressRow.hidden = false;
        if (schemaEvidenceMapProgressText) {
            schemaEvidenceMapProgressText.textContent = `Could not prepare Schema Evidence Map: ${error.message}`;
        }
        console.error("Schema Evidence Map preparation failed:", error);
        return;
    }

    schemaEvidenceMapRunning = true;
    schemaEvidenceMapStopRequested = false;
    setModeControlsDisabled(true);
    updateBatchControlUI();
    updateSchemaEvidenceMapControls();

    if (schemaEvidenceMapProgressRow) schemaEvidenceMapProgressRow.hidden = false;
    if (schemaEvidenceMapProgress) {
        schemaEvidenceMapProgress.max = requestedCount;
        schemaEvidenceMapProgress.value = 0;
    }
    if (schemaEvidenceMapProgressText) {
        schemaEvidenceMapProgressText.textContent = `Preparing ${requestedCount} independent evidence-map requests…`;
    }
    if (schemaEvidenceMapPanel) schemaEvidenceMapPanel.hidden = true;

    const mapRuns = [];
    const startedAt = new Date().toISOString();

    try {
        for (let runNumber = 1; runNumber <= requestedCount; runNumber++) {
            if (schemaEvidenceMapStopRequested) break;

            if (schemaEvidenceMapProgressText) {
                schemaEvidenceMapProgressText.textContent = `Evidence mapping request ${runNumber} of ${requestedCount}…`;
            }

            // Use the shared progress snapshot contract. The Protocol renderer
            // consumes `executionNumber` (not `currentExecutionNumber`), while
            // the batch runner and map must expose the same progress shape.
            const progress = createBatchProgressSnapshot({
                currentExecutionNumber: runNumber,
                totalExecutions: requestedCount,
                completedExecutions: mapRuns.length,
                batchNumber: 1,
                batchCount: 1,
                questionNumber: 1,
                questionCount: 1,
                repeatNumber: runNumber,
                repeatCount: requestedCount,
                state: "running"
            });

            let protocolEntry = null;
            let runRecord = {
                runNumber,
                status: "failed",
                usable: false,
                errors: [],
                rawContent: "",
                propertySpans: {},
                ambiguousSpans: {},
                invalidSpans: {}
            };

            const registerProtocolEntry = actualRequest => {
                protocolEntry = createProtocolEntry(
                    protocol,
                    actualRequest,
                    composedRequest.promptComponents,
                    progress,
                    null
                );
            };

            try {
                const execution = await executeLLMRequest({
                    composedRequest,
                    onRequestReady: registerProtocolEntry
                });

                if (!protocolEntry && execution?.request) {
                    registerProtocolEntry(execution.request);
                }

                const responseDetails = getSchemaEvidenceMapResponseDetails(execution);
                const httpSucceeded = execution?.response?.normalised?.outcome?.httpSuccess === true;
                const transportSucceeded = execution?.transport?.success === true;
                const rawContent = getFinalContent(execution);
                const thinkingContent = getThinkingContent(execution);

                if (responseDetails && protocolEntry) {
                    protocolEntry.setResponse(
                        responseDetails,
                        transportSucceeded && httpSucceeded && rawContent.length > 0,
                        thinkingContent
                    );
                }
                else if (protocolEntry) {
                    protocolEntry.setLocalError(
                        execution?.transport?.error ??
                        execution?.response?.normalised?.outcome?.error ??
                        "No HTTP response was returned."
                    );
                }

                runRecord.rawContent = rawContent;
                runRecord.performance = execution?.response?.normalised?.performance ?? null;
                runRecord.model = execution?.response?.normalised?.identity?.model ?? composedRequest.model;

                let parsedCombinedResponse = null;
                const eventDetails = {
                    request: `${runNumber}/${requestedCount}`,
                    sourceBatchId: context.batchId,
                    experiment: `${context.experiment.id}@${context.experiment.version}`,
                    model: runRecord.model,
                    modelParameters: composedRequest.modelConfig?.parameters ?? {},
                    referenceContextValues: context.sourceReferenceContextValues ?? null
                };

                if (transportSucceeded && httpSucceeded && rawContent.trim()) {
                    parsedCombinedResponse = parseCombinedSchemaEvidenceMapResponse({
                        question: questionText,
                        schemaAsset,
                        responseText: rawContent
                    });

                    if (parsedCombinedResponse.responseUsable) {
                        eventDetails.structuredOutput = parsedCombinedResponse.structuredOutput;
                        eventDetails.evidenceSpans = parsedCombinedResponse.evidenceSpans;
                        eventDetails.structuredOutputValidation =
                            parsedCombinedResponse.structuredOutputValidation;
                        eventDetails.spanStatus = parsedCombinedResponse.status;
                        eventDetails.returnedSpanCount = parsedCombinedResponse.returnedSpanCount;
                        eventDetails.ambiguousSpanCount = parsedCombinedResponse.ambiguousSpanCount;
                        eventDetails.invalidSpanCount = parsedCombinedResponse.invalidSpanCount;
                    }
                    else {
                        // Keep the raw response when the combined envelope
                        // cannot be separated into its two expected outputs.
                        eventDetails.rawResponse = rawContent;
                        eventDetails.reason = parsedCombinedResponse.errors.join(" ");
                    }
                }
                else {
                    eventDetails.reason =
                        execution?.transport?.error ??
                        execution?.response?.normalised?.outcome?.error ??
                        (!httpSucceeded
                            ? `HTTP ${responseDetails?.status ?? "error"} ${responseDetails?.statusText ?? ""}`.trim()
                            : "No final content was returned.");
                }

                const structuredOutputValid =
                    parsedCombinedResponse?.structuredOutputValidation?.isValid === true;
                analysisWorkspace.appendEventLog(
                    !transportSucceeded ||
                    !httpSucceeded ||
                    !rawContent.trim() ||
                    !parsedCombinedResponse?.responseUsable ||
                    !structuredOutputValid
                        ? "WARN"
                        : "INFO",
                    "Schema Evidence Map combined output",
                    eventDetails
                );

                if (!transportSucceeded || !httpSucceeded || !rawContent.trim()) {
                    runRecord.status = "failed";
                    runRecord.errors = [
                        execution?.transport?.error ??
                        execution?.response?.normalised?.outcome?.error ??
                        (!httpSucceeded
                            ? `LLM request failed: HTTP ${responseDetails?.status ?? "error"} ${responseDetails?.statusText ?? ""}`.trim()
                            : "The model returned no final evidence-map content.")
                    ];
                }
                else if (!parsedCombinedResponse?.responseUsable) {
                    runRecord.status = "failed";
                    runRecord.errors = parsedCombinedResponse?.errors ?? [
                        "The model did not return both structuredOutput and evidenceSpans."
                    ];
                    runRecord.structuredOutput = parsedCombinedResponse?.structuredOutput ?? null;
                    runRecord.structuredOutputValidation =
                        parsedCombinedResponse?.structuredOutputValidation ?? null;
                }
                else {
                    runRecord = {
                        ...runRecord,
                        ...parsedCombinedResponse,
                        runNumber,
                        rawContent,
                        performance: runRecord.performance,
                        model: runRecord.model
                    };
                }
            }
            catch (error) {
                protocolEntry?.setLocalError(error.message);
                runRecord.status = "failed";
                runRecord.errors = [error.message];
                runRecord.error = error.message;
                analysisWorkspace.appendEventLog("ERROR", "Schema Evidence Map request failed", {
                    request: `${runNumber}/${requestedCount}`,
                    model: composedRequest.model,
                    reason: error.message
                });
            }

            mapRuns.push(runRecord);

            if (schemaEvidenceMapProgress) {
                schemaEvidenceMapProgress.value = mapRuns.length;
            }
            if (schemaEvidenceMapProgressText) {
                schemaEvidenceMapProgressText.textContent =
                    `Completed ${mapRuns.length} of ${requestedCount} · ` +
                    `${mapRuns.filter(run => run.usable).length} usable · ` +
                    `${mapRuns.filter(run => run.status === "failed").length} failed`;
            }

            console.info(`Schema Evidence Map · request ${runNumber}/${requestedCount}`, runRecord);

            // Yield so progress and the Stop control remain responsive. Stop
            // takes effect after the current model request has completed.
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        const mapModel = buildSchemaEvidenceMap({
            question: questionText,
            schemaAsset,
            semanticsAsset: resolvedExperiment.assets.semantics,
            taxonomy: taxonomyAsset,
            mapRuns
        });

        mapModel.experiment = context.experiment;
        mapModel.batchId = context.batchId;
        mapModel.startedAt = startedAt;
        mapModel.completedAt = new Date().toISOString();
        mapModel.requestedRepeatCount = requestedCount;
        mapModel.sourceExecutionCount = context.sourceExecutionCount;
        mapModel.sourceRepeatCount = context.sourceRepeatCount;
        mapModel.stoppedEarly = schemaEvidenceMapStopRequested && mapRuns.length < requestedCount;

        if (schemaEvidenceMapContent) {
            renderSchemaEvidenceMap(schemaEvidenceMapContent, mapModel);
        }
        if (schemaEvidenceMapPanel) schemaEvidenceMapPanel.hidden = false;

        if (schemaEvidenceMapProgressText) {
            schemaEvidenceMapProgressText.textContent = mapModel.stoppedEarly
                ? `Stopped after ${mapRuns.length} of ${requestedCount} requests · ${mapModel.usableRunCount} usable.`
                : `Complete · ${mapModel.usableRunCount}/${mapRuns.length} usable mapping responses.`;
        }

        console.info("Schema Evidence Map completed", mapModel);
    }
    catch (error) {
        if (schemaEvidenceMapProgressText) {
            schemaEvidenceMapProgressText.textContent = `Schema Evidence Map failed: ${error.message}`;
        }
        console.error("Schema Evidence Map failed:", error);
    }
    finally {
        schemaEvidenceMapRunning = false;
        schemaEvidenceMapStopRequested = false;
        setModeControlsDisabled(false);
        updateBatchControlUI();
        updateSchemaEvidenceMapControls();
    }

}


runButton.addEventListener("click", () => {
    sendQuestion();
});

pauseButton.addEventListener("click", () => {
    if (batchExecutionController.requestPause()) {
        updateBatchControlUI();
        activeProgressUpdater?.();
    }
});

stopButton.addEventListener("click", () => {
    if (batchExecutionController.requestStop()) {
        updateBatchControlUI();
        activeProgressUpdater?.();
    }
});

schemaEvidenceMapRunButton?.addEventListener("click", () => {
    runSchemaEvidenceMap();
});

schemaEvidenceMapStopButton?.addEventListener("click", () => {
    if (schemaEvidenceMapRunning) {
        schemaEvidenceMapStopRequested = true;
        schemaEvidenceMapStopButton.disabled = true;
        if (schemaEvidenceMapProgressText) {
            schemaEvidenceMapProgressText.textContent = "Stop requested · current LLM request will finish…";
        }
    }
});

updateBatchControlUI();
updateSchemaEvidenceMapControls();
setApplicationUnlocked(false);

installConnectionSetup({
    onContinue: () => {
        setApplicationUnlocked(true);
        initializeExperimentContext();
        updateBatchControlUI();
        status.textContent = "Provider connections verified. Workbench unlocked.";
    },
    onLock: message => {
        setApplicationUnlocked(false);
        status.textContent = message ?? "Connection settings changed. Verify both connections and select Continue.";
    },
    canTestConnections: () => !hasActiveWorkbenchOperation()
});


copyContextButton.addEventListener("click", async () => {

    if (!latestPortableContext) {
        return;
    }

    try {
        await navigator.clipboard.writeText(latestPortableContext);
        status.textContent =
            "Portable interpretation context copied to clipboard.";
    }
    catch (error) {
        status.textContent =
            `Could not access the clipboard: ${error.message}`;
    }

});


question.addEventListener("keydown", event => {

    if (event.key === "Enter" && event.shiftKey) {
        return;
    }

    if (event.isComposing) {
        return;
    }

    if (event.key === "Enter") {
        event.preventDefault();
        sendQuestion();
    }

});


console.log("LLM Interpretation Workbench initialised");
console.log("Available modes:", MODES);
