import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { composeExternalRequest } from "../js/interpretation/externalRequestComposer.js";
import { resolveReferenceContextValues } from "../js/interpretation/referenceContext.js";
import { buildOllamaRequest } from "../js/llm/providers/ollama/ollamaRequest.js";

const fetchLocalAsset = async url => {
    try {
        const source = await readFile(fileURLToPath(url), "utf8");
        return { ok: true, status: 200, statusText: "OK", text: async () => source };
    }
    catch (error) {
        return { ok: false, status: 404, statusText: error.message, text: async () => "" };
    }
};

async function resolve(version) {
    return loadAndResolveExperiment(
        { id: "guidance-isolation", version },
        { fetchImpl: fetchLocalAsset }
    );
}

function assertGuidanceOnlyDifference(a, b, expectedModelVersion) {
    assert.equal(a.experiment.id, b.experiment.id);
    assert.notEqual(a.experiment.version, b.experiment.version);
    for (const role of ["modelConfig", "schema", "semantics", "examples", "referenceContext", "questionSet"]) {
        assert.deepEqual(a.references[role], b.references[role], `${role} must remain identical between A and B`);
    }
    assert.notDeepEqual(a.references.guidance, b.references.guidance, "guidance must be the only differing asset reference");
    assert.equal(a.references.guidance.version, 1);
    assert.equal(b.references.guidance.version, 2);
    assert.equal(a.references.modelConfig.version, expectedModelVersion);
    assert.equal(b.references.modelConfig.version, expectedModelVersion);
}

const originalA = await resolve(1);
const originalB = await resolve(2);
assertGuidanceOnlyDifference(originalA, originalB, 2);
console.log("PASS: original guidance-isolation A/B fixtures preserve the original model profile v2.");

const a = await resolve(3);
const b = await resolve(4);
assertGuidanceOnlyDifference(a, b, 3);
assert.equal(a.assets.modelConfig.providerRequest.think, false);
assert.equal(b.assets.modelConfig.providerRequest.think, false);
assert.equal(a.assets.modelConfig.parameters.num_predict, 8192);
assert.equal(b.assets.modelConfig.parameters.num_predict, 8192);

const fixedNow = new Date("2026-12-10T00:00:00.000Z");
for (const [label, resolvedExperiment] of [["A", a], ["B", b]]) {
    const referenceContextValues = resolveReferenceContextValues(
        resolvedExperiment.assets.referenceContext,
        { now: fixedNow, timeZone: "Europe/London" }
    );
    const composedRequest = composeExternalRequest({
        resolvedExperiment,
        userQuestion: "Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.",
        mode: "schema",
        runtimeContext: { now: fixedNow, values: referenceContextValues }
    });
    const request = buildOllamaRequest({ composedRequest });
    assert.equal(request.requestBody.think, false, `${label}: think=false must be forwarded at the top level`);
    assert.equal(request.requestBody.stream, false, `${label}: stream=false must be preserved`);
    assert.equal(request.requestBody.options.num_ctx, 16384, `${label}: context size must be preserved`);
    assert.equal(request.requestBody.options.num_predict, 8192, `${label}: output ceiling must be preserved`);
    assert.ok(request.requestBody.format && typeof request.requestBody.format === "object", `${label}: generated JSON Schema format must remain present`);
}

console.log("PASS: clean guidance-isolation A/B experiments differ only by guidance, use qwen3.5-4b v3, and send think=false alongside the JSON Schema constraint.");

const thinkingA = await resolve(5);
const thinkingB = await resolve(6);
assertGuidanceOnlyDifference(thinkingA, thinkingB, 4);
for (const [label, experiment] of [["A", thinkingA], ["B", thinkingB]]) {
    assert.equal(experiment.assets.modelConfig.providerRequest.think, true, `${label}: Question execution must explicitly retain thinking`);
    assert.equal(experiment.assets.modelConfig.parameters.num_predict, 12288, `${label}: increased output allowance must be configured`);
}

for (const [label, resolvedExperiment] of [["A", thinkingA], ["B", thinkingB]]) {
    const referenceContextValues = resolveReferenceContextValues(
        resolvedExperiment.assets.referenceContext,
        { now: fixedNow, timeZone: "Europe/London" }
    );
    const composedRequest = composeExternalRequest({
        resolvedExperiment,
        userQuestion: "Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.",
        mode: "schema",
        runtimeContext: { now: fixedNow, values: referenceContextValues }
    });
    const request = buildOllamaRequest({ composedRequest });
    assert.equal(request.requestBody.think, true, `${label}: think=true must be forwarded at the top level`);
    assert.equal(request.requestBody.stream, false, `${label}: stream=false must be preserved`);
    assert.equal(request.requestBody.options.num_ctx, 16384, `${label}: context size must be preserved`);
    assert.equal(request.requestBody.options.num_predict, 12288, `${label}: increased output ceiling must be forwarded`);
    assert.ok(request.requestBody.format && typeof request.requestBody.format === "object", `${label}: generated JSON Schema format must remain present`);
}

console.log("PASS: thinking-enabled guidance-isolation A/B fixtures use qwen3.5-4b v4, preserve the original thinking trace, raise num_predict to 12288, and retain JSON Schema output constraints.");

