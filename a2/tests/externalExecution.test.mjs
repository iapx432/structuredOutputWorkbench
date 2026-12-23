import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { composeExternalRequest } from "../js/interpretation/externalRequestComposer.js";
import { resolveReferenceContextValues } from "../js/interpretation/referenceContext.js";
import { StructuredResult } from "../js/interpretation/structuredResult.js";
import { executeLLMRequest } from "../js/llm/llmClient.js";
import { buildOllamaRequest } from "../js/llm/providers/ollama/ollamaRequest.js";
import { createExecutionRecord } from "../js/llm/execution/executionRecord.js";
import { executionRecordToCypher } from "../js/llm/execution/executionRecordToCypher.js";


async function fetchAssetFromDisk(url) {

    const sourcePath = fileURLToPath(url);
    const text = await readFile(sourcePath, "utf8");

    return {
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () => text
    };

}


const resolvedExperiment = await loadAndResolveExperiment(
    { id: "journey-baseline", version: 1 },
    { fetchImpl: fetchAssetFromDisk }
);

const fixedNow = new Date("2026-11-29T12:00:00.000Z");
const referenceContextValues = resolveReferenceContextValues(
    resolvedExperiment.assets.referenceContext,
    { now: fixedNow, timeZone: "Europe/London" }
);


// The resolved external schema is now the validation definition. There is
// no compatibility adapter or in-code SchemaDefinition dependency.
const validStructuredData = {
    locationName: {
        value: "London",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    locationType: {
        value: "City",
        confidence: 1,
        status: "resolved",
        clarificationRequired: false,
        clarification: null
    },
    time: {
        value: null,
        confidence: null,
        status: "missing",
        clarificationRequired: false,
        clarification: null
    },
    timeDescription: {
        value: null,
        confidence: null,
        status: "missing",
        clarificationRequired: false,
        clarification: null
    }
};

const validResult = new StructuredResult(
    JSON.stringify(validStructuredData),
    resolvedExperiment.assets.schema,
    "schema"
);
assert.equal(validResult.isValid(), true, validResult.getErrors().join("\n"));
console.log("PASS: nested structured output validates against the external schema asset.");

const invalidCases = [
    {
        label: "invalid enumeration",
        data: {
            ...structuredClone(validStructuredData),
            locationType: {
                ...validStructuredData.locationType,
                value: "Country"
            }
        },
        expectedError: "locationType.value must be one of"
    },
    {
        label: "clarification consistency",
        data: {
            ...structuredClone(validStructuredData),
            time: {
                ...validStructuredData.time,
                status: "ambiguous",
                clarificationRequired: true,
                clarification: null
            }
        },
        expectedError: "time.clarification must be a non-empty string"
    },
    {
        label: "cross-property constraint",
        data: {
            ...structuredClone(validStructuredData),
            locationName: {
                ...validStructuredData.locationName,
                value: null
            }
        },
        expectedError: "locationType.value must equal null"
    },
    {
        label: "additional properties",
        data: {
            ...structuredClone(validStructuredData),
            unexpected: true
        },
        expectedError: "Unexpected property"
    }
];

for (const testCase of invalidCases) {
    const result = new StructuredResult(
        JSON.stringify(testCase.data),
        resolvedExperiment.assets.schema,
        "schema"
    );
    assert.equal(result.isValid(), false, `${testCase.label} should fail validation`);
    assert.ok(
        result.getErrors().some(error => error.includes(testCase.expectedError)),
        `${testCase.label}: expected error '${testCase.expectedError}', received ${result.getErrors().join("; ")}`
    );
    console.log(`PASS: schema validator rejects ${testCase.label}.`);
}


const provisionalLocationTypeData = structuredClone(validStructuredData);
provisionalLocationTypeData.locationType = {
    value: "Building",
    confidence: 0.5,
    status: "inferred",
    clarificationRequired: true,
    clarification: "Unclear whether this is a building, landmark or feature."
};

for (const mode of ["semantics", "schema"]) {
    const result = new StructuredResult(
        JSON.stringify(provisionalLocationTypeData),
        resolvedExperiment.assets.schema,
        mode
    );

    assert.equal(
        result.isValid(),
        true,
        `${mode} mode should accept a well-formed clarification request: ${result.getErrors().join("; ")}`
    );
    assert.equal(
        result.getData().locationType.value,
        "Building",
        "The provisional candidate should be retained for clarification, not silently discarded."
    );
    console.log(`PASS: ${mode} mode accepts an out-of-enumeration provisional value when clarification is required.`);
}

const unclarifiedProvisionalData = structuredClone(provisionalLocationTypeData);
unclarifiedProvisionalData.locationType.clarificationRequired = false;
unclarifiedProvisionalData.locationType.clarification = null;

const unclarifiedProvisionalResult = new StructuredResult(
    JSON.stringify(unclarifiedProvisionalData),
    resolvedExperiment.assets.schema,
    "semantics"
);
assert.equal(unclarifiedProvisionalResult.isValid(), false);
assert.ok(
    unclarifiedProvisionalResult.getErrors().some(error => error.includes("locationType.value must be one of")),
    "An out-of-enumeration value without clarification must remain invalid."
);
console.log("PASS: an out-of-enumeration value remains invalid when clarification is not requested.");

const missingClarificationTextData = structuredClone(provisionalLocationTypeData);
missingClarificationTextData.locationType.clarification = "   ";

const missingClarificationTextResult = new StructuredResult(
    JSON.stringify(missingClarificationTextData),
    resolvedExperiment.assets.schema,
    "semantics"
);
assert.equal(missingClarificationTextResult.isValid(), false);
assert.ok(
    missingClarificationTextResult.getErrors().some(error => error.includes("locationType.value must be one of")),
    "The enum exception must not apply when clarification text is empty."
);
assert.ok(
    missingClarificationTextResult.getErrors().some(error => error.includes("locationType.clarification must be a non-empty string")),
    "An empty clarification must also fail the clarification consistency constraint."
);
console.log("PASS: an out-of-enumeration value with missing clarification text remains invalid.");

const invalidTypeDuringClarificationData = structuredClone(provisionalLocationTypeData);
invalidTypeDuringClarificationData.locationType.value = 123;

const invalidTypeDuringClarificationResult = new StructuredResult(
    JSON.stringify(invalidTypeDuringClarificationData),
    resolvedExperiment.assets.schema,
    "semantics"
);
assert.equal(invalidTypeDuringClarificationResult.isValid(), false);
assert.ok(
    invalidTypeDuringClarificationResult.getErrors().some(error => error.includes("locationType.value must have type string or null")),
    "The clarification exception must not bypass value type validation."
);
console.log("PASS: clarification does not bypass base value type validation.");


const validInstructionsData = {
    locationName: "Houses of Parliament, London",
    locationType: null,
    time: "2026-12-04T19:00:00Z",
    timeDescription: "Friday, 4 December 2026 at 7:00 PM"
};

const validInstructionsResult = new StructuredResult(
    JSON.stringify(validInstructionsData),
    resolvedExperiment.assets.schema,
    "instructions"
);
assert.equal(
    validInstructionsResult.isValid(),
    true,
    validInstructionsResult.getErrors().join("\n")
);
console.log("PASS: Instructions mode validates flat property values.");

const invalidInstructionsCases = [
    {
        label: "invalid location type enumeration",
        data: { ...validInstructionsData, locationType: "Country" },
        expectedError: "locationType must be one of"
    },
    {
        label: "invalid flat property type",
        data: { ...validInstructionsData, time: 42 },
        expectedError: "time must have type string or null"
    },
    {
        label: "missing required flat property",
        data: {
            locationName: "Houses of Parliament, London",
            locationType: null,
            time: "2026-12-04T19:00:00Z"
        },
        expectedError: "Missing required property: LocationAndTime.timeDescription"
    },
    {
        label: "unexpected flat property",
        data: { ...validInstructionsData, country: "England" },
        expectedError: "Unexpected property: LocationAndTime.country"
    }
];

for (const testCase of invalidInstructionsCases) {
    const result = new StructuredResult(
        JSON.stringify(testCase.data),
        resolvedExperiment.assets.schema,
        "instructions"
    );
    assert.equal(result.isValid(), false, `${testCase.label} should fail validation`);
    assert.ok(
        result.getErrors().some(error => error.includes(testCase.expectedError)),
        `${testCase.label}: expected error '${testCase.expectedError}', received ${result.getErrors().join("; ")}`
    );
    console.log(`PASS: Instructions validator rejects ${testCase.label}.`);
}

const flatDataInNestedMode = new StructuredResult(
    JSON.stringify(validInstructionsData),
    resolvedExperiment.assets.schema,
    "semantics"
);
assert.equal(flatDataInNestedMode.isValid(), false);
console.log("PASS: Semantics mode continues to require the nested interpretation structure.");


const modes = ["reasoning", "instructions", "semantics", "schema"];
const originalFetch = globalThis.fetch;
let fetchCount = 0;

try {

    for (const mode of modes) {

        const runtimeContext = mode === "reasoning"
            ? {}
            : {
                now: fixedNow,
                values: referenceContextValues
            };

        const composedRequest = composeExternalRequest({
            resolvedExperiment,
            userQuestion: "Drive to 5 Deel Street, Penley at 8am tomorrow.",
            mode,
            runtimeContext
        });

        const expectedRequest = buildOllamaRequest({ composedRequest });
        assert.equal(
            expectedRequest.requestBody.think,
            undefined,
            "Normal experiment requests must not inherit the findings-only think:false setting."
        );

        let requestReady = null;
        let requestReadyBeforeFetch = false;

        globalThis.fetch = async (url, options) => {

            fetchCount++;
            requestReadyBeforeFetch = requestReady !== null;

            assert.equal(url, expectedRequest.url);
            assert.equal(options.method, expectedRequest.method);
            assert.deepEqual(options.headers, expectedRequest.headers);
            assert.deepEqual(
                JSON.parse(options.body),
                expectedRequest.requestBody
            );

            const responseBody = {
                model: "mock:stage7",
                created_at: "2026-11-29T12:00:00Z",
                message: {
                    role: "assistant",
                    content: mode === "reasoning" ? "Mock response" : "{}"
                },
                done: true,
                prompt_eval_count: 10,
                eval_count: 2,
                load_duration: 1000000,
                prompt_eval_duration: 2000000,
                eval_duration: 3000000,
                total_duration: 6000000
            };

            return new Response(JSON.stringify(responseBody), {
                status: 200,
                headers: { "content-type": "application/json" }
            });

        };

        const execution = await executeLLMRequest({
            composedRequest,
            onRequestReady: request => {
                requestReady = request;
            }
        });

        assert.ok(requestReady, `${mode}: request-ready callback was not called`);
        assert.equal(requestReadyBeforeFetch, true, `${mode}: callback must precede fetch`);
        assert.deepEqual(requestReady, expectedRequest);
        assert.equal(execution.transport.success, true);
        assert.equal(execution.response.normalised.outcome.httpSuccess, true);
        assert.equal(
            execution.response.normalised.generatedContent[0].content,
            mode === "reasoning" ? "Mock response" : "{}"
        );
        assert.deepEqual(
            execution.response.raw.request.body.parsed,
            expectedRequest.requestBody
        );

        console.log(`PASS: external ${mode} request executed through the Ollama response pipeline.`);

    }

}
finally {
    globalThis.fetch = originalFetch;
}

assert.equal(fetchCount, modes.length);
console.log(`PASS: ${fetchCount} mocked experiment executions completed; no Ollama server was contacted.`);


const provenanceComposedRequest = composeExternalRequest({
    resolvedExperiment,
    userQuestion: "Test question",
    mode: "instructions",
    runtimeContext: { now: fixedNow, values: referenceContextValues }
});
const provenanceProviderRequest = buildOllamaRequest({
    composedRequest: provenanceComposedRequest
});

function createProvenanceRecord(
    batchId,
    staticGuidanceContent = null,
    updateEffectiveMessage = true
) {
    const promptComponents = {
        ...provenanceComposedRequest.promptComponents,
        ...(staticGuidanceContent === null ? {} : {
            staticGuidanceContent,
            effectiveSystemMessageContent:
                `${staticGuidanceContent}\n\n` +
                provenanceComposedRequest.promptComponents.referenceContextContent
        })
    };

    const messages = provenanceProviderRequest.requestBody.messages.map(message => ({
        ...message,
        content: message.role === "system" && updateEffectiveMessage
            ? promptComponents.effectiveSystemMessageContent
            : message.content
    }));
    const requestBody = {
        ...provenanceProviderRequest.requestBody,
        messages
    };
    const requestBodyText = JSON.stringify(requestBody);

    return createExecutionRecord({
        configuration: {
            provider: { name: "ollama", url: "http://localhost:11434/api/chat" },
            model: { requestedTag: "lfm3:1.7b" },
            generation: { parameters: { num_ctx: 16384 } }
        },
        execution: {
            request: null,
            timestamps: {},
            transport: { success: true, durationSeconds: 0.01 },
            response: {
                raw: {
                    request: {
                        provider: "ollama",
                        endpoint: provenanceProviderRequest.url,
                        method: provenanceProviderRequest.method,
                        headers: provenanceProviderRequest.headers,
                        body: { text: requestBodyText, parsed: requestBody }
                    },
                    response: {
                        status: 200,
                        headers: {},
                        body: { text: "{}", parsed: {} }
                    }
                },
                normalised: { generatedContent: [], outcome: { httpSuccess: true } }
            }
        },
        context: {
            question: "Test question",
            mode: "instructions",
            corpusClass: "core",
            questionSource: "interactive",
            questionSet: { id: "journey-baseline", version: 1 },
            batch: {
                batchId,
                sequenceNumber: 1,
                requestedCount: 1,
                startedAt: "2026-11-29T12:00:00.000Z"
            },
            executionSource: "external",
            experiment: { id: "journey-baseline", version: 1 },
            assetReferences: resolvedExperiment.references,
            referenceContextValues,
            referenceContextDefinition: resolvedExperiment.references.referenceContext,
            promptComponents
        }
    });
}

const provenanceRecord = createProvenanceRecord("batch-provenance-001");
const provenanceCypher = await executionRecordToCypher(provenanceRecord);

assert.match(provenanceCypher, /executionSource: "external"/);
assert.match(provenanceCypher, /corpusClass: "core"/);
assert.match(provenanceCypher, /questionSource: "interactive"/);
assert.match(provenanceCypher, /questionSetId: "journey-baseline"/);
assert.match(provenanceCypher, /questionSetVersion: 1/);
assert.match(provenanceCypher, /experimentId: "journey-baseline"/);
assert.match(provenanceCypher, /assetReferencesJson:/);
assert.doesNotMatch(provenanceCypher, /referenceContextJson:/);
assert.match(provenanceCypher, /:StaticGuidance/);
assert.match(provenanceCypher, /USES_STATIC_GUIDANCE/);
assert.match(provenanceCypher, /:ReferenceContext/);
assert.match(provenanceCypher, /USES_REFERENCE_CONTEXT/);
assert.match(provenanceCypher, /valuesJson:/);
assert.match(provenanceCypher, /promptContent:/);
assert.match(provenanceCypher, /batchId: "batch-provenance-001"/);
assert.match(provenanceCypher, /:EffectiveSystemMessage/);
assert.match(provenanceCypher, /USES_EFFECTIVE_SYSTEM_MESSAGE/);
assert.match(provenanceCypher, /CONTRIBUTES_TO/);
assert.doesNotMatch(provenanceCypher, /:Guidance/);
assert.doesNotMatch(provenanceCypher, /USES_GUIDANCE/);
assert.ok(
    provenanceCypher.includes(JSON.stringify(
        provenanceComposedRequest.promptComponents.staticGuidanceContent
    )),
    "StaticGuidance must retain only the static prompt component."
);
assert.ok(
    provenanceCypher.includes(JSON.stringify(
        provenanceComposedRequest.promptComponents.referenceContextContent
    )),
    "ReferenceContext must retain its exact formatted prompt component."
);
assert.ok(
    provenanceCypher.includes(JSON.stringify(
        provenanceComposedRequest.promptComponents.effectiveSystemMessageContent
    )),
    "EffectiveSystemMessage must preserve the exact system text sent in the provider request."
);
console.log("PASS: graph provenance separates static guidance, batch reference context and exact effective system message.");

const secondBatchCypher = await executionRecordToCypher(
    createProvenanceRecord("batch-provenance-002")
);

const getNodeId = (cypher, propertyName) => {
    const match = cypher.match(new RegExp(`${propertyName}: \"([^\"]+)\"`));
    return match?.[1] ?? null;
};

assert.equal(
    getNodeId(provenanceCypher, "staticGuidanceId"),
    getNodeId(secondBatchCypher, "staticGuidanceId"),
    "Identical static guidance and source asset versions should reuse one StaticGuidance node."
);
assert.notEqual(
    getNodeId(provenanceCypher, "referenceContextId"),
    getNodeId(secondBatchCypher, "referenceContextId"),
    "Different batches should have distinct ReferenceContext nodes."
);
console.log("PASS: StaticGuidance is reused across batches while ReferenceContext remains one-per-batch.");

const changedGuidanceCypher = await executionRecordToCypher(
    createProvenanceRecord(
        "batch-provenance-003",
        provenanceComposedRequest.promptComponents.staticGuidanceContent +
            "\n\nAdditional static guidance revision."
    )
);
assert.notEqual(
    getNodeId(provenanceCypher, "staticGuidanceId"),
    getNodeId(changedGuidanceCypher, "staticGuidanceId"),
    "A static guidance content change should create a distinct StaticGuidance node."
);
console.log("PASS: changing static guidance creates a distinct provenance identity.");

await assert.rejects(
    () => executionRecordToCypher(
        createProvenanceRecord(
            "batch-provenance-mismatch",
            provenanceComposedRequest.promptComponents.staticGuidanceContent +
                "\n\nA changed component not reflected in the request.",
            false
        )
    ),
    /Prompt provenance mismatch/,
    "The graph writer must not claim components contributed to a message when they do not reproduce it exactly."
);
console.log("PASS: graph persistence rejects prompt-component provenance that does not reproduce the exact system message.");
