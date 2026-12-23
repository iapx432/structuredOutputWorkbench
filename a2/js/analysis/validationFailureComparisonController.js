/* =========================================
   Validation-failure comparison UI

   Provides an explicit comparison context separate from Current Experiment.
   The database read model performs event counting and recovery classification;
   this controller only renders rows, collects filters and requests pages.
========================================= */

import { buildValidationFailureComparisonModel } from "./validationFailureComparisonModel.js";
import { createComparisonSideMarker } from "./inspection/comparisonSideMarker.js";

const FILTERS = Object.freeze([
    { key: "stage", label: "Stage", placeholder: "Exact stage" },
    { key: "validationCode", label: "Validation code", placeholder: "Exact failure code" },
    { key: "provider", label: "Provider", placeholder: "Exact provider" },
    { key: "modelTag", label: "Model tag", placeholder: "Exact model tag" }
]);

function createElement(tagName, className, text = null) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== null) element.textContent = String(text);
    return element;
}

function formatNumber(value) {
    return Number(value ?? 0).toLocaleString("en-GB");
}

function shorten(value, length = 22) {
    const text = String(value ?? "");
    return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

function makeCell(row, value, title = "") {
    const cell = createElement("td", "", value ?? "—");
    if (title) cell.title = title;
    row.append(cell);
    return cell;
}

export function createValidationFailureComparisonController({
    container,
    experimentCatalogue = [],
    loadComparison,
    onInspectRun = null,
    onReturnToCurrent = null,
    pageSize = 100
} = {}) {
    if (!container || typeof container.append !== "function") {
        throw new TypeError("A validation-failure comparison container is required.");
    }
    if (typeof loadComparison !== "function") {
        throw new TypeError("A validation-failure comparison loader is required.");
    }

    const availableExperiments = (experimentCatalogue ?? []).filter(item =>
        typeof item?.id === "string" && item.id.trim() && Number.isSafeInteger(Number(item.version)) && Number(item.version) > 0
    );
    const filterInputs = {};
    let loadedRows = [];
    let currentFilters = {};
    let currentScopes = [];
    let currentComparisonSides = new Map();
    let currentComparisonSideEntries = [];
    let isLoading = false;
    let activeRequest = 0;

    const introduction = createElement("p", "validation-failure-comparison-intro",
        "Select the sealed Experiment versions to compare. When exactly two are selected, their order in this list defines L (first) and R (second). All matching Intervention Analysis runs are included, but each run and its frozen execution population remains a separate result. This does not change Current Experiment or the active Analysis scope.");
    const experimentFieldset = createElement("fieldset", "validation-failure-comparison-experiments");
    experimentFieldset.append(createElement("legend", "", "Experiment versions"));
    const experimentActions = createElement("div", "validation-failure-comparison-experiment-actions");
    const selectAllButton = createElement("button", "validation-failure-comparison-quiet-button", "Select all");
    selectAllButton.type = "button";
    const clearButton = createElement("button", "validation-failure-comparison-quiet-button", "Clear");
    clearButton.type = "button";
    experimentActions.append(selectAllButton, clearButton);
    experimentFieldset.append(experimentActions);
    const experimentList = createElement("div", "validation-failure-comparison-experiment-list");
    const experimentControls = [];
    const experimentLabels = new Map(availableExperiments.map(item => [`${item.id}@${Number(item.version)}`, item.label ?? `${item.id} v${item.version}`]));

    for (const experiment of availableExperiments) {
        const label = createElement("label", "validation-failure-comparison-experiment-option");
        const checkbox = createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = `${experiment.id}@${Number(experiment.version)}`;
        checkbox.checked = false;
        checkbox.dataset.experimentId = experiment.id;
        checkbox.dataset.experimentVersion = String(Number(experiment.version));
        const text = createElement("span", "", experiment.label ?? `${experiment.id} v${experiment.version}`);
        label.append(checkbox, text);
        experimentList.append(label);
        experimentControls.push(checkbox);
    }
    experimentFieldset.append(experimentList);

    const filterFieldset = createElement("fieldset", "validation-failure-comparison-filters");
    filterFieldset.append(createElement("legend", "", "Optional exact filters"));
    const filterGrid = createElement("div", "validation-failure-comparison-filter-grid");
    for (const definition of FILTERS) {
        const label = createElement("label", "validation-failure-comparison-filter");
        label.append(createElement("span", "", definition.label));
        const input = createElement("input");
        input.type = "text";
        input.placeholder = definition.placeholder;
        input.autocomplete = "off";
        input.maxLength = 128;
        input.setAttribute("aria-label", definition.label);
        filterInputs[definition.key] = input;
        label.append(input);
        filterGrid.append(label);
    }
    filterFieldset.append(filterGrid);

    const runButton = createElement("button", "validation-failure-comparison-run", "Run comparison");
    runButton.type = "button";
    const returnButton = createElement("button", "validation-failure-comparison-return", "Return to Current Analysis events");
    returnButton.type = "button";
    returnButton.hidden = true;
    const status = createElement("div", "validation-failure-comparison-status", "Choose one or more Experiment versions, then run the comparison.");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const summary = createElement("div", "validation-failure-comparison-summary");
    const results = createElement("div", "validation-failure-comparison-results");
    const nextPageButton = createElement("button", "validation-failure-comparison-next", "Load next page");
    nextPageButton.type = "button";
    nextPageButton.hidden = true;
    const metricNotes = createElement("details", "validation-failure-comparison-metric-notes");
    metricNotes.append(createElement("summary", "", "Read model grain and measure definitions"));
    metricNotes.append(createElement("p", "", "One row represents an Experiment version × AnalysisRun × stage × validation code × provider × model tag × model configuration. Failed attempts count distinct LLMExecutionAttempt IDs. Requests count distinct FindingBatchRequest IDs within a row and are not additive across rows. Recovered means a later successful attempt exists in the same request and stage; unrecovered means no such later success is recorded."));

    container.replaceChildren(
        introduction,
        experimentFieldset,
        filterFieldset,
        runButton,
        returnButton,
        status,
        summary,
        results,
        nextPageButton,
        metricNotes
    );

    function getSelectedExperiments() {
        return experimentControls.filter(checkbox => checkbox.checked).map(checkbox => ({
            id: checkbox.dataset.experimentId,
            version: Number(checkbox.dataset.experimentVersion)
        }));
    }

    function getFilters() {
        return Object.fromEntries(FILTERS.map(definition => [
            definition.key,
            filterInputs[definition.key].value.trim() || null
        ]));
    }

    function setBusy(value) {
        isLoading = value;
        runButton.disabled = value;
        nextPageButton.disabled = value;
        selectAllButton.disabled = value;
        clearButton.disabled = value;
        for (const checkbox of experimentControls) checkbox.disabled = value;
        for (const input of Object.values(filterInputs)) input.disabled = value;
        runButton.textContent = value ? "Loading comparison…" : "Run comparison";
    }

    function renderSummary(model) {
        const totals = model.totals;
        summary.textContent = `${formatNumber(model.rows.length)} comparison group(s) shown · ${formatNumber(totals.failedAttemptCount)} failed attempt(s) · ${formatNumber(totals.recoveredFailureCount)} recovered · ${formatNumber(totals.unrecoveredFailureCount)} unrecovered`;
        if (model.completeness === "partial") {
            status.textContent = `Showing ${formatNumber(model.rows.length)} comparison groups. More groups are available; load the next page or narrow the filters.`;
            nextPageButton.hidden = false;
        }
        else {
            status.textContent = model.rows.length
                ? `Complete comparison result · read model ${model.readModel.id} v${model.readModel.version}.`
                : "No validation failure events were found for the selected Experiment versions and filters.";
            nextPageButton.hidden = true;
        }
    }

    function renderComparisonSideStrip() {
        if (currentComparisonSideEntries.length === 2) {
            const strip = createElement("div", "validation-failure-comparison-side-strip");
            strip.setAttribute("aria-label", "Comparison sides");
            for (const assignment of currentComparisonSideEntries) {
                const item = createElement("div", `validation-failure-comparison-side validation-failure-comparison-side-${assignment.side.toLowerCase()}`);
                item.append(createComparisonSideMarker(assignment.side, { size: 19 }));
                item.append(createElement("span", "validation-failure-comparison-side-label", assignment.experimentLabel));
                strip.append(item);
            }
            results.append(strip);
            return;
        }

        const note = createElement("p", "validation-failure-comparison-side-note",
            "L/R side markers are assigned when exactly two Experiment versions are selected.");
        results.append(note);
    }

    function renderTable() {
        results.replaceChildren();
        renderComparisonSideStrip();
        if (loadedRows.length === 0) return;

        const scroll = createElement("div", "validation-failure-comparison-table-scroll");
        const table = createElement("table", "validation-failure-comparison-table");
        const head = createElement("thead");
        const headerRow = createElement("tr");
        for (const title of [
            "Experiment", "AnalysisRun", "Purpose", "Executions", "Stage", "Validation code",
            "Model / configuration", "Failed attempts", "Initial", "Recovery", "Recovered", "Unrecovered", "Requests", ""
        ]) headerRow.append(createElement("th", "", title));
        head.append(headerRow);
        table.append(head);

        const body = createElement("tbody");
        for (const record of loadedRows) {
            const row = createElement("tr");
            const experimentKey = `${record.experimentId}@${record.experimentVersion}`;
            const experimentLabel = experimentLabels.get(experimentKey) ?? `${record.experimentId} v${record.experimentVersion}`;
            const sideAssignment = currentComparisonSides.get(experimentKey);
            const experimentCell = createElement("td", "validation-failure-comparison-experiment-cell");
            if (sideAssignment) experimentCell.append(createComparisonSideMarker(sideAssignment.side, { size: 16 }));
            experimentCell.append(createElement("span", "", experimentLabel));
            experimentCell.title = record.experimentHash || experimentLabel;
            row.append(experimentCell);
            makeCell(row, shorten(record.analysisRunId, 25), `${record.analysisRunId}\n${record.analysisRunCreatedAt}`);
            makeCell(row, record.analysisPurpose);
            makeCell(row, formatNumber(record.executionCount));
            makeCell(row, record.stage);
            makeCell(row, record.validationCode);
            const modelDetails = [
                `ModelConfig ${record.modelConfigId}`,
                `Parameters: ${record.modelConfigParametersJson || "not recorded"}`,
                `Options: ${record.modelConfigOptionsJson || "not recorded"}`,
                `Context size: ${record.modelConfigContextSize || "not recorded"}`,
                `Scope hash ${record.scopeHash}`
            ].join("\n");
            const modelCell = makeCell(row, `${record.provider} / ${record.modelTag}`, modelDetails);
            modelCell.className = "validation-failure-comparison-model-cell";
            const config = createElement("small", "", `Config ${shorten(record.modelConfigId, 15)} · ctx ${record.modelConfigContextSize || "?"}`);
            modelCell.append(config);
            makeCell(row, formatNumber(record.failedAttemptCount));
            makeCell(row, formatNumber(record.initialAttemptFailureCount));
            makeCell(row, formatNumber(record.recoveryAttemptFailureCount));
            makeCell(row, formatNumber(record.recoveredFailureCount));
            makeCell(row, formatNumber(record.unrecoveredFailureCount));
            makeCell(row, formatNumber(record.requestCount), "Distinct requests within this result row; not additive across rows.");
            const actionCell = createElement("td", "validation-failure-comparison-action-cell");
            const inspectButton = createElement("button", "validation-failure-comparison-inspect", "Inspect events");
            inspectButton.type = "button";
            inspectButton.disabled = typeof onInspectRun !== "function";
            inspectButton.addEventListener("click", async () => {
                if (typeof onInspectRun !== "function") return;
                inspectButton.disabled = true;
                status.textContent = `Loading validation failure events for ${record.analysisRunId}…`;
                try {
                    const inspected = await onInspectRun(record, sideAssignment ? { ...sideAssignment } : null);
                    if (!inspected) throw new Error("No validation failure events were returned for the selected AnalysisRun.");
                    returnButton.hidden = false;
                    status.textContent = `Inspector is showing events from ${record.experimentId} v${record.experimentVersion} · ${record.analysisRunId}.`;
                }
                catch (error) {
                    status.textContent = `Unable to inspect the selected AnalysisRun: ${error.message}`;
                }
                finally {
                    inspectButton.disabled = false;
                }
            });
            actionCell.append(inspectButton);
            row.append(actionCell);
            body.append(row);
        }
        table.append(body);
        scroll.append(table);
        results.append(scroll);
    }

    function materialiseAndRender(pageResult, append) {
        const pageModel = buildValidationFailureComparisonModel(pageResult);
        if (append) loadedRows.push(...pageModel.rows);
        else loadedRows = [...pageModel.rows];
        const combinedModel = buildValidationFailureComparisonModel({
            ...pageResult,
            records: loadedRows,
            paging: { ...pageModel.paging, hasMore: Boolean(pageModel.paging.hasMore) }
        });
        renderSummary(combinedModel);
        renderTable();
    }

    async function loadPage({ append = false } = {}) {
        if (isLoading) return;
        const selected = append ? currentScopes : getSelectedExperiments();
        if (selected.length === 0) {
            status.textContent = "Select at least one Experiment version before running a comparison.";
            return;
        }
        if (!append) {
            loadedRows = [];
            currentFilters = getFilters();
            currentScopes = selected.map(item => ({ ...item }));
            currentComparisonSides = new Map();
            currentComparisonSideEntries = [];
            if (currentScopes.length === 2) {
                currentComparisonSideEntries = currentScopes.map((scope, index) => {
                    const side = index === 0 ? "L" : "R";
                    const key = `${scope.id}@${scope.version}`;
                    const assignment = {
                        side,
                        experimentId: scope.id,
                        experimentVersion: scope.version,
                        experimentLabel: experimentLabels.get(key) ?? `${scope.id} v${scope.version}`
                    };
                    currentComparisonSides.set(key, assignment);
                    return assignment;
                });
            }
            summary.textContent = "";
            results.replaceChildren();
        }
        const requestId = ++activeRequest;
        setBusy(true);
        status.textContent = append ? "Loading the next comparison page…" : "Querying selected Experiment versions…";
        try {
            const pageResult = await loadComparison(append ? currentScopes : selected, currentFilters, {
                skip: append ? loadedRows.length : 0,
                limit: pageSize
            });
            if (requestId !== activeRequest) return;
            materialiseAndRender(pageResult, append);
        }
        catch (error) {
            if (requestId === activeRequest) {
                status.textContent = `Validation-failure comparison failed: ${error.message}`;
                nextPageButton.hidden = true;
            }
        }
        finally {
            if (requestId === activeRequest) setBusy(false);
        }
    }

    selectAllButton.addEventListener("click", () => {
        for (const checkbox of experimentControls) checkbox.checked = true;
    });
    clearButton.addEventListener("click", () => {
        for (const checkbox of experimentControls) checkbox.checked = false;
    });
    runButton.addEventListener("click", () => { void loadPage(); });
    nextPageButton.addEventListener("click", () => { void loadPage({ append: true }); });
    returnButton.addEventListener("click", async () => {
        if (typeof onReturnToCurrent !== "function") return;
        returnButton.disabled = true;
        try {
            await onReturnToCurrent();
            returnButton.hidden = true;
            status.textContent = "Inspector returned to the current Analysis run context.";
        }
        catch (error) {
            status.textContent = `Unable to restore the current Analysis context: ${error.message}`;
        }
        finally {
            returnButton.disabled = false;
        }
    });

    return {
        load: () => loadPage(),
        destroy() {
            activeRequest++;
            setBusy(false);
            container.replaceChildren();
        }
    };
}
