/* =========================================
   Batch Visualisation

   Renders execution token usage as compact SVG
   stacked bars, followed by batch-level statistics.

   The scale is shared by all batch visualisations
   currently displayed in this page session. It is
   presentation state only; no execution evidence
   is modified or persisted by this module.
========================================= */


const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const BAR_VIEW_WIDTH = 1000;
const BAR_HEIGHT = 12;

const TOKEN_COLOURS = {
    input: "#91AEC9",
    thinking: "#C2A8D5",
    content: "#96C6B2",
    output: "#D1B98F",
    unattributed: "#E0A45B"
};

const displayedBatches = [];


function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}


function formatInteger(value) {
    if (!isFiniteNumber(value)) {
        return "—";
    }

    return new Intl.NumberFormat(undefined, {
        maximumFractionDigits: 0
    }).format(value);
}


function formatDecimal(value, digits = 2) {
    if (!isFiniteNumber(value)) {
        return "—";
    }

    return new Intl.NumberFormat(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    }).format(value);
}


function formatDuration(value) {
    return isFiniteNumber(value)
        ? `${formatDecimal(value)} s`
        : "—";
}


function median(values) {
    if (values.length === 0) {
        return null;
    }

    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    return sorted.length % 2 === 0
        ? (sorted[middle - 1] + sorted[middle]) / 2
        : sorted[middle];
}


function calculateStatistics(values) {
    const validValues = values.filter(isFiniteNumber);

    if (validValues.length === 0) {
        return null;
    }

    const count = validValues.length;
    const mean = validValues.reduce((sum, value) => sum + value, 0) / count;
    const variance = count > 1
        ? validValues.reduce(
            (sum, value) => sum + ((value - mean) ** 2),
            0
        ) / (count - 1)
        : null;
    const standardDeviation = variance === null
        ? null
        : Math.sqrt(variance);

    return {
        count,
        min: Math.min(...validValues),
        max: Math.max(...validValues),
        mean,
        median: median(validValues),
        standardDeviation,
        coefficientOfVariation: (
            standardDeviation !== null && mean !== 0
        )
            ? standardDeviation / Math.abs(mean) * 100
            : null
    };
}


function getPerformance(execution) {
    return execution?.performance ?? null;
}


function getTokenData(execution) {
    const performance = getPerformance(execution);
    const usage = performance?.tokenUsage ?? {};
    const tokenization = performance?.tokenization ?? {};

    const inputTokens = isFiniteNumber(usage.inputTokens)
        ? Math.max(0, usage.inputTokens)
        : null;

    const outputTokens = isFiniteNumber(usage.outputTokens)
        ? Math.max(0, usage.outputTokens)
        : null;

    const thinkingTokens = isFiniteNumber(usage.thinkingTokens)
        ? Math.max(0, usage.thinkingTokens)
        : null;

    const contentTokens = isFiniteNumber(usage.contentTokens)
        ? Math.max(0, usage.contentTokens)
        : null;

    const hasDerivedBreakdown =
        ["complete", "partial"].includes(tokenization.status) &&
        thinkingTokens !== null &&
        contentTokens !== null;

    const derivedOutputTokens = hasDerivedBreakdown
        ? thinkingTokens + contentTokens
        : null;

    const effectiveOutputTokens = outputTokens ?? derivedOutputTokens;

    const totalTokens = (
        inputTokens !== null || effectiveOutputTokens !== null
    )
        ? (inputTokens ?? 0) + (effectiveOutputTokens ?? 0)
        : null;

    const segments = [];

    if (inputTokens > 0) {
        segments.push({
            key: "input",
            label: "Input",
            value: inputTokens,
            colour: TOKEN_COLOURS.input,
            detail: `${formatInteger(inputTokens)} input tokens` +
                (isFiniteNumber(usage.cachedInputTokens)
                    ? `; ${formatInteger(usage.cachedInputTokens)} cached input tokens included`
                    : "")
        });
    }

    if (hasDerivedBreakdown && effectiveOutputTokens > 0) {
        if (derivedOutputTokens > 0) {
            // Keep independently derived channel counts at their measured
            // widths when they fit within the provider total. Any positive
            // remainder is shown separately as unattributed output.
            // If derived counts exceed the provider total, scale only the
            // visual widths so the bar remains anchored to provider metrics.
            const channelScale = effectiveOutputTokens < derivedOutputTokens
                ? effectiveOutputTokens / derivedOutputTokens
                : 1;

            const thinkingWidth = thinkingTokens * channelScale;
            const contentWidth = contentTokens * channelScale;
            const unattributedWidth = Math.max(
                0,
                effectiveOutputTokens - derivedOutputTokens
            );

            if (thinkingTokens > 0) {
                segments.push({
                    key: "thinking",
                    label: "Thinking",
                    value: thinkingWidth,
                    colour: TOKEN_COLOURS.thinking,
                    detail: `${formatInteger(thinkingTokens)} derived thinking tokens`
                });
            }

            if (contentTokens > 0) {
                segments.push({
                    key: "content",
                    label: "Content",
                    value: contentWidth,
                    colour: TOKEN_COLOURS.content,
                    detail: `${formatInteger(contentTokens)} derived content tokens`
                });
            }

            if (unattributedWidth > 0) {
                segments.push({
                    key: "unattributed",
                    label: "Unattributed output",
                    value: unattributedWidth,
                    colour: TOKEN_COLOURS.unattributed,
                    detail: `${formatInteger(unattributedWidth)} provider-reported output tokens not represented by decoded thinking/content text`
                });
            }
        }
        else {
            segments.push({
                key: "output",
                label: "Output",
                value: effectiveOutputTokens,
                colour: TOKEN_COLOURS.output,
                detail: `${formatInteger(effectiveOutputTokens)} provider-reported output tokens; no text-channel content to break down`
            });
        }
    }
    else if (effectiveOutputTokens > 0) {
        segments.push({
            key: "output",
            label: "Output",
            value: effectiveOutputTokens,
            colour: TOKEN_COLOURS.output,
            detail: `${formatInteger(effectiveOutputTokens)} provider-reported output tokens; text-channel breakdown unavailable`
        });
    }

    const generationSeconds = performance?.timing?.generation?.seconds;
    const totalServerSeconds = performance?.timing?.totalServer?.seconds;
    const tokensPerSecond = performance?.derived?.generationTokensPerSecond;

    return {
        inputTokens,
        outputTokens,
        thinkingTokens,
        contentTokens,
        derivedOutputTokens,
        totalTokens,
        generationSeconds: isFiniteNumber(generationSeconds)
            ? generationSeconds
            : null,
        totalServerSeconds: isFiniteNumber(totalServerSeconds)
            ? totalServerSeconds
            : null,
        tokensPerSecond: isFiniteNumber(tokensPerSecond)
            ? tokensPerSecond
            : null,
        tokenizationStatus: tokenization.status ?? "not-supplied",
        reconciliationDifference: (
            outputTokens !== null && derivedOutputTokens !== null
        )
            ? outputTokens - derivedOutputTokens
            : null,
        unattributedOutputTokens: isFiniteNumber(usage.unattributedOutputTokens)
            ? Math.max(0, usage.unattributedOutputTokens)
            : null,
        segments
    };
}


function getScaleMaximum() {
    const totals = displayedBatches
        .flatMap(batch => batch.executions.map(run => run.tokenData.totalTokens))
        .filter(isFiniteNumber);

    if (totals.length === 0) {
        return 1000;
    }

    const maximum = Math.max(...totals);
    const step = maximum >= 1000 ? 1000 : 100;

    return Math.max(step, Math.ceil(maximum / step) * step);
}


function createSvgElement(name, attributes = {}) {
    const element = document.createElementNS(SVG_NAMESPACE, name);

    for (const [key, value] of Object.entries(attributes)) {
        element.setAttribute(key, String(value));
    }

    return element;
}


function createLegend() {
    const legend = document.createElement("div");
    legend.className = "batch-viz-legend";

    const items = [
        ["input", "Input"],
        ["thinking", "Thinking"],
        ["content", "Content"],
        ["output", "Output · breakdown unavailable"],
        ["unattributed", "Unattributed output remainder"]
    ];

    for (const [key, label] of items) {
        const item = document.createElement("span");
        item.className = "batch-viz-legend-item";

        const swatch = document.createElement("span");
        swatch.className = "batch-viz-swatch";
        swatch.style.backgroundColor = TOKEN_COLOURS[key];

        const text = document.createElement("span");
        text.textContent = label;

        item.append(swatch, text);
        legend.appendChild(item);
    }

    return legend;
}


function createRunButton(run, scaleMaximum) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "batch-viz-run";

    const runNumber = document.createElement("span");
    runNumber.className = "batch-viz-run-number";
    runNumber.textContent = String(run.sequenceNumber).padStart(2, "0");

    const chart = createSvgElement("svg", {
        viewBox: `0 0 ${BAR_VIEW_WIDTH} ${BAR_HEIGHT}`,
        preserveAspectRatio: "none",
        role: "img",
        "aria-label": run.tokenData.totalTokens === null
            ? `Execution ${run.sequenceNumber}: token metrics unavailable`
            : `Execution ${run.sequenceNumber}: ${formatInteger(run.tokenData.totalTokens)} total tokens`
    });

    const svgTitle = createSvgElement("title");
    svgTitle.textContent = run.tokenData.totalTokens === null
        ? "Token metrics unavailable"
        : run.tokenData.segments.map(segment => segment.detail).join("; ");
    chart.appendChild(svgTitle);

    chart.appendChild(createSvgElement("rect", {
        x: 0,
        y: 0,
        width: BAR_VIEW_WIDTH,
        height: BAR_HEIGHT,
        rx: 2,
        fill: "#292A33"
    }));

    let x = 0;

    for (const segment of run.tokenData.segments) {
        const width = run.tokenData.totalTokens > 0
            ? (segment.value / scaleMaximum) * BAR_VIEW_WIDTH
            : 0;

        if (width <= 0) {
            continue;
        }

        chart.appendChild(createSvgElement("rect", {
            x,
            y: 0,
            width,
            height: BAR_HEIGHT,
            fill: segment.colour
        }));

        x += width;
    }

    const total = document.createElement("span");
    total.className = "batch-viz-total";
    total.textContent = formatInteger(run.tokenData.totalTokens);

    const status = document.createElement("span");
    status.className = `batch-viz-status ${run.succeeded ? "success" : "failure"}`;
    status.setAttribute("aria-label", run.succeeded ? "LLM response completed" : "LLM request failed");

    button.append(runNumber, chart, total, status);

    const details = [
        `Execution ${run.sequenceNumber}`,
        run.succeeded ? "LLM response completed" : "LLM request failed",
        `Total tokens: ${formatInteger(run.tokenData.totalTokens)}`,
        `Input: ${formatInteger(run.tokenData.inputTokens)}`,
        `Provider output: ${formatInteger(run.tokenData.outputTokens)}`,
        `Thinking: ${formatInteger(run.tokenData.thinkingTokens)}`,
        `Content: ${formatInteger(run.tokenData.contentTokens)}`,
        `Unattributed output: ${formatInteger(run.tokenData.unattributedOutputTokens)}`,
        `Tokenisation status: ${run.tokenData.tokenizationStatus}`,
        `Generation: ${formatDuration(run.tokenData.generationSeconds)}`
    ];

    if (run.tokenData.reconciliationDifference !== null) {
        details.push(
            `Provider output minus derived text tokens: ${formatInteger(run.tokenData.reconciliationDifference)}`
        );
    }

    if (run.executionId) {
        details.push(`Execution ID: ${run.executionId}`);
    }

    button.title = details.join("\n");
    button.setAttribute("aria-label", details.join("; "));

    button.addEventListener("click", () => {
        const target = run.protocolElement;

        if (target?.isConnected) {
            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            target.classList.add("batch-viz-highlight");
            window.setTimeout(
                () => target.classList.remove("batch-viz-highlight"),
                1400
            );
        }
    });

    return button;
}


function addSummaryMetric(parent, label, value, detail = "") {
    const item = document.createElement("div");
    item.className = "batch-viz-summary-metric";

    const heading = document.createElement("span");
    heading.className = "batch-viz-summary-label";
    heading.textContent = label;

    const main = document.createElement("strong");
    main.className = "batch-viz-summary-value";
    main.textContent = value;

    item.append(heading, main);

    if (detail) {
        const supporting = document.createElement("span");
        supporting.className = "batch-viz-summary-detail";
        supporting.textContent = detail;
        item.appendChild(supporting);
    }

    parent.appendChild(item);
}


function getRangeText(statistics, formatter) {
    if (!statistics) {
        return "No measurements";
    }

    return `${formatter(statistics.min)}–${formatter(statistics.max)}`;
}


function renderBatchSummary(batch, content) {
    const footer = document.createElement("div");
    footer.className = "batch-viz-footer";

    const batchIdRow = document.createElement("div");
    batchIdRow.className = "batch-viz-id-row";

    const batchIdLabel = document.createElement("span");
    batchIdLabel.className = "batch-viz-summary-label";
    batchIdLabel.textContent = "Batch ID";

    const batchIdValue = document.createElement("code");
    batchIdValue.className = "batch-viz-id";
    batchIdValue.textContent = batch.batchId ?? "Not assigned";

    batchIdRow.append(batchIdLabel, batchIdValue);
    footer.appendChild(batchIdRow);

    const countRow = document.createElement("div");
    countRow.className = "batch-viz-count-row";
    countRow.textContent =
        `${batch.executions.length} executions shown · ` +
        `${batch.successfulCount} successful · ${batch.failedCount} failed` +
        (batch.requestedCount !== batch.executions.length
            ? ` · ${batch.requestedCount} requested`
            : "");
    footer.appendChild(countRow);

    if (batch.executions.length > 1) {
        const summaryGrid = document.createElement("div");
        summaryGrid.className = "batch-viz-summary-grid";

        const thinking = calculateStatistics(
            batch.executions.map(run => run.tokenData.thinkingTokens)
        );
        const generation = calculateStatistics(
            batch.executions.map(run => run.tokenData.generationSeconds)
        );
        const totals = calculateStatistics(
            batch.executions.map(run => run.tokenData.totalTokens)
        );
        const throughput = calculateStatistics(
            batch.executions.map(run => run.tokenData.tokensPerSecond)
        );

        addSummaryMetric(
            summaryGrid,
            "Thinking tokens · median",
            thinking ? formatInteger(thinking.median) : "—",
            thinking
                ? `n=${thinking.count} · mean ${formatInteger(thinking.mean)} · range ${getRangeText(thinking, formatInteger)} · SD ${formatInteger(thinking.standardDeviation)} · CV ${thinking.coefficientOfVariation === null ? "—" : `${formatDecimal(thinking.coefficientOfVariation, 1)}%`}`
                : "Not available"
        );

        const contentTokens = calculateStatistics(
            batch.executions.map(run => run.tokenData.contentTokens)
        );

        addSummaryMetric(
            summaryGrid,
            "Content tokens · median",
            contentTokens ? formatInteger(contentTokens.median) : "—",
            contentTokens
                ? `n=${contentTokens.count} · mean ${formatInteger(contentTokens.mean)} · range ${getRangeText(contentTokens, formatInteger)} · SD ${formatDecimal(contentTokens.standardDeviation, 2)} · CV ${contentTokens.coefficientOfVariation === null ? "—" : `${formatDecimal(contentTokens.coefficientOfVariation, 2)}%`}`
                : "Not available"
        );

        addSummaryMetric(
            summaryGrid,
            "Generation · median",
            generation ? formatDuration(generation.median) : "—",
            generation
                ? `n=${generation.count} · mean ${formatDuration(generation.mean)} · range ${getRangeText(generation, formatDuration)} · SD ${formatDuration(generation.standardDeviation)} · CV ${generation.coefficientOfVariation === null ? "—" : `${formatDecimal(generation.coefficientOfVariation, 1)}%`}`
                : "Not available"
        );

        addSummaryMetric(
            summaryGrid,
            "Total tokens · median",
            totals ? formatInteger(totals.median) : "—",
            totals
                ? `n=${totals.count} · mean ${formatInteger(totals.mean)} · range ${getRangeText(totals, formatInteger)}`
                : "Not available"
        );

        addSummaryMetric(
            summaryGrid,
            "Generation speed · median",
            throughput ? `${formatDecimal(throughput.median, 1)} t/s` : "—",
            throughput
                ? `n=${throughput.count} · range ${getRangeText(throughput, value => `${formatDecimal(value, 1)} t/s`)}`
                : "Not available"
        );

        footer.appendChild(summaryGrid);
    }

    const explanation = document.createElement("div");
    explanation.className = "batch-viz-note";
    explanation.textContent =
        "Bar lengths use provider-reported input + output tokens. " +
        "Where available, thinking/content proportions use separately derived text-channel counts.";
    footer.appendChild(explanation);

    content.appendChild(footer);
}


function updateDisplayedScales() {
    const scaleMaximum = getScaleMaximum();
    const batchCount = displayedBatches.length;

    for (const batch of displayedBatches) {
        batch.scaleNote.textContent =
            `Shared scale across ${batchCount} displayed batch${batchCount === 1 ? "" : "es"}: 0–${formatInteger(scaleMaximum)} tokens per execution`;

        batch.rows.replaceChildren(
            ...batch.executions.map(run => createRunButton(run, scaleMaximum))
        );
    }
}


/**
 * Append a completed batch visualisation to the LLM Interaction panel.
 *
 * @param {HTMLElement} protocolElement
 * @param {Object} batchData
 */
export function appendBatchVisualisation(protocolElement, batchData) {
    if (!protocolElement || !batchData) {
        return;
    }

    const executions = (batchData.executions ?? []).map(run => ({
        ...run,
        tokenData: getTokenData(run)
    }));

    if (executions.length === 0) {
        return;
    }

    const successfulCount = executions.filter(run => run.succeeded).length;
    const failedCount = executions.length - successfulCount;

    const section = document.createElement("details");
    section.className = "batch-visualisation";
    section.open = true;

    const heading = document.createElement("summary");
    heading.className = "batch-viz-heading";

    const headingLabel = document.createElement("span");
    headingLabel.textContent = `Batch · ${executions.length} execution${executions.length === 1 ? "" : "s"}`;

    const headingStatus = document.createElement("span");
    headingStatus.className = "batch-viz-heading-status";
    headingStatus.textContent = `${successfulCount} responses · ${failedCount} failed`;

    heading.append(headingLabel, headingStatus);

    const content = document.createElement("div");
    content.className = "batch-viz-content";

    const scaleNote = document.createElement("div");
    scaleNote.className = "batch-viz-scale-note";

    const rows = document.createElement("div");
    rows.className = "batch-viz-rows";

    content.append(scaleNote, rows, createLegend());

    const batch = {
        batchId: batchData.batchId,
        requestedCount: batchData.requestedCount ?? executions.length,
        successfulCount,
        failedCount,
        executions,
        element: section,
        scaleNote,
        rows
    };

    renderBatchSummary(batch, content);

    section.append(heading, content);
    protocolElement.appendChild(section);

    displayedBatches.push(batch);
    updateDisplayedScales();

    protocolElement.scrollTop = protocolElement.scrollHeight;
}
