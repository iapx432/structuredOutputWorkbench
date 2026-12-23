/* =========================================
   UI Elements

   Provides central access to the application's
   existing DOM elements and UI selections.

   Keeps DOM lookup separate from application
   logic and rendering.
========================================= */


/**
 * Retrieve references to the application's
 * existing UI elements.
 *
 * @returns {Object} UI element references.
 */
export function getUIElements() {

    return {
        answer: document.getElementById("answer"),
        protocol: document.getElementById("protocol"),
        connectionSetup: document.getElementById("connection-setup"),
        connectionSetupStatus: document.getElementById("connection-setup-status"),
        neo4jUrl: document.getElementById("neo4j-url"),
        neo4jInstanceName: document.getElementById("neo4j-instance-name"),
        neo4jDatabaseName: document.getElementById("neo4j-database-name"),
        neo4jUserName: document.getElementById("neo4j-user-name"),
        neo4jPassword: document.getElementById("neo4j-password"),
        neo4jTestButton: document.getElementById("neo4j-test-button"),
        llmUrl: document.getElementById("llm-url"),
        llmTestButton: document.getElementById("llm-test-button"),
        connectionContinueButton: document.getElementById("connection-continue"),
        executionViewTab: document.getElementById("execution-view-tab"),
        analysisViewTab: document.getElementById("analysis-view-tab"),
        docsViewTab: document.getElementById("docs-view-tab"),
        executionView: document.getElementById("execution-view"),
        analysisView: document.getElementById("analysis-view"),
        docsView: document.getElementById("docs-view"),
        docsSearch: document.getElementById("docs-search"),
        docsSearchStatus: document.getElementById("docs-search-status"),
        docsNavigation: document.getElementById("docs-navigation"),
        docsTitle: document.getElementById("docs-document-title"),
        docsPath: document.getElementById("docs-document-path"),
        docsArticle: document.getElementById("docs-article"),
        docsToc: document.getElementById("docs-toc"),
        analysisWorkspaceLayout: document.getElementById("analysis-workspace-layout"),
        analysisConsoleSplitter: document.getElementById("analysis-console-splitter"),
        analysisSplitLayout: document.getElementById("analysis-split-layout"),
        analysisSplitter: document.getElementById("analysis-splitter"),
        analysisCanvas: document.getElementById("analysis-chart"),
        analysisInspection: document.getElementById("analysis-inspection"),
        analysisValidationFailureEventsButton: document.getElementById("analysis-validation-failure-events"),
        analysisValidationFailureEventsNav: document.getElementById("analysis-validation-failure-event-nav"),
        analysisValidationFailureComparison: document.getElementById("analysis-validation-failure-comparison-content"),
        analysisStatus: document.getElementById("analysis-status"),
        analysisSchemaSelect: document.getElementById("analysis-schema-select"),
        analysisCorpusPopulationSelect: document.getElementById("analysis-corpus-purpose"),
        analysisCorpusBanner: document.getElementById("analysis-corpus-banner"),
        analysisExtendedQuestionSelection: document.getElementById("analysis-extended-selection"),
        analysisExtendedQuestionSummary: document.getElementById("analysis-extended-summary"),
        analysisExtendedQuestionOptions: document.getElementById("analysis-extended-options"),
        analysisFindingsRunScope: document.getElementById("analysis-findings-run-scope"),
        analysisRefreshButton: document.getElementById("analysis-refresh"),
        analysisGenerateFindingsButton: document.getElementById("analysis-findings-run"),
        analysisFindingsPauseButton: document.getElementById("analysis-findings-pause"),
        analysisFindingsStopButton: document.getElementById("analysis-findings-stop"),
        analysisSynthesizeIssuesButton: document.getElementById("analysis-synthesize-issues"),
        analysisIssuePauseButton: document.getElementById("analysis-issue-pause"),
        analysisIssueStopButton: document.getElementById("analysis-issue-stop"),
        analysisIssueProgressRow: document.getElementById("analysis-issue-progress-row"),
        analysisIssueProgress: document.getElementById("analysis-issue-progress"),
        analysisIssueProgressText: document.getElementById("analysis-issue-progress-text"),
        analysisIssueConsole: document.getElementById("analysis-issue-console"),
        analysisIssueConsoleOutput: document.getElementById("analysis-issue-console-output"),
        analysisIssueConsoleCount: document.getElementById("analysis-issue-console-count"),
        analysisIssueConsoleCopyButton: document.getElementById("analysis-issue-console-copy"),
        analysisIssueConsoleClearButton: document.getElementById("analysis-issue-console-clear"),
        analysisScopeSummary: document.getElementById("analysis-scope-summary"),
        schemaEvidenceMapRepeatCount: document.getElementById("schema-evidence-repeat-count"),
        schemaEvidenceMapRunButton: document.getElementById("schema-evidence-map-run"),
        schemaEvidenceMapStopButton: document.getElementById("schema-evidence-map-stop"),
        schemaEvidenceMapProgressRow: document.getElementById("schema-evidence-map-progress-row"),
        schemaEvidenceMapProgress: document.getElementById("schema-evidence-map-progress"),
        schemaEvidenceMapProgressText: document.getElementById("schema-evidence-map-progress-text"),
        schemaEvidenceMapPanel: document.getElementById("schema-evidence-map-panel"),
        schemaEvidenceMapContent: document.getElementById("schema-evidence-map-content"),
        question: document.getElementById("question"),
        questionAnalysisModeSelect: document.getElementById("question-analysis-mode"),
        corpusClassSelect: document.getElementById("corpus-class"),
        corpusClassBanner: document.getElementById("corpus-class-banner"),
        status: document.getElementById("status"),
        currentExperimentContextControl: document.getElementById("current-experiment-context"),
        currentExperimentSelect: document.getElementById("current-experiment-select"),
        repeatCountInput: document.getElementById("repeat-count"),
        runButton: document.getElementById("run-button"),
        pauseButton: document.getElementById("pause-button"),
        stopButton: document.getElementById("stop-button"),
        copyContextButton: document.getElementById("copy-context"),
        saveExecutionGraphCheckbox: document.getElementById(
            "save-execution-graph"
        )
    };

}


/**
 * Read the currently selected interpretation mode.
 *
 * @returns {string} Selected mode.
 */
export function getSelectedMode() {

    const modeSelect = document.getElementById("question-analysis-mode");

    return modeSelect?.value ?? "";

}
