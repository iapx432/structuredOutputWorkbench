/* =========================================
   Batch Property Report Renderer

   Compares interpretation-property fields across
   the parsed structured responses in one batch and
   attributes schema validation failures where the
   validator provides enough path information.
========================================= */

const MISSING_PROPERTY = Symbol("missing-property");
const INVALID_PROPERTY = Symbol("invalid-property");
const MISSING_FIELD = Symbol("missing-field");


function resolveSchemaReference(schemaAsset, reference) {

    if (typeof reference !== "string" || !reference.startsWith("#/")) {
        return null;
    }

    return reference.slice(2).split("/").map(segment =>
        segment.replace(/~1/g, "/").replace(/~0/g, "~")
    ).reduce((current, segment) =>
        current !== null && typeof current === "object"
            ? current[segment]
            : undefined,
    schemaAsset);

}


function getPropertyFields(schemaAsset, propertyDefinitions) {

    for (const definition of Object.values(propertyDefinitions)) {
        if (definition?.$ref) {
            const referenced = resolveSchemaReference(schemaAsset, definition.$ref);
            const fields = Object.keys(referenced?.members ?? {});
            if (fields.length > 0) return fields;
        }

        const fields = Object.keys(definition?.members ?? {});
        if (fields.length > 0) return fields;
    }

    return [];

}


function stableValueKey(value) {

    if (value === MISSING_PROPERTY) return "<missing-property>";
    if (value === INVALID_PROPERTY) return "<invalid-property>";
    if (value === MISSING_FIELD) return "<missing-field>";
    if (value === null) return "null";
    if (value === undefined) return "<undefined>";
    if (typeof value !== "object") return `${typeof value}:${String(value)}`;

    if (Array.isArray(value)) {
        return `[${value.map(stableValueKey).join(",")}]`;
    }

    return `{${Object.keys(value).sort().map(key =>
        `${JSON.stringify(key)}:${stableValueKey(value[key])}`
    ).join(",")}}`;

}


function getObservedFieldValue(data, propertyName, fieldName) {

    if (!Object.prototype.hasOwnProperty.call(data, propertyName)) {
        return MISSING_PROPERTY;
    }

    const propertyValue = data[propertyName];
    if (
        propertyValue === null ||
        typeof propertyValue !== "object" ||
        Array.isArray(propertyValue)
    ) {
        return INVALID_PROPERTY;
    }

    if (!Object.prototype.hasOwnProperty.call(propertyValue, fieldName)) {
        return MISSING_FIELD;
    }

    return propertyValue[fieldName];

}


function stripRootObject(path, rootObjectName) {

    if (typeof path !== "string" || !path.trim()) return null;

    const normalised = path.trim();
    const prefix = `${rootObjectName}.`;

    if (normalised.startsWith(prefix)) {
        return normalised.slice(prefix.length);
    }

    return normalised === rootObjectName ? "" : normalised;

}


function deriveFindingPath(finding) {

    if (typeof finding?.propertyPath === "string" && finding.propertyPath.trim()) {
        return finding.propertyPath.trim();
    }

    const message = String(finding?.message ?? "");
    const requiredMatch = message.match(/^(?:Missing required property|Unexpected property):\s*(.+)$/);
    if (requiredMatch) return requiredMatch[1].trim();

    const pathMatch = message.match(
        /^([A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*)\s+(?:must|failed|is|cannot|should)\b/
    );

    return pathMatch?.[1] ?? null;

}


function analyseValidation(runs, rootObjectName, propertyNames, fields) {

    const failuresByCell = new Map();
    const failuresByProperty = new Map();
    const failedRunNumbers = new Set();
    let schemaFailureCount = 0;
    let unattributedFailureCount = 0;
    let parseFailureCount = 0;

    for (const run of runs) {
        const assessment = run.validationAssessment;
        if (!assessment) continue;

        if (assessment.parseStatus !== "passed") {
            parseFailureCount++;
            continue;
        }

        if (assessment.validationStatus !== "failed") continue;

        failedRunNumbers.add(run.sequenceNumber);
        const findings = Array.isArray(assessment.findings) ? assessment.findings : [];

        for (const finding of findings) {
            schemaFailureCount++;
            const relativePath = stripRootObject(
                deriveFindingPath(finding),
                rootObjectName
            );

            if (!relativePath) {
                unattributedFailureCount++;
                continue;
            }

            const segments = relativePath.split(".");
            const propertyName = segments[0];

            if (!propertyNames.has(propertyName)) {
                unattributedFailureCount++;
                continue;
            }

            if (segments.length === 1) {
                if (!failuresByProperty.has(propertyName)) {
                    failuresByProperty.set(propertyName, []);
                }
                failuresByProperty.get(propertyName).push(finding.message ?? "Schema validation failed.");
                continue;
            }

            const fieldName = segments[1];
            if (segments.length === 2 && fields.includes(fieldName)) {
                const key = `${propertyName}.${fieldName}`;
                if (!failuresByCell.has(key)) failuresByCell.set(key, []);
                failuresByCell.get(key).push(finding.message ?? "Schema validation failed.");
                continue;
            }

            unattributedFailureCount++;
        }

    }

    return {
        failuresByCell,
        failuresByProperty,
        failedRunCount: failedRunNumbers.size,
        schemaFailureCount,
        unattributedFailureCount,
        parseFailureCount
    };

}


function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}


function getRunOutcome(run, sequenceNumber) {

    if (!run) {
        return {
            status: "Not run",
            className: "is-not-run",
            detail: "Execution was not started."
        };
    }

    if (run.executionStatus === "failed" || run.succeeded === false) {
        return {
            status: "Execution failed",
            className: "is-failure",
            detail: run.errorMessage || "The execution did not complete successfully."
        };
    }

    const assessment = run.validationAssessment;

    if (assessment?.parseStatus === "failed") {
        const detail = assessment.findings?.[0]?.message ??
            "The response could not be parsed as structured JSON.";
        return {
            status: "JSON parse failed",
            className: "is-warning",
            detail
        };
    }

    if (
        assessment?.parseStatus === "passed" &&
        assessment.validationStatus === "failed"
    ) {
        const findingCount = assessment.findings?.length ?? 0;
        const firstFinding = assessment.findings?.[0]?.message;
        return {
            status: "Schema validation failed",
            className: "is-warning",
            detail: firstFinding
                ? `${findingCount} validation finding(s). ${firstFinding}`
                : `${findingCount} schema validation finding(s).`
        };
    }

    if (assessment?.parseStatus === "passed") {
        return {
            status: assessment.validationStatus === "passed"
                ? "Parsed · schema valid"
                : "Parsed · validation incomplete",
            className: assessment.validationStatus === "passed"
                ? "is-success"
                : "is-neutral",
            detail: assessment.validationStatus === "passed"
                ? "Structured output was parsed and passed schema validation."
                : "Structured output was parsed, but schema validation did not complete."
        };
    }

    if (run.data !== null && typeof run.data === "object" && !Array.isArray(run.data)) {
        return {
            status: "Structured output received",
            className: "is-neutral",
            detail: "A structured object was recorded without a validation assessment."
        };
    }

    return {
        status: "No structured result",
        className: "is-neutral",
        detail: run.errorMessage || "No structured output or validation assessment was recorded."
    };

}


function buildRunOutcomeRows(runs, requestedCount) {

    const runsByNumber = new Map(
        runs.map((run, index) => [
            Number.isInteger(run?.sequenceNumber) && run.sequenceNumber > 0
                ? run.sequenceNumber
                : index + 1,
            run
        ])
    );

    const outcomes = [];

    for (let sequenceNumber = 1; sequenceNumber <= requestedCount; sequenceNumber++) {
        const run = runsByNumber.get(sequenceNumber) ?? null;
        outcomes.push({
            sequenceNumber,
            ...getRunOutcome(run, sequenceNumber)
        });
    }

    return outcomes;

}


function appendRunOutcomeReport(report, runs, requestedCount) {

    const outcomes = buildRunOutcomeRows(runs, requestedCount);
    const parsedCount = runs.filter(run =>
        run?.validationAssessment?.parseStatus === "passed" ||
        (run?.data !== null && typeof run?.data === "object" && !Array.isArray(run.data))
    ).length;
    const executionFailureCount = outcomes.filter(outcome => outcome.status === "Execution failed").length;
    const parseFailureCount = outcomes.filter(outcome => outcome.status === "JSON parse failed").length;
    const schemaFailureCount = outcomes.filter(outcome => outcome.status === "Schema validation failed").length;
    const notRunCount = outcomes.filter(outcome => outcome.status === "Not run").length;

    const section = createTextElement("section", "batch-property-run-outcomes");
    const heading = createTextElement("h4", "batch-property-run-outcomes-heading", "Run outcomes");
    section.appendChild(heading);

    const summary = createTextElement("p", "batch-property-run-outcomes-summary");
    summary.textContent = [
        `${parsedCount} of ${requestedCount} run(s) produced parseable structured objects`,
        `${executionFailureCount} execution failure(s)`,
        `${parseFailureCount} JSON parse failure(s)`,
        `${schemaFailureCount} schema validation failure(s)`,
        ...(notRunCount > 0 ? [`${notRunCount} not started`] : [])
    ].join(" · ");
    section.appendChild(summary);

    const tableWrap = createTextElement("div", "batch-property-run-outcomes-table-wrap");
    const table = createTextElement("table", "batch-property-run-outcomes-table");
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    for (const label of ["Run", "Outcome", "Details"]) {
        const header = createTextElement("th", null, label);
        header.scope = "col";
        headerRow.appendChild(header);
    }

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    for (const outcome of outcomes) {
        const row = document.createElement("tr");
        const runCell = createTextElement("th", "batch-property-run-number", `Run ${outcome.sequenceNumber}`);
        runCell.scope = "row";
        row.appendChild(runCell);

        const statusCell = createTextElement("td", `batch-property-run-status ${outcome.className}`, outcome.status);
        row.appendChild(statusCell);

        const detailCell = createTextElement("td", "batch-property-run-detail", outcome.detail);
        row.appendChild(detailCell);
        tbody.appendChild(row);
    }

    table.appendChild(tbody);
    tableWrap.appendChild(table);
    section.appendChild(tableWrap);
    report.appendChild(section);

    return outcomes;

}


/**
 * Append a comparison of interpretation-property fields to the Answer panel.
 * The caller passes only the in-memory structured results from the current batch.
 *
 * @param {HTMLElement} answerElement
 * @param {Object} options
 * @param {Object} options.schemaAsset
 * @param {Array} options.runs
 * @param {number} options.requestedCount
 * @returns {HTMLElement|null}
 */
export function appendBatchPropertyReport(
    answerElement,
    { schemaAsset, runs = [], requestedCount = runs.length } = {}
) {

    const rootObjectName = schemaAsset?.rootObject;
    const rootObject = schemaAsset?.objects?.[rootObjectName];
    const propertyDefinitions = rootObject?.members ?? {};
    const propertyNames = Object.keys(propertyDefinitions);
    const fields = getPropertyFields(schemaAsset, propertyDefinitions);

    if (!answerElement || propertyNames.length === 0 || fields.length === 0) {
        return null;
    }

    const parsedRuns = runs.filter(run =>
        run?.data !== null &&
        typeof run?.data === "object" &&
        !Array.isArray(run.data)
    );

    const validation = analyseValidation(
        runs,
        rootObjectName,
        new Set(propertyNames),
        fields
    );

    const report = createTextElement("section", "batch-property-report");
    report.setAttribute("aria-label", "Batch property report");

    const heading = createTextElement("h3", "batch-property-report-heading", "Batch Property Report");
    report.appendChild(heading);

    const tableWrap = createTextElement("div", "batch-property-report-table-wrap");
    const table = createTextElement("table", "batch-property-report-table");
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    const propertyHeader = createTextElement("th", null, "Property");
    propertyHeader.scope = "col";
    headerRow.appendChild(propertyHeader);

    for (const fieldName of fields) {
        const header = createTextElement("th", null, fieldName);
        header.scope = "col";
        headerRow.appendChild(header);
    }

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    let variedCellCount = 0;

    for (const propertyName of propertyNames) {
        const row = document.createElement("tr");
        const propertyFailures = validation.failuresByProperty.get(propertyName) ?? [];
        const propertyCell = createTextElement("th", "batch-property-name", propertyName);
        propertyCell.scope = "row";

        if (propertyFailures.length > 0) {
            propertyCell.classList.add("has-validation-failure");
            propertyCell.title = propertyFailures.join("\n");
            propertyCell.setAttribute("aria-label", `${propertyName}: property-level schema validation failure`);
        }

        row.appendChild(propertyCell);

        for (const fieldName of fields) {
            const cell = document.createElement("td");
            cell.className = "batch-property-cell";

            const observedValues = parsedRuns.map(run =>
                getObservedFieldValue(run.data, propertyName, fieldName)
            );
            const varied = observedValues.length >= 2 &&
                new Set(observedValues.map(stableValueKey)).size > 1;

            if (varied) {
                variedCellCount++;
                cell.classList.add("is-varied");
                const marker = createTextElement("span", "batch-property-change-marker", "X");
                marker.setAttribute("aria-label", "Value changed during the batch");
                cell.appendChild(marker);
            }

            const failureKey = `${propertyName}.${fieldName}`;
            const fieldFailures = validation.failuresByCell.get(failureKey) ?? [];

            if (fieldFailures.length > 0) {
                cell.classList.add("has-validation-failure");
                cell.title = fieldFailures.join("\n");
                cell.setAttribute(
                    "aria-label",
                    `${propertyName}.${fieldName}: schema validation failure${varied ? "; value changed" : ""}`
                );
            }
            else if (varied) {
                cell.title = `${propertyName}.${fieldName} changed across the batch.`;
            }

            row.appendChild(cell);
        }

        tbody.appendChild(row);
    }

    table.appendChild(tbody);
    tableWrap.appendChild(table);
    report.appendChild(tableWrap);

    const summary = createTextElement("p", "batch-property-report-summary");
    const comparisonText = parsedRuns.length >= 2
        ? `Compared ${parsedRuns.length} of ${requestedCount} requested run(s) with parseable structured objects. X marks values that differed across those runs.`
        : parsedRuns.length === 1
            ? `Only 1 of ${requestedCount} requested run(s) produced a parseable structured object; value variation cannot be established from a single observation.`
            : `No parseable structured objects were available from the ${requestedCount} requested run(s); value variation could not be assessed.`;

    const schemaAssessedCount = runs.filter(
        run => run?.validationAssessment?.parseStatus === "passed"
    ).length;
    let validationText;

    if (schemaAssessedCount === 0) {
        validationText = validation.parseFailureCount > 0
            ? `No schema validation could be performed; ${validation.parseFailureCount} response(s) could not be parsed.`
            : "No structured schema validation assessments were available.";
    }
    else {
        const validationParts = [
            `${validation.failedRunCount} of ${schemaAssessedCount} parsed run(s) failed schema validation`
        ];

        if (validation.schemaFailureCount > 0) {
            validationParts.push(`${validation.schemaFailureCount} validation finding(s)`);
        }
        if (validation.failuresByCell.size > 0) {
            validationParts.push(`${validation.failuresByCell.size} property/field combination(s) attributed`);
        }
        if (validation.failuresByProperty.size > 0) {
            validationParts.push(`${validation.failuresByProperty.size} property-level failure(s) not attributable to one field`);
        }
        if (validation.unattributedFailureCount > 0) {
            validationParts.push(`${validation.unattributedFailureCount} finding(s) not attributable to a displayed property/field`);
        }
        if (validation.parseFailureCount > 0) {
            validationParts.push(`${validation.parseFailureCount} response(s) could not be parsed and were not schema-validated`);
        }

        validationText = `${validationParts.join("; ")}.`;
    }

    summary.textContent = `${comparisonText} ${validationText}`;
    report.appendChild(summary);

    const legend = createTextElement(
        "p",
        "batch-property-report-legend",
        "Red shading identifies a schema validation failure. A red property name indicates a property-level failure where the validator could not identify one interpretation field."
    );
    report.appendChild(legend);

    appendRunOutcomeReport(report, runs, requestedCount);

    const footer = createTextElement("div", "batch-property-report-footer");
    footer.textContent = `${variedCellCount} field combination(s) varied across the batch.`;
    report.appendChild(footer);

    answerElement.appendChild(report);
    answerElement.scrollTop = answerElement.scrollHeight;

    return report;

}
