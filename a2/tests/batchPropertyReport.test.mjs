import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { appendBatchPropertyReport } from "../js/ui/batchPropertyReportRenderer.js";

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.attributes = {};
        this.classes = new Set();
        this.className = "";
        this.textContent = "";
        this.classList = {
            add: (...classNames) => classNames.forEach(className => this.classes.add(className))
        };
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }

    setAttribute(name, value) {
        this.attributes[name] = value;
    }
}

const schema = JSON.parse(await readFile(
    new URL("../js/assets/schemas/journey-interpreter.v3.schema.json", import.meta.url),
    "utf8"
));

function property(value, overrides = {}) {
    return {
        value,
        confidence: 0.9,
        status: "resolved",
        clarificationRequired: false,
        clarification: null,
        ...overrides
    };
}

function createAnswerElement() {
    const answer = new FakeElement("div");
    answer.scrollHeight = 100;
    answer.scrollTop = 0;
    return answer;
}

function findPropertyRow(report, propertyName) {
    const table = report.children.find(child => child.tagName === "div").children[0];
    const tbody = table.children.find(child => child.tagName === "tbody");
    return tbody.children.find(row => row.children[0].textContent === propertyName);
}

const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
globalThis.document = { createElement: tagName => new FakeElement(tagName) };

try {
    const runs = [
        {
            sequenceNumber: 1,
            data: {
                locationName: property("Coventry"),
                locationType: property("City"),
                time: property("tomorrow"),
                timeDescription: property(null, { status: "missing", confidence: null })
            },
            validationAssessment: {
                parseStatus: "passed",
                validationStatus: "passed",
                findings: []
            }
        },
        {
            sequenceNumber: 2,
            data: {
                locationName: property("Birmingham"),
                locationType: property("City"),
                time: property("Friday"),
                timeDescription: property(null, { status: "missing", confidence: null })
            },
            validationAssessment: {
                parseStatus: "passed",
                validationStatus: "failed",
                findings: [{
                    propertyPath: "locationName.value",
                    message: "LocationAndTime.locationName.value must have type string."
                }]
            }
        },
        {
            sequenceNumber: 3,
            data: null,
            validationAssessment: {
                parseStatus: "failed",
                validationStatus: "not_run",
                findings: [{ propertyPath: null, message: "Invalid JSON: unexpected token." }]
            }
        }
    ];

    const answer = createAnswerElement();
    const report = appendBatchPropertyReport(answer, {
        schemaAsset: schema,
        runs,
        requestedCount: 3
    });

    assert.ok(report, "A property report should be rendered for interpretation-object output.");
    assert.equal(report.children[0].textContent, "Batch Property Report");

    const propertyRow = findPropertyRow(report, "locationName");
    assert.ok(propertyRow, "The schema property should have a report row.");
    assert.equal(propertyRow.children[1].children[0].textContent, "X");
    assert.ok(propertyRow.children[1].classes.has("is-varied"));
    assert.ok(propertyRow.children[1].classes.has("has-validation-failure"));
    assert.equal(propertyRow.children[2].children.length, 0, "Unchanged confidence must not be marked as varied.");
    assert.ok(!propertyRow.children[2].classes.has("has-validation-failure"));

    const timeRow = findPropertyRow(report, "time");
    assert.equal(timeRow.children[1].children[0].textContent, "X");
    assert.ok(timeRow.children[1].classes.has("is-varied"));
    assert.ok(!timeRow.children[1].classes.has("has-validation-failure"));

    const typeRow = findPropertyRow(report, "locationType");
    assert.equal(typeRow.children[1].children.length, 0, "An unchanged property must remain blank.");

    const summary = report.children.find(child => child.className === "batch-property-report-summary");
    assert.match(summary.textContent, /Compared 2 of 3 requested run\(s\)/);
    assert.match(summary.textContent, /1 of 2 parsed run\(s\) failed schema validation/);
    assert.match(summary.textContent, /1 response\(s\) could not be parsed/);
    assert.equal(answer.children[0], report);
    assert.equal(answer.scrollTop, answer.scrollHeight);

    console.log("PASS: Batch Property Report marks only varied property fields and maps field-level validation failures.");
    console.log("PASS: Batch Property Report excludes unparseable runs from variation comparison and reports them separately.");

    const parentFailureReport = appendBatchPropertyReport(createAnswerElement(), {
        schemaAsset: schema,
        runs: [
            {
                sequenceNumber: 1,
                data: { ...runs[0].data, locationType: null },
                validationAssessment: {
                    parseStatus: "passed",
                    validationStatus: "failed",
                    findings: [{
                        propertyPath: "LocationAndTime.locationType",
                        message: "LocationAndTime.locationType must be object."
                    }]
                }
            }
        ],
        requestedCount: 1
    });

    const parentFailureRow = findPropertyRow(parentFailureReport, "locationType");
    assert.ok(parentFailureRow.children[0].classes.has("has-validation-failure"));
    assert.ok(
        parentFailureRow.children.slice(1).every(cell => !cell.classes.has("has-validation-failure")),
        "A property-level failure must not be falsely attributed to each field."
    );

    console.log("PASS: property-level validation failures are shown without false field-level attribution.");

    const failedExecutionRuns = [
        {
            sequenceNumber: 1,
            data: runs[0].data,
            validationAssessment: runs[0].validationAssessment,
            executionStatus: "completed"
        },
        {
            sequenceNumber: 2,
            data: null,
            validationAssessment: null,
            executionStatus: "failed",
            errorMessage: "The model returned no final text content."
        },
        {
            sequenceNumber: 3,
            data: runs[1].data,
            validationAssessment: runs[1].validationAssessment,
            executionStatus: "completed"
        },
        {
            sequenceNumber: 4,
            data: runs[2].data,
            validationAssessment: runs[2].validationAssessment,
            executionStatus: "completed"
        }
    ];
    const failedExecutionReport = appendBatchPropertyReport(createAnswerElement(), {
        schemaAsset: schema,
        runs: failedExecutionRuns,
        requestedCount: 6
    });
    const outcomesSection = failedExecutionReport.children.find(
        child => child.className === "batch-property-run-outcomes"
    );
    assert.ok(outcomesSection, "The report should include explicit per-run outcomes.");
    assert.match(outcomesSection.children[1].textContent, /1 execution failure\(s\)/);
    assert.match(outcomesSection.children[1].textContent, /2 not started/);
    const outcomesTable = outcomesSection.children[2].children[0];
    const outcomesBody = outcomesTable.children.find(child => child.tagName === "tbody");
    const failedRunRow = outcomesBody.children.find(row => row.children[0].textContent === "Run 2");
    assert.equal(failedRunRow.children[1].textContent, "Execution failed");
    assert.equal(
        failedRunRow.children[2].textContent,
        "The model returned no final text content."
    );
    const notStartedRow = outcomesBody.children.find(row => row.children[0].textContent === "Run 6");
    assert.equal(notStartedRow.children[1].textContent, "Not run");
    console.log("PASS: execution failures and runs not started are represented explicitly in the batch report.");
}
finally {
    if (originalDocument) {
        Object.defineProperty(globalThis, "document", originalDocument);
    }
    else {
        delete globalThis.document;
    }
}

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const appSource = await readFile(new URL("../js/app.js", import.meta.url), "utf8");
assert.match(appSource, /appendBatchPropertyReport\(answer/);
assert.match(appSource, /executionStatus: runResult\.succeeded \? "completed" : "failed"/);
assert.match(appSource, /errorMessage: runResult\.error\?\.message \?\? null/);
assert.match(appSource, /lastQuestionBatchCompleted = true/);

// The schema is needed by the report in the batch finally block. It must be
// declared outside the execution try block (not block-scoped inside it).
const batchSetupIndex = appSource.indexOf("const batchPropertyRuns = [];");
const batchExecutionTryIndex = appSource.indexOf(
    "    try {\n\n        // Build the interpretation messages exactly once.",
    batchSetupIndex
);
const schemaAssetDeclarationIndex = appSource.indexOf(
    "let schemaAsset = null;",
    batchSetupIndex
);
assert.ok(batchSetupIndex >= 0, "Batch property observations should be collected.");
assert.ok(batchExecutionTryIndex > batchSetupIndex, "The batch execution try block should be present.");
assert.ok(
    schemaAssetDeclarationIndex > batchSetupIndex &&
    schemaAssetDeclarationIndex < batchExecutionTryIndex,
    "The frozen schema asset must remain in scope for the completion report."
);
assert.equal(
    (appSource.match(/let schemaAsset = null;/g) ?? []).length,
    1,
    "The schema asset should have one batch-scoped declaration."
);

assert.match(appSource, /finally \{[\s\S]*appendBatchPropertyReport\(answer/);
assert.match(html, /@keyframes analysis-run-attention/);
assert.match(html, /filter: brightness\(0\.5\)/);
assert.match(html, /filter: brightness\(1\.16\)/);
for (const buttonId of ["run-button", "analysis-findings-run", "analysis-synthesize-issues"]) {
    assert.match(html, new RegExp(`#${buttonId}\\[data-state="running"\\]`));
}
assert.match(html, /#run-button\[data-state="complete"\]/);
console.log("PASS: all Run Analysis controls pulse while active and Question Analysis shows a completed state.");
