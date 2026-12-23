import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
    buildObservedOutcomeModel,
    extractSchemaPropertyTree
} from "../js/analysis/analysisModel.js";


const schemaPath = new URL(
    "../js/assets/schemas/journey-interpreter.v2.schema.json",
    import.meta.url
);
const schema = JSON.parse(await readFile(fileURLToPath(schemaPath), "utf8"));

const propertyMeaning = "The name, address or geographical description of the location relevant to the user's question.";
const tree = extractSchemaPropertyTree(schema, { locationName: propertyMeaning });
assert.equal(tree.rootObjectName, "LocationAndTime");
assert.equal(tree.groups.find(group => group.propertyName === "locationName").semanticDescription, propertyMeaning);
assert.equal(tree.groups.length, 4);
assert.equal(tree.leaves.length, 20);
assert.ok(tree.leaves.some(leaf => leaf.propertyPath === "locationName.status"));
assert.ok(tree.leaves.some(leaf => leaf.propertyPath === "time.value"));
console.log("PASS: schema tree expands the reusable interpretation-property reference.");


const nestedResult = {
    locationName: {
        value: "29 Alice Grove",
        confidence: 0.91,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    locationType: {
        value: "Address",
        confidence: 0.95,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    time: {
        value: "2026-12-04T17:17:00Z",
        confidence: 0.88,
        status: "inferred",
        clarificationRequired: false,
        clarification: null
    },
    timeDescription: {
        value: "tomorrow afternoon at 5:17",
        confidence: 0.86,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    }
};

const flatResult = {
    locationName: "29 Alice Grove",
    locationType: "Address",
    time: null,
    timeDescription: "tomorrow afternoon at 5:17"
};

const model = buildObservedOutcomeModel(schema, [
    {
        executionId: "execution-1",
        normalisedResultJson: JSON.stringify(nestedResult),
        validationFindings: [{
            propertyPath: "locationType.value",
            rule: "enumeration",
            message: "Location type is not permitted."
        }]
    },
    {
        executionId: "execution-2",
        normalisedResultJson: JSON.stringify({
            ...nestedResult,
            locationName: {
                ...nestedResult.locationName,
                status: "ambiguous",
                clarificationRequired: true,
                clarification: "Which entrance is intended?"
            }
        }),
        validationFindings: [{
            propertyPath: null,
            rule: "json_parse",
            message: "A result could not be parsed."
        }]
    },
    {
        executionId: "execution-3",
        normalisedResultJson: JSON.stringify(flatResult),
        validationFindings: []
    }
]);

assert.equal(model.totals.executionCount, 3);
assert.equal(model.totals.structuredExecutionCount, 3);
assert.equal(model.totals.validationFindingCount, 2);
assert.ok(model.middleNodes.some(node =>
    node.group === "Interpretation status" && node.label === "ambiguous"
));
assert.ok(model.middleNodes.some(node =>
    node.group === "Validation finding" && node.label === "Enumeration"
));
assert.ok(model.links.some(link =>
    link.sourceId === "property:locationType.value" &&
    link.group === "Validation finding"
));
assert.ok(model.links.some(link =>
    link.sourceId === "group:unattributed" &&
    link.group === "Validation finding"
));
assert.ok(model.links.some(link =>
    link.sourceId === "group:locationName" &&
    link.targetId.includes("value-supplied")
));
console.log("PASS: observed status, flat-value and validation evidence is associated with schema properties.");


assert.throws(
    () => buildObservedOutcomeModel("{invalid", []),
    /not valid JSON/
);
assert.throws(
    () => buildObservedOutcomeModel({ id: "bad" }, []),
    /root object.*is invalid/i
);
console.log("PASS: malformed schema input is rejected with a useful error.");
