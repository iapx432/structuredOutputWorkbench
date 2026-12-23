import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    SCHEMA_EVIDENCE_MAP_DEFAULT_REPEAT_COUNT,
    SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT,
    composeSchemaEvidenceMapRequest,
    parseSchemaEvidenceMapResponse,
    parseCombinedSchemaEvidenceMapResponse,
    buildTaxonomyHitMap,
    buildSchemaEvidenceMap,
    getSchemaEvidenceMapOpacity,
    TAXONOMY_HIT_MAP_STRATEGY,
    TAXONOMY_HIT_MAP_STRATEGY_VERSION
} from "../js/analysis/schemaEvidenceMap.js";
import { buildOllamaRequest } from "../js/llm/providers/ollama/ollamaRequest.js";
import { buildProviderJsonSchema } from "../js/interpretation/externalRequestComposer.js";

const schema = JSON.parse(readFileSync(
    new URL("../js/assets/schemas/journey-interpreter.v3.schema.json", import.meta.url),
    "utf8"
));

const semantics = {
    propertyMeanings: [
        { property: "locationName", description: "The directly stated name or address of a location." },
        { property: "locationType", description: "A location category explicitly stated in the Question." },
        { property: "time", description: "A local date or local clock time expressed by the user." },
        { property: "timeDescription", description: "The exact original natural-language time description." }
    ]
};

const taxonomy = {
    id: "journey-interpreter",
    version: 1,
    terms: [
        { id: "t-1", canonicalName: "road", description: "A transportation surface. A street is a kind of road.", synonyms: ["street", "highway"], form: "noun" },
        { id: "t-2", canonicalName: "drive", description: "The act of operating a vehicle along a road or path.", synonyms: ["driving"], form: "verb" },
        { id: "t-3", canonicalName: "street route", description: "A route that follows a street.", synonyms: ["street"], form: "noun" }
    ]
};

const question = "drive to 17 Test Street Colchester, CH5 2FS today at 11:10pm";
const modelConfig = {
    model: { provider: "ollama", tag: "qwen3.5:4b" },
    parameters: { num_ctx: 16384, num_predict: 12288 },
    providerRequest: { stream: false, think: true }
};
const resolvedExperiment = {
    experiment: { id: "guidance-isolation", version: 10 },
    assets: { schema, semantics, modelConfig }
};

assert.equal(SCHEMA_EVIDENCE_MAP_DEFAULT_REPEAT_COUNT, 5);
assert.equal(SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT, 50);
assert.equal(TAXONOMY_HIT_MAP_STRATEGY, "lexical-occurrence");
assert.equal(TAXONOMY_HIT_MAP_STRATEGY_VERSION, 1);

const sourceStructuredOutputSchema = buildProviderJsonSchema(schema, semantics);

const sourceComposedRequest = {
    provider: "ollama",
    model: "qwen3.5:4b",
    mode: "schema",
    modelConfig,
    messages: [
        {
            role: "system",
            content: "Original Schema-mode guidance. Resolve relative dates using the frozen currentLocalTime=Tuesday, 15 December 2026. Return one JSON object only."
        },
        { role: "user", content: question }
    ],
    promptComponents: {
        staticGuidanceContent: "Original Schema-mode guidance.",
        referenceContextContent: "currentLocalTime=Tuesday, 15 December 2026",
        referenceContextValues: { currentLocalTime: "Tuesday, 15 December 2026" },
        effectiveSystemMessageContent: "Original Schema-mode guidance.\n\ncurrentLocalTime=Tuesday, 15 December 2026"
    },
    jsonSchema: sourceStructuredOutputSchema
};
const request = composeSchemaEvidenceMapRequest({
    resolvedExperiment,
    question,
    sourceComposedRequest
});
assert.equal(request.provider, "ollama");
assert.equal(request.model, "qwen3.5:4b");
assert.equal(request.mode, "schema-evidence-map");
assert.equal(request.sourceMode, "schema");
assert.deepEqual(request.propertyNames, ["locationName", "locationType", "time", "timeDescription"]);
assert.deepEqual(request.jsonSchema.required, ["structuredOutput", "evidenceSpans"]);
assert.equal(request.jsonSchema.additionalProperties, false);
assert.deepEqual(request.jsonSchema.properties.structuredOutput, sourceStructuredOutputSchema);
assert.deepEqual(
    request.jsonSchema.properties.evidenceSpans.required,
    request.propertyNames
);
assert.match(request.messages[0].content, /Original Schema-mode guidance/);
assert.match(request.messages[0].content, /currentLocalTime=Tuesday, 15 December 2026/);
assert.match(request.messages[0].content, /structuredOutput/);
assert.match(request.messages[0].content, /evidenceSpans/);
assert.equal(request.messages[1].content, question,
    "The original Question text must remain unchanged in the combined request.");
assert.match(request.promptComponents.effectiveSystemMessageContent, /ADDITIONAL TASK: SOURCE-TEXT EVIDENCE ANNOTATION/);
assert.doesNotMatch(request.messages.map(message => message.content).join("\n"), /NOT interpreting the question/i,
    "The combined request must no longer prohibit structured interpretation.");
const providerRequest = buildOllamaRequest({
    composedRequest: request,
    url: "http://localhost:11434/api/chat"
});
assert.equal(providerRequest.mode, "schema-evidence-map");
assert.equal(providerRequest.requestBody.model, "qwen3.5:4b");
assert.deepEqual(providerRequest.requestBody.options, modelConfig.parameters);
assert.equal(providerRequest.requestBody.think, true);
assert.equal(providerRequest.requestBody.stream, false);
assert.deepEqual(providerRequest.requestBody.format, request.jsonSchema);
assert.deepEqual(providerRequest.requestBody.messages, request.messages);

const responseText = JSON.stringify({
    locationName: ["17 Test Street Colchester, CH5 2FS"],
    locationType: [],
    time: ["today", "11:10pm"],
    timeDescription: ["today at 11:10pm"]
});
const parsed = parseSchemaEvidenceMapResponse({ question, schemaAsset: schema, responseText });
assert.equal(parsed.usable, true);
assert.equal(parsed.status, "completed");
assert.deepEqual(parsed.propertySpans.locationName, [{
    text: "17 Test Street Colchester, CH5 2FS",
    start: question.indexOf("17 Test Street"),
    end: question.indexOf(" today")
}]);
assert.equal(parsed.propertySpans.locationType.length, 0);
assert.equal(parsed.propertySpans.time.length, 2);

const combinedStructuredOutput = {
    locationName: {
        value: "17 Test Street Colchester, CH5 2FS",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    locationType: {
        value: null,
        confidence: null,
        status: "missing",
        clarificationRequired: false,
        clarification: null
    },
    time: {
        value: "2026-12-15T23:10:00",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    timeDescription: {
        value: "today at 11:10pm",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    }
};
const combinedResponse = {
    structuredOutput: combinedStructuredOutput,
    evidenceSpans: {
        locationName: ["17 Test Street Colchester, CH5 2FS"],
        locationType: [],
        time: ["today", "11:10pm"],
        timeDescription: ["today at 11:10pm"]
    }
};
const combinedParsed = parseCombinedSchemaEvidenceMapResponse({
    question,
    schemaAsset: schema,
    responseText: JSON.stringify(combinedResponse)
});
assert.equal(combinedParsed.responseUsable, true);
assert.equal(combinedParsed.usable, true);
assert.deepEqual(combinedParsed.structuredOutput, combinedStructuredOutput);
assert.deepEqual(combinedParsed.evidenceSpans, combinedResponse.evidenceSpans);
assert.deepEqual(combinedParsed.structuredOutputValidation, {
    isValid: true,
    status: "passed",
    errors: []
});
assert.equal(combinedParsed.propertySpans.time.length, 2);

const invalidCombined = parseCombinedSchemaEvidenceMapResponse({
    question,
    schemaAsset: schema,
    responseText: JSON.stringify({
        structuredOutput: { ...combinedStructuredOutput, locationName: { value: "wrong shape" } },
        evidenceSpans: combinedResponse.evidenceSpans
    })
});
assert.equal(invalidCombined.responseUsable, true);
assert.equal(invalidCombined.structuredOutputValidation.isValid, false,
    "The nested interpretation must be validated separately from the evidence spans.");

const repeatedQuestion = "Oxford and Oxford";
const repeatedSchema = {
    rootObject: "Root",
    objects: { Root: { type: "object", members: { locationName: {} } } }
};
const ambiguous = parseSchemaEvidenceMapResponse({
    question: repeatedQuestion,
    schemaAsset: repeatedSchema,
    responseText: JSON.stringify({ locationName: ["Oxford"] })
});
assert.equal(ambiguous.usable, true);
assert.equal(ambiguous.status, "partial");
assert.equal(ambiguous.ambiguousSpans.locationName.length, 1);
assert.equal(ambiguous.propertySpans.locationName.length, 0,
    "Ambiguous repeated excerpts must not be painted as a resolved occurrence.");

const invalidExcerpt = parseSchemaEvidenceMapResponse({
    question,
    schemaAsset: schema,
    responseText: JSON.stringify({
        locationName: ["Test Street, Colchester"],
        locationType: [],
        time: [],
        timeDescription: []
    })
});
assert.equal(invalidExcerpt.status, "partial");
assert.equal(invalidExcerpt.invalidSpans.locationName.length, 1,
    "Only exact source substrings can become evidence spans.");

const taxonomyHits = buildTaxonomyHitMap({ question, taxonomy });
const streetHit = taxonomyHits.hits.find(hit => hit.text === "Street");
assert.ok(streetHit, "The address occurrence Street should be recorded as a taxonomy HIT.");
assert.deepEqual(
    streetHit.finds.map(find => find.termId).sort(),
    ["t-1", "t-3"],
    "One source HIT must support multiple taxonomy FINDS through synonyms and descriptions."
);
assert.ok(streetHit.finds.find(find => find.termId === "t-1").matchedFields.includes("synonyms"));
assert.ok(streetHit.finds.find(find => find.termId === "t-3").matchedFields.includes("description"));

const driveHit = taxonomyHits.hits.find(hit => hit.text === "drive");
assert.ok(driveHit);
assert.ok(driveHit.finds.some(find => find.termId === "t-2" && find.matchedFields.includes("canonicalName")));

const runOne = {
    runNumber: 1,
    usable: true,
    status: "completed",
    propertySpans: {
        locationName: [{ text: "17 Test Street Colchester, CH5 2FS", start: question.indexOf("17 Test Street"), end: question.indexOf(" today") }],
        locationType: [],
        time: [{ text: "today at 11:10pm", start: question.indexOf("today"), end: question.length }],
        timeDescription: [{ text: "today at 11:10pm", start: question.indexOf("today"), end: question.length }]
    },
    ambiguousSpans: {},
    invalidSpans: {}
};
const runTwo = {
    ...runOne,
    runNumber: 2,
    propertySpans: {
        ...runOne.propertySpans,
        locationName: []
    }
};

const map = buildSchemaEvidenceMap({
    question,
    schemaAsset: schema,
    semanticsAsset: semantics,
    taxonomy,
    mapRuns: [runOne, runTwo]
});
assert.equal(map.usableRunCount, 2);
assert.equal(map.properties.find(item => item.property === "locationName").meaning, "The directly stated name or address of a location.");
assert.equal(map.taxonomyHitMap.strategy, "lexical-occurrence");
assert.match(map.taxonomyHitMap.matchingRules.synonyms, /whole-phrase/);
const locationEvidence = map.properties.find(item => item.property === "locationName");
const streetIndex = question.indexOf("Street");
assert.equal(locationEvidence.characterSupport[streetIndex], 1);
assert.equal(getSchemaEvidenceMapOpacity(1, 2), 0.5);

const streetIntersection = map.intersections.find(hit => hit.text === "Street");
const locationOverlap = streetIntersection.propertyIntersections.find(item => item.property === "locationName");
assert.equal(locationOverlap.overlapRuns, 1);
assert.equal(locationOverlap.containedRuns, 1);

console.log("PASS: Schema Evidence Map composes combined structured-output/span requests, validates the two outputs independently, resolves exact spans, groups taxonomy HITs/FINDS and measures intersections.");
