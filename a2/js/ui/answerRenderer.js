/* =========================================
   Answer Renderer

   Responsible for adding generated responses
   to the answer history.

   Supports:
   - Markdown responses
   - Structured JSON responses
   - Schema validation feedback
   - Response metadata and duration

   Does not manage application state or
   communicate with the LLM.
========================================= */

import { MODES } from "../interpretation/modes.js";
import { StructuredResult } from "../interpretation/structuredResult.js";
import { renderMarkdown } from "../utils/markdown.js";
import { createJsonSchemaViewer } from "../analysis/inspection/components/jsonSchemaViewer.js";


/**
 * Append a standard Markdown response to the
 * answer history.
 *
 * @param {HTMLElement} answerElement
 * @param {string} userQuestion
 * @param {string} content
 * @param {number} durationSeconds
 * @param {string|null} mode
 */
export function appendResponse(
    answerElement,
    userQuestion,
    content,
    durationSeconds,
    mode = null
) {

    const response = document.createElement("div");
    response.className = "response";

    const heading = document.createElement("div");
    heading.className = "response-question";
    heading.textContent = `Question: ${userQuestion}`;

    const answerContent = document.createElement("div");
    answerContent.className = "response-content";
    answerContent.innerHTML = renderMarkdown(content);

    response.appendChild(heading);

    if (mode) {

        const modeLabel = document.createElement("div");
        modeLabel.className = "response-mode";
        modeLabel.textContent = `Mode: ${MODES[mode].label}`;

        response.appendChild(modeLabel);

    }

    response.appendChild(answerContent);

    const duration = document.createElement("div");
    duration.className = "response-duration";
    duration.textContent =
        `Completed in ${durationSeconds.toFixed(2)} seconds`;

    response.appendChild(duration);

    answerElement.appendChild(response);
    answerElement.scrollTop = answerElement.scrollHeight;

}


/**
 * Append a structured JSON response to the
 * answer history, including schema validation.
 *
 * @param {HTMLElement} answerElement
 * @param {string} userQuestion
 * @param {string} rawContent
 * @param {string} mode
 * @param {number} durationSeconds
 * @returns {StructuredResult}
 */
export function appendStructuredResponse(
    answerElement,
    userQuestion,
    rawContent,
    mode,
    durationSeconds,
    schemaAsset
) {

    const response = document.createElement("div");
    response.className = "response";

    const heading = document.createElement("div");
    heading.className = "response-question";
    heading.textContent = `Question: ${userQuestion}`;

    const modeLabel = document.createElement("div");
    modeLabel.className = "response-mode";
    modeLabel.textContent = `Mode: ${MODES[mode].label}`;

    const result = new StructuredResult(
        rawContent,
        schemaAsset,
        mode
    );

    const data = result.getData();

    // Use the same safe, syntax-coloured JSON viewer as the Analysis
    // Inspection panel so structured answers have a consistent presentation.
    // Keep the plain-text fallback for responses that could not be parsed.
    const output = result.parseStatus === "passed"
        ? createJsonSchemaViewer(data, null, {
            ariaLabel: "Structured JSON answer"
        })
        : document.createElement("pre");

    if (result.parseStatus !== "passed") {
        output.className = "structured-output";
        output.textContent = rawContent;
    }

    response.append(heading, modeLabel, output);


    // Validation feedback.

    const validation = document.createElement("div");
    validation.className = "response-validation";

    if (result.isValid()) {

        validation.classList.add("valid");
        validation.textContent =
            "JSON parsed successfully. Schema validation passed.";

    }
    else {

        validation.classList.add("invalid");

        const title = document.createElement("div");
        title.textContent = "Validation failed:";

        validation.appendChild(title);

        const errors = result.getErrors();

        if (errors.length > 0) {

            const list = document.createElement("ul");

            for (const error of errors) {

                const item = document.createElement("li");
                item.textContent = error;

                list.appendChild(item);

            }

            validation.appendChild(list);

        }

    }

    response.appendChild(validation);


    // Completion duration.

    const duration = document.createElement("div");
    duration.className = "response-duration";
    duration.textContent =
        `Completed in ${durationSeconds.toFixed(2)} seconds`;

    response.appendChild(duration);

    answerElement.appendChild(response);
    answerElement.scrollTop = answerElement.scrollHeight;

    return result;

}