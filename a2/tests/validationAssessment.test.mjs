import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { StructuredResult } from "../js/interpretation/structuredResult.js";
import { validationAssessmentToCypher } from "../js/llm/execution/validationAssessmentToCypher.js";


async function fetchAssetFromDisk(url) {
    const sourcePath = fileURLToPath(url);
    const content = await readFile(sourcePath, "utf8");
    return {
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () => content
    };
}


const resolvedExperiment = await loadAndResolveExperiment(
    { id: "journey-baseline", version: 1 },
    { fetchImpl: fetchAssetFromDisk }
);

const schema = resolvedExperiment.assets.schema;

const validNestedData = {
    locationName: {
        value: "Houses of Parliament, London",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    locationType: {
        value: "Feature",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    time: {
        value: "2026-12-04T19:00:00Z",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    timeDescription: {
        value: "next Friday at 7pm",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    }
};


// A successful assessment records the selected mode and exact schema identity.
const passedResult = new StructuredResult(
    JSON.stringify(validNestedData),
    schema,
    "semantics"
);
const passedAssessment = passedResult.getAssessment();

assert.equal(passedResult.isValid(), true, passedResult.getErrors().join("\n"));
assert.equal(passedAssessment.validationStatus, "passed");
assert.equal(passedAssessment.outcome, "passed");
assert.equal(passedAssessment.mode, "semantics");
assert.equal(passedAssessment.schema.id, schema.id);
assert.equal(passedAssessment.schema.version, schema.version);
assert.equal(passedAssessment.findingCount, 0);
assert.deepEqual(passedAssessment.findings, []);
console.log("PASS: successful validation creates a zero-finding assessment.");


// A hard enumeration failure is retained as a property-level finding.
const invalidData = structuredClone(validNestedData);
invalidData.locationType.value = "Building";

const invalidResult = new StructuredResult(
    JSON.stringify(invalidData),
    schema,
    "semantics"
);
const invalidAssessment = invalidResult.getAssessment();

assert.equal(invalidResult.isValid(), false);
assert.equal(invalidAssessment.validationStatus, "failed");
assert.equal(invalidAssessment.findingCount, 1);
assert.equal(invalidAssessment.findings[0].propertyPath, "locationType.value");
assert.equal(invalidAssessment.findings[0].rule, "enumeration");
assert.match(invalidAssessment.findings[0].message, /must be one of/);
console.log("PASS: enumeration failure is captured as a property-level finding.");


// A permitted provisional clarification remains a successful validation outcome.
const provisionalData = structuredClone(invalidData);
provisionalData.locationType.status = "inferred";
provisionalData.locationType.confidence = 0.5;
provisionalData.locationType.clarificationRequired = true;
provisionalData.locationType.clarification = "Please confirm the location classification.";

const provisionalResult = new StructuredResult(
    JSON.stringify(provisionalData),
    schema,
    "semantics"
);
assert.equal(provisionalResult.isValid(), true, provisionalResult.getErrors().join("\n"));
assert.equal(provisionalResult.getAssessment().validationStatus, "passed");
console.log("PASS: valid provisional clarification produces a passing assessment.");


// Invalid JSON is distinguished from schema validation failure.
const parseFailure = new StructuredResult("{not-json", schema, "schema");
const parseAssessment = parseFailure.getAssessment();

assert.equal(parseAssessment.parseStatus, "failed");
assert.equal(parseAssessment.validationStatus, "not_run");
assert.equal(parseAssessment.outcome, "failed");
assert.equal(parseAssessment.findings[0].rule, "json_parse");
console.log("PASS: JSON parsing failure is distinguished from schema validation.");


// The graph write is a separate append-only subgraph linked to Execution.
const cypher = validationAssessmentToCypher(
    "execution-test-001",
    invalidAssessment
);

assert.match(cypher, /MATCH \(execution:Execution/);
assert.match(cypher, /MERGE \(assessment:ValidationAssessment/);
assert.match(cypher, /HAS_VALIDATION/);
assert.match(cypher, /MERGE \(finding1:ValidationFinding/);
assert.match(cypher, /HAS_FINDING/);
assert.match(cypher, /locationType\.value/);
assert.match(cypher, /enumeration/);
console.log("PASS: Cypher creates a separate assessment and queryable validation finding.");


// Successful assessments must still create an assessment node, but no finding nodes.
const passedCypher = validationAssessmentToCypher(
    "execution-test-002",
    passedAssessment
);
assert.match(passedCypher, /ValidationAssessment/);
assert.match(passedCypher, /HAS_VALIDATION/);
assert.doesNotMatch(passedCypher, /ValidationFinding/);
console.log("PASS: successful assessments are recorded without validation findings.");

console.log("PASS: validation assessment tests completed.");
