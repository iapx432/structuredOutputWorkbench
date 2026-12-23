import { installProtocolScrollBehavior } from "./protocolScrollBehavior.js";


/* =========================================
   Protocol Renderer

   Responsible for displaying the LLM request
   and response as a chronological history.

   Each entry is created when a request is sent.
   Its response section is updated when the
   request completes or fails.

   Displays:
   - Provider, model and interpretation mode
   - Request method and endpoint
   - Application headers (credentials redacted)
   - Model and request options
   - Individual messages
   - Complete formatted request JSON
   - Exact serialised request body
   - HTTP response status and headers
   - Normalised token usage and performance
   - Formatted and raw response bodies
   - Model thinking narrative
========================================= */


/**
 * Format HTTP headers for display.
 * Redact credentials rather than exposing API keys.
 *
 * @param {Object} headers
 * @returns {string}
 */
function formatHeaders(headers) {

    if (!headers || Object.keys(headers).length === 0) {
        return "(none available)";
    }

    return Object.entries(headers)
        .map(([name, value]) => {

            const sensitive = /authorization|api[-_]?key|token/i.test(name);

            return `${name}: ${sensitive ? "[REDACTED]" : value}`;

        })
        .join("\n");

}


/**
 * Format a numeric value for display.
 *
 * @param {*} value
 * @param {Object} options
 * @returns {string}
 */
function formatNumber(value, options = {}) {

    if (typeof value !== "number" || !Number.isFinite(value)) {
        return "Not supplied";
    }

    return new Intl.NumberFormat(undefined, options).format(value);

}


/**
 * Wrap a preformatted output in a native disclosure element.
 * The contents are collapsed unless explicitly opened.
 *
 * @param {string} label
 * @param {HTMLElement} output
 * @param {boolean} open
 * @returns {HTMLDetailsElement}
 */
function createOutputDetails(label, output, open = false) {

    const details = document.createElement("details");
    details.className = "protocol-output-details";
    details.open = open;

    const summary = document.createElement("summary");
    summary.textContent = label;

    details.append(summary, output);

    return details;

}


/**
 * Format a duration in seconds.
 *
 * @param {*} value
 * @returns {string}
 */
function formatSeconds(value) {

    if (typeof value !== "number" || !Number.isFinite(value)) {
        return "Not supplied";
    }

    return `${formatNumber(value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })} s`;

}


/**
 * Convert normalised performance information into a
 * human-readable summary.
 *
 * @param {Object|null} performanceData
 * @returns {string}
 */
function createBatchProgressDisplay(initialProgress) {

    const top = document.createElement("div");
    top.className = "protocol-progress-top";

    const executionGroup = document.createElement("div");
    executionGroup.className = "protocol-progress-execution";

    const executionLabel = document.createElement("div");
    executionLabel.className = "protocol-progress-label";
    executionLabel.textContent = "EXECUTION PROGRESS";

    const executionNumber = document.createElement("div");
    executionNumber.className = "protocol-progress-number";

    executionGroup.append(executionLabel, executionNumber);

    top.appendChild(executionGroup);

    const body = document.createElement("div");
    body.className = "protocol-progress-body";

    const track = document.createElement("div");
    track.className = "protocol-progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Completed executions");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");

    const fill = document.createElement("div");
    fill.className = "protocol-progress-fill";
    track.appendChild(fill);

    const caption = document.createElement("div");
    caption.className = "protocol-progress-caption";

    const breakdown = document.createElement("div");
    breakdown.className = "protocol-progress-breakdown";

    const metrics = {};
    for (const [key, label] of [
        ["batch", "BATCH"],
        ["question", "QUESTION"],
        ["repeat", "REPEAT"]
    ]) {
        const metric = document.createElement("div");
        metric.className = "protocol-progress-metric";

        const metricLabel = document.createElement("span");
        metricLabel.className = "protocol-progress-metric-label";
        metricLabel.textContent = label;

        const metricValue = document.createElement("strong");
        metricValue.className = "protocol-progress-metric-value";

        metric.append(metricLabel, metricValue);
        breakdown.appendChild(metric);
        metrics[key] = metricValue;
    }

    body.append(track, caption, breakdown);

    function update(progress = {}) {
        const execution = Number.isFinite(progress.executionNumber)
            ? progress.executionNumber
            : 0;
        const total = Number.isFinite(progress.totalExecutions)
            ? progress.totalExecutions
            : 0;
        const completed = Number.isFinite(progress.completedExecutions)
            ? progress.completedExecutions
            : 0;
        const remaining = Math.max(0, total - completed);
        const percent = Math.max(0, Math.min(100,
            Number.isFinite(progress.progressPercent)
                ? progress.progressPercent
                : 0
        ));
        const state = progress.state ?? "running";

        executionNumber.textContent = `${execution} / ${total}`;
        fill.style.width = `${percent}%`;
        track.setAttribute("aria-valuenow", String(Math.round(percent)));
        track.setAttribute("aria-valuetext", `${completed} of ${total} executions completed`);

        track.classList.toggle("is-paused", state === "paused");
        track.classList.toggle("is-stopped", state === "stopping" || state === "stopped" || state === "failed");

        if (state === "complete") {
            caption.textContent = `${completed} executions completed`;
        }
        else if (state === "stopping") {
            caption.textContent = `Stopping · ${completed} completed · ${remaining} remaining`;
        }
        else if (state === "stopped") {
            caption.textContent = `${completed} completed · ${remaining} not run`;
        }
        else if (state === "failed") {
            caption.textContent = `${completed} completed · batch interrupted`;
        }
        else if (state === "running" && execution > completed) {
            const queued = Math.max(0, remaining - 1);
            caption.textContent =
                `${completed} completed · ${execution} in progress · ${queued} queued`;
        }
        else {
            caption.textContent = `${completed} completed · ${remaining} remaining`;
        }

        metrics.batch.textContent = `${progress.batchNumber ?? 1} / ${progress.batchCount ?? 1}`;
        metrics.question.textContent = `${progress.questionNumber ?? 1} / ${progress.questionCount ?? 1}`;
        metrics.repeat.textContent = `${progress.repeatNumber ?? execution} / ${progress.repeatCount ?? total}`;
    }

    update(initialProgress);

    return { top, body, update };
}


function formatPerformanceSummary(performanceData) {

    if (!performanceData) {
        return "Performance information not supplied by provider.";
    }

    const tokenUsage = performanceData.tokenUsage ?? {};
    const timing = performanceData.timing ?? {};
    const derived = performanceData.derived ?? {};

    const inputTokens = tokenUsage.inputTokens;
    const outputTokens = tokenUsage.outputTokens;

    // Use the supplied total, or calculate it if necessary.
    // Cached input tokens are already included in inputTokens.

    const totalTokens =
        typeof derived.totalTokens === "number"
            ? derived.totalTokens
            : (
                typeof inputTokens === "number" &&
                typeof outputTokens === "number"
                    ? inputTokens + outputTokens
                    : null
            );

    return [

        "TOKEN USAGE",

        `Input tokens:              ${formatNumber(inputTokens)}`,
        `Cached input tokens:       ${formatNumber(tokenUsage.cachedInputTokens)}`,
        `Output tokens:             ${formatNumber(outputTokens)}`,
        `Total tokens:              ${formatNumber(totalTokens)}`,

        "",

        "PERFORMANCE",

        `Model loading:             ${formatSeconds(timing.load?.seconds)}`,
        `Prompt evaluation:         ${formatSeconds(timing.promptEvaluation?.seconds)}`,
        `Generation:                ${formatSeconds(timing.generation?.seconds)}`,
        `Server total:              ${formatSeconds(timing.totalServer?.seconds)}`,

        "",

        `Generation speed:          ${
            typeof derived.generationTokensPerSecond === "number"
                ? `${formatNumber(derived.generationTokensPerSecond, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1
                })} tokens/s`
                : "Not supplied"
        }`

    ].join("\n");

}


/**
 * Create a protocol history entry for an outgoing request.
 *
 * @param {HTMLElement} protocolElement
 * @param {Object} request
 * @param {Object|null} promptComponents Provider-neutral prompt component snapshots.
 * @returns {Object} Response update methods.
 */
export function createProtocolEntry(
    protocolElement,
    request,
    promptComponents = null,
    initialBatchProgress = null,
    taxonomyRetrieval = null
) {

    if (!protocolElement) {
        throw new Error("Protocol renderer: protocol element not supplied.");
    }

    if (!request) {
        throw new Error("Protocol renderer: request not supplied.");
    }

    installProtocolScrollBehavior(protocolElement);

    const {
        provider,
        model,
        mode,
        method,
        url,
        headers,
        requestBody,
        requestBodyText
    } = request;


    // Entry heading.

    const entry = document.createElement("article");
    entry.className = "protocol-entry";

    const heading = document.createElement("div");
    heading.className = "protocol-entry-heading";

    const title = document.createElement("span");
    title.textContent =
        `${provider.toUpperCase()} · ${model} · ${mode}`;

    const entryStatus = document.createElement("span");
    entryStatus.className = "protocol-entry-status";
    entryStatus.textContent = "Request sent · awaiting response";

    heading.append(title, entryStatus);


    // Request section.

    const requestSection = document.createElement("section");
    requestSection.className = "protocol-section";

    const requestTitle = document.createElement("div");
    requestTitle.className = "protocol-section-title";
    requestTitle.textContent = "Request";

    const requestHeading = document.createElement("div");
    requestHeading.className = "protocol-request-heading";
    requestHeading.appendChild(requestTitle);

    const batchProgressDisplay = initialBatchProgress
        ? createBatchProgressDisplay(initialBatchProgress)
        : null;

    if (batchProgressDisplay) {
        requestHeading.appendChild(batchProgressDisplay.top);
    }

    const requestSummary = document.createElement("div");
    requestSummary.className = "protocol-summary";
    requestSummary.textContent = `${method} ${url}`;

    const requestHeaders = document.createElement("pre");
    requestHeaders.className = "protocol-pre";
    requestHeaders.textContent = formatHeaders(headers);

    const requestHeadersDetails = createOutputDetails(
        "Application headers (authorization redacted):",
        requestHeaders
    );


    // Model and request options, excluding messages.

    const requestOptions = { ...requestBody };
    delete requestOptions.messages;

    const requestOptionsOutput = document.createElement("pre");
    requestOptionsOutput.className = "protocol-pre";
    requestOptionsOutput.textContent =
        JSON.stringify(requestOptions, null, 2);

    const requestOptionsDetails = createOutputDetails(
        "Model and request options:",
        requestOptionsOutput
    );


    // Individual messages.

    const messages = requestBody?.messages ?? [];

    const promptComponentDetails = [];

    if (typeof promptComponents?.staticGuidanceContent === "string") {
        const staticGuidanceOutput = document.createElement("pre");
        staticGuidanceOutput.className = "protocol-pre protocol-message-content";
        staticGuidanceOutput.textContent = promptComponents.staticGuidanceContent;

        promptComponentDetails.push(createOutputDetails(
            "Static Guidance · composed static prompt content:",
            staticGuidanceOutput
        ));
    }

    if (typeof promptComponents?.referenceContextContent === "string") {
        const referenceContextOutput = document.createElement("pre");
        referenceContextOutput.className = "protocol-pre protocol-message-content";
        referenceContextOutput.textContent = promptComponents.referenceContextContent;

        promptComponentDetails.push(createOutputDetails(
            "Reference Context · per-batch prompt content:",
            referenceContextOutput
        ));

        if (promptComponents.referenceContextValues) {
            const referenceValuesOutput = document.createElement("pre");
            referenceValuesOutput.className = "protocol-pre";
            referenceValuesOutput.textContent = JSON.stringify(
                promptComponents.referenceContextValues,
                null,
                2
            );

            promptComponentDetails.push(createOutputDetails(
                "Reference Context values · resolved snapshot:",
                referenceValuesOutput
            ));
        }
    }

    let taxonomyRetrievalDetails = null;

    if (taxonomyRetrieval) {
        const taxonomyRetrievalOutput = document.createElement("pre");
        taxonomyRetrievalOutput.className = "protocol-pre";
        taxonomyRetrievalOutput.textContent = JSON.stringify({
            status: "completed",
            strategy: taxonomyRetrieval.strategy,
            strategyVersion: taxonomyRetrieval.strategyVersion,
            taxonomy: taxonomyRetrieval.taxonomy,
            candidateCount: taxonomyRetrieval.candidateCount,
            selectedCount: taxonomyRetrieval.selectedCount,
            includedInLLMRequest: false,
            selectedTerms: taxonomyRetrieval.selectedTerms,
            matchEvidence: taxonomyRetrieval.matches
        }, null, 2);

        taxonomyRetrievalDetails = createOutputDetails(
            `Taxonomy Retrieval · ${taxonomyRetrieval.strategy} v${taxonomyRetrieval.strategyVersion} · ${taxonomyRetrieval.selectedCount} of ${taxonomyRetrieval.candidateCount} terms selected`,
            taxonomyRetrievalOutput
        );
    }

    const messagesTitle = document.createElement("div");
    messagesTitle.className = "protocol-summary";
    messagesTitle.style.marginTop = "10px";
    messagesTitle.textContent = `Messages sent (${messages.length}):`;

    const messagesContainer = document.createElement("div");
    messagesContainer.className = "protocol-messages";

    for (const [index, message] of messages.entries()) {

        const messageContent = document.createElement("pre");
        messageContent.className = "protocol-pre protocol-message-content";
        messageContent.textContent =
            typeof message.content === "string"
                ? message.content
                : JSON.stringify(message.content, null, 2);

        const messageDetails = createOutputDetails(
            `Message ${index + 1} · ${(message.role ?? "unknown").toUpperCase()}`,
            messageContent
        );

        messagesContainer.appendChild(messageDetails);

    }


    // Complete formatted request payload.

    const formattedRequestDetails = document.createElement("details");
    formattedRequestDetails.className = "protocol-raw-details";

    const formattedRequestSummary = document.createElement("summary");
    formattedRequestSummary.textContent =
        "Show complete formatted JSON request payload";

    const formattedRequestBody = document.createElement("pre");
    formattedRequestBody.className = "protocol-pre";
    formattedRequestBody.textContent =
        JSON.stringify(requestBody, null, 2);

    formattedRequestDetails.append(
        formattedRequestSummary,
        formattedRequestBody
    );


    // Exact serialised request body.

    const rawRequestDetails = document.createElement("details");
    rawRequestDetails.className = "protocol-raw-details";

    const rawRequestSummary = document.createElement("summary");
    rawRequestSummary.textContent =
        "Show raw serialized request body (exact string passed to fetch)";

    const rawRequestBody = document.createElement("pre");
    rawRequestBody.className = "protocol-pre";
    rawRequestBody.textContent =
        requestBodyText ?? "(not available)";

    rawRequestDetails.append(rawRequestSummary, rawRequestBody);

    requestSection.append(
        requestHeading,
        ...(batchProgressDisplay ? [batchProgressDisplay.body] : []),
        requestSummary,
        requestHeadersDetails,
        requestOptionsDetails,
        ...promptComponentDetails,
        ...(taxonomyRetrievalDetails ? [taxonomyRetrievalDetails] : []),
        messagesTitle,
        messagesContainer,
        formattedRequestDetails,
        rawRequestDetails
    );


    // Response section.
    // These elements are initially populated with waiting indicators.

    const responseSection = document.createElement("section");
    responseSection.className = "protocol-section";

    const responseTitle = document.createElement("div");
    responseTitle.className = "protocol-section-title";
    responseTitle.textContent = "Response";

    const responseSummary = document.createElement("div");
    responseSummary.className = "protocol-summary";
    responseSummary.textContent = "Waiting for response...";

    const responseHeaders = document.createElement("pre");
    responseHeaders.className = "protocol-pre";
    responseHeaders.textContent = "(waiting)";

    const responseHeadersDetails = createOutputDetails(
        "Response headers available to the browser:",
        responseHeaders
    );


    // Human-readable token usage and performance summary.

    const performanceOutput = document.createElement("pre");
    performanceOutput.className = "protocol-pre";
    performanceOutput.textContent = "(waiting)";

    const performanceDetails = createOutputDetails(
        "Token usage and performance:",
        performanceOutput,
        true
    );


    // Formatted response body.

    const responseBody = document.createElement("pre");
    responseBody.className = "protocol-pre";
    responseBody.textContent = "(waiting)";

    const responseBodyDetails = createOutputDetails(
        "Response body · formatted JSON view:",
        responseBody
    );


    // Exact raw response body.

    const rawResponseDetails = document.createElement("details");
    rawResponseDetails.className = "protocol-raw-details";

    const rawResponseSummary = document.createElement("summary");
    rawResponseSummary.textContent =
        "Show raw response body (exact text read from fetch response)";

    const rawResponseBody = document.createElement("pre");
    rawResponseBody.className = "protocol-pre";
    rawResponseBody.textContent = "(waiting)";

    rawResponseDetails.append(
        rawResponseSummary,
        rawResponseBody
    );


    // Model thinking narrative.
    // Hidden until a non-empty thinking response is received.

    const thinkingDetails = document.createElement("details");
    thinkingDetails.className = "protocol-raw-details";
    thinkingDetails.hidden = true;

    const thinkingSummary = document.createElement("summary");
    thinkingSummary.textContent = "Show model thinking";

    const thinkingBody = document.createElement("pre");
    thinkingBody.className = "protocol-pre";

    thinkingDetails.append(
        thinkingSummary,
        thinkingBody
    );


    responseSection.append(
        responseTitle,
        responseSummary,
        responseHeadersDetails,
        performanceDetails,
        responseBodyDetails,
        rawResponseDetails,
        thinkingDetails
    );


    // Add entry to history.

    entry.append(
        heading,
        requestSection,
        responseSection
    );

    protocolElement.appendChild(entry);
    protocolElement.scrollTop = protocolElement.scrollHeight;


    /**
     * Update the response section when an HTTP response arrives.
     *
     * @param {Object} responseDetails
     * @param {boolean} success
     * @param {string} thinkingContent
     */
    function setResponse(
        responseDetails,
        success = true,
        thinkingContent = ""
    ) {

        const status = responseDetails.status ?? null;
        const statusText = responseDetails.statusText ?? "";

        const responseText =
            responseDetails.bodyText ??
            responseDetails.body?.text ??
            "";

        const responseHeaderData =
            responseDetails.headers ?? {};

        responseSummary.textContent = status === null
            ? statusText || "No HTTP response"
            : `HTTP ${status} ${statusText}`;

        responseHeaders.textContent =
            formatHeaders(responseHeaderData);


        // Populate the human-readable performance summary.

        performanceOutput.textContent =
            formatPerformanceSummary(responseDetails.performance);


        // Populate formatted and raw response bodies.

        rawResponseBody.textContent =
            responseText || "(empty response body)";

        try {

            responseBody.textContent = JSON.stringify(
                JSON.parse(responseText),
                null,
                2
            );

        }
        catch {

            responseBody.textContent =
                responseText || "(empty response body)";

        }


        // Populate the collapsible thinking narrative.

        const hasThinking =
            typeof thinkingContent === "string" &&
            thinkingContent.trim().length > 0;

        if (hasThinking) {

            thinkingBody.textContent = thinkingContent;
            thinkingDetails.hidden = false;

        } else {

            thinkingBody.textContent = "";
            thinkingDetails.hidden = true;

        }


        entryStatus.textContent = success
            ? "Response received"
            : "Request failed";

        entryStatus.classList.toggle("success", success);
        entryStatus.classList.toggle("error", !success);

        protocolElement.scrollTop = protocolElement.scrollHeight;

    }


    /**
     * Display an error when no HTTP response was received.
     *
     * @param {string} errorMessage
     */
    function setLocalError(errorMessage) {

        responseSummary.textContent = "Request not executed";
        responseHeaders.textContent = "(no HTTP response)";
        performanceOutput.textContent =
            "Performance information not available.";

        responseBody.textContent = errorMessage;
        rawResponseBody.textContent = errorMessage;

        thinkingDetails.hidden = true;

        entryStatus.textContent = "Request failed";
        entryStatus.classList.add("error");

        protocolElement.scrollTop = protocolElement.scrollHeight;

    }


    return {
        element: entry,
        setResponse,
        setLocalError,
        updateBatchProgress: progress => batchProgressDisplay?.update(progress)
    };

}
