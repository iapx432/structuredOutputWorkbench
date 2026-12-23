import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { EXPERIMENT_CATALOGUE } from "../js/assets/experimentCatalogue.js";
import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import {
    createExperimentContext,
    toResolvedExperimentSnapshot
} from "../js/experiment/experimentContext.js";
import { composeExternalRequest } from "../js/interpretation/externalRequestComposer.js";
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

const experimentContext = createExperimentContext({
    availableExperiments: EXPERIMENT_CATALOGUE,
    resolveExperiment: reference => loadAndResolveExperiment(
        reference,
        { fetchImpl: fetchAssetFromDisk }
    )
});

const question = "Drive to 5 Deel Street, Penley at 8am tomorrow.";
const runtimeContext = {
    now: new Date("2026-12-09T09:00:00.000Z"),
    values: {}
};

async function resolveSelectedExperiment(version) {
    const selected = await experimentContext.select({
        id: "journey-baseline",
        version
    });
    return toResolvedExperimentSnapshot(selected);
}

function buildExecutionRecord(resolvedExperiment, composedRequest, providerRequest) {
    const requestBodyText = JSON.stringify(providerRequest.requestBody);

    return createExecutionRecord({
        configuration: {
            provider: {
                name: composedRequest.provider,
                url: providerRequest.url
            },
            model: {
                requestedTag: composedRequest.model
            },
            generation: {
                parameters: composedRequest.modelConfig.parameters
            }
        },
        execution: {
            timestamps: {},
            transport: {
                success: true,
                durationSeconds: 0.01
            },
            response: {
                raw: {
                    request: {
                        provider: composedRequest.provider,
                        endpoint: providerRequest.url,
                        method: providerRequest.method,
                        headers: providerRequest.headers,
                        body: {
                            text: requestBodyText,
                            parsed: providerRequest.requestBody
                        }
                    },
                    response: {
                        status: 200,
                        headers: {},
                        body: { text: "{}", parsed: {} }
                    }
                },
                normalised: {
                    generatedContent: [
                        { channel: "final", content: "{}" }
                    ],
                    outcome: { httpSuccess: true }
                }
            }
        },
        context: {
            question,
            mode: "semantics",
            corpusClass: "core",
            questionSource: "interactive",
            questionSet: resolvedExperiment.references.questionSet
                ? {
                    id: resolvedExperiment.references.questionSet.id,
                    version: resolvedExperiment.references.questionSet.version
                }
                : null,
            executionSource: "external",
            experiment: {
                id: resolvedExperiment.experiment.id,
                version: resolvedExperiment.experiment.version
            },
            assetReferences: resolvedExperiment.references,
            promptComponents: composedRequest.promptComponents
        }
    });
}

// Experiment v2 selects LFM3 and the v2 schema.
const lfmResolved = await resolveSelectedExperiment(2);
const lfmComposed = composeExternalRequest({
    resolvedExperiment: lfmResolved,
    userQuestion: question,
    mode: "semantics",
    runtimeContext
});
const lfmRequest = buildOllamaRequest({ composedRequest: lfmComposed });

assert.equal(lfmResolved.experiment.version, 2);
assert.equal(lfmResolved.assets.modelConfig.model.tag, "lfm3:1.7b");
assert.equal(lfmComposed.model, "lfm3:1.7b");
assert.equal(lfmRequest.requestBody.model, "lfm3:1.7b");
assert.equal(lfmRequest.requestBody.options.num_ctx, 16384);
assert.equal(lfmRequest.requestBody.options.num_predict, undefined);
assert.equal(lfmResolved.assets.schema.version, 2);
console.log("PASS: selected Experiment v2 supplies its LFM3 model configuration and schema to request composition.");

// Switch to v4. The previous resolved snapshot must remain bound to v2.
const qwenResolved = await resolveSelectedExperiment(4);
const qwenComposed = composeExternalRequest({
    resolvedExperiment: qwenResolved,
    userQuestion: question,
    mode: "semantics",
    runtimeContext
});
const qwenRequest = buildOllamaRequest({ composedRequest: qwenComposed });

assert.equal(qwenResolved.experiment.version, 4);
assert.equal(qwenResolved.assets.modelConfig.model.tag, "qwen3.5:4b");
assert.equal(qwenComposed.model, "qwen3.5:4b");
assert.equal(qwenRequest.requestBody.model, "qwen3.5:4b");
assert.equal(qwenRequest.requestBody.options.num_ctx, 16384);
assert.equal(qwenRequest.requestBody.options.num_predict, 8192);
assert.equal(qwenResolved.assets.schema.version, 2);
assert.equal(lfmResolved.experiment.version, 2);
assert.equal(lfmResolved.assets.modelConfig.model.tag, "lfm3:1.7b");
console.log("PASS: switching the selected Experiment changes the next composed request without mutating the earlier batch snapshot.");

// Each execution record carries the identity and exact asset references from
// the selected experiment snapshot used to compose that request.
const lfmRecord = buildExecutionRecord(lfmResolved, lfmComposed, lfmRequest);
const qwenRecord = buildExecutionRecord(qwenResolved, qwenComposed, qwenRequest);

assert.deepEqual(lfmRecord.context.experiment, {
    id: "journey-baseline",
    version: 2
});
assert.deepEqual(qwenRecord.context.experiment, {
    id: "journey-baseline",
    version: 4
});
assert.deepEqual(
    lfmRecord.context.assetReferences.modelConfig,
    lfmResolved.references.modelConfig
);
assert.deepEqual(
    qwenRecord.context.assetReferences.modelConfig,
    qwenResolved.references.modelConfig
);

const lfmCypher = await executionRecordToCypher(lfmRecord);
const qwenCypher = await executionRecordToCypher(qwenRecord);

assert.match(lfmCypher, /experimentId: "journey-baseline"/);
assert.match(lfmCypher, /experimentVersion: 2/);
assert.match(qwenCypher, /experimentId: "journey-baseline"/);
assert.match(qwenCypher, /experimentVersion: 4/);
assert.match(lfmCypher, /assetReferencesJson:/);
assert.match(qwenCypher, /assetReferencesJson:/);
console.log("PASS: execution records and generated persistence queries retain the selected experiment identity and asset references.");
