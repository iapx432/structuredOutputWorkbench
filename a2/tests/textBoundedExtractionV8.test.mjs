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

const resolve = version => loadAndResolveExperiment(
    { id: "guidance-isolation", version },
    { fetchImpl: fetchLocalAsset }
);

const v7 = await resolve(7);
const v8 = await resolve(8);

assert.equal(v8.experiment.id, "guidance-isolation");
assert.equal(v8.experiment.version, 8);
assert.equal(v8.experiment.name, "Guidance isolation D — text-bounded extraction (explicit location type only)");

// D@8 is a controlled successor to C@7. Model, timezone context and
// question set remain fixed. Schema v3 makes the minimum representation
// change needed for explicit open-text type descriptors; guidance, semantics
// and examples define the text-bounded extraction treatment.
for (const role of ["modelConfig", "referenceContext", "questionSet"]) {
    assert.deepEqual(v8.references[role], v7.references[role], `${role} must remain unchanged from C@7`);
}
for (const role of ["guidance", "semantics", "examples", "schema"]) {
    assert.notDeepEqual(v8.references[role], v7.references[role], `${role} must be versioned for D@8`);
}
assert.equal(v8.references.guidance.version, 4);
assert.equal(v8.references.semantics.version, 4);
assert.equal(v8.references.examples.version, 2);
assert.equal(v8.references.modelConfig.version, 4);
assert.equal(v8.references.schema.version, 3);
assert.equal(v8.references.referenceContext.version, 2);
assert.equal(v8.references.questionSet.version, 1);
assert.equal(v8.assets.modelConfig.providerRequest.think, true);
assert.equal(v8.assets.modelConfig.parameters.num_ctx, 16384);
assert.equal(v8.assets.modelConfig.parameters.num_predict, 12288);

const schema = v8.assets.schema;
const locationTypeDefinition = schema.objects.LocationAndTime.members.locationType;
assert.deepEqual(locationTypeDefinition.valueType, ["string", "null"]);
assert.equal(Object.hasOwn(locationTypeDefinition, "allowedValues"), false, "schema v3 must not impose a closed locationType enum");

const examples = v8.assets.examples.examples;
const exampleById = new Map(examples.map(example => [example.id, example]));
const valueFor = (example, property) => example.output[property].value;
const statusFor = (example, property) => example.output[property].status;

const bareLondon = exampleById.get("location-time-example-001");
const explicitAddress = exampleById.get("location-time-example-002");
const explicitFeature = exampleById.get("location-time-example-003");
const bareOxford = exampleById.get("location-time-example-005");
const explicitCityOxford = exampleById.get("location-time-example-006");
const explicitTownBanbury = exampleById.get("location-time-example-007");
const bareStonehenge = exampleById.get("location-time-example-008");
const explicitShop = exampleById.get("location-time-example-009");

assert.ok(bareLondon && explicitAddress && explicitFeature && bareOxford && explicitCityOxford && explicitTownBanbury && bareStonehenge && explicitShop);
assert.equal(valueFor(bareLondon, "locationName"), "London");
assert.equal(valueFor(bareLondon, "locationType"), null);
assert.equal(statusFor(bareLondon, "locationType"), "missing");
assert.equal(valueFor(explicitAddress, "locationType"), "Address");
assert.equal(valueFor(explicitFeature, "locationType"), "Feature");
assert.equal(valueFor(bareOxford, "locationName"), "Oxford");
assert.equal(valueFor(bareOxford, "locationType"), null);
assert.equal(statusFor(bareOxford, "locationType"), "missing");
assert.equal(valueFor(explicitCityOxford, "locationName"), "Oxford");
assert.equal(valueFor(explicitCityOxford, "locationType"), "City");
assert.equal(valueFor(explicitTownBanbury, "locationType"), "Town");
assert.equal(valueFor(bareStonehenge, "locationType"), null);
assert.equal(statusFor(bareStonehenge, "locationType"), "missing");
assert.equal(valueFor(explicitShop, "locationName"), "Oxford");
assert.equal(valueFor(explicitShop, "locationType"), "Shop");
assert.equal(statusFor(explicitShop, "locationType"), "resolved");

for (const example of examples) {
    const value = example.output.locationType.value;
    assert.ok(value === null || typeof value === "string", `${example.id}: locationType must be a string or null`);
}

// The v8 instructions must make the division of responsibility explicit,
// and the composed Schema-mode prompt must actually contain the new examples.
const guidance = v8.assets.guidance;
const semantics = v8.assets.semantics;
assert.match(guidance, /directly present in the wording/i);
assert.match(guidance, /Do not enrich, research, classify, geocode, canonicalise/i);
assert.match(guidance, /locationType.*explicitly states/s);
assert.ok(guidance.includes("`Oxford`, `London` or `Stonehenge` without a type descriptor → `null` with `missing` status"));
assert.match(guidance, /Destination.*not a fallback location type/s);
assert.match(semantics.propertyMeanings.find(item => item.property === "locationType").description, /explicitly stated/i);
assert.match(semantics.interpretationGuidance.join("\n"), /must not be assigned a type from general knowledge or from examples/i);
assert.match(semantics.interpretationGuidance.join("\n"), /city of Oxford/i);

const fixedNow = new Date("2026-12-10T00:00:00.000Z");
const referenceContextValues = resolveReferenceContextValues(
    v8.assets.referenceContext,
    { now: fixedNow, timeZone: "Europe/London" }
);
assert.deepEqual(Object.keys(referenceContextValues), ["timeZone"]);
assert.equal(referenceContextValues.timeZone, "Europe/London");

const bareQuestion = "Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.";
const typedQuestion = "Please arrange a visit to the city of Oxford on Friday 12 March 2027 at 14:30.";
const composed = composeExternalRequest({
    resolvedExperiment: v8,
    userQuestion: bareQuestion,
    mode: "schema",
    runtimeContext: { now: fixedNow, values: referenceContextValues }
});
const systemMessage = composed.messages.find(message => message.role === "system").content;
assert.match(systemMessage, /A bare named entity such as Oxford, London or Stonehenge/);
assert.match(systemMessage, /the city of Oxford/);
assert.match(systemMessage, /the shop at Oxford/);
assert.match(systemMessage, /2027-03-12T14:30:00/);
const bareExampleStart = systemMessage.indexOf(`Input: ${bareOxford.input}`);
const nextExampleStart = systemMessage.indexOf("Example 6:", bareExampleStart + 1);
assert.ok(bareExampleStart >= 0 && nextExampleStart > bareExampleStart);
const bareExamplePromptSection = systemMessage.slice(bareExampleStart, nextExampleStart);
assert.match(bareExamplePromptSection, /"locationType"\s*:\s*\{\s*"value"\s*:\s*null/);
assert.deepEqual(composed.jsonSchema.properties.locationType.properties.value.type, ["string", "null"]);
assert.equal(Object.hasOwn(composed.jsonSchema.properties.locationType.properties.value, "enum"), false);

const providerRequest = buildOllamaRequest({ composedRequest: composed });
assert.equal(providerRequest.requestBody.think, true);
assert.equal(providerRequest.requestBody.stream, false);
assert.equal(providerRequest.requestBody.options.num_ctx, 16384);
assert.equal(providerRequest.requestBody.options.num_predict, 12288);
assert.ok(providerRequest.requestBody.format && typeof providerRequest.requestBody.format === "object");

// Verify the paired City questions differ only by the explicit category phrase.
assert.equal(
    typedQuestion.replace("the city of ", ""),
    bareQuestion.replace("Please arrange a visit to ", "Please arrange a visit to ")
);

console.log("PASS: D@8 resolves the text-bounded extraction assets while preserving the C@7 model, reference context and question set; schema v3 adds only open-text locationType representation.");
console.log("PASS: locationType is missing for bare place names and populated only for explicitly stated open-text type descriptors, including Shop.");
console.log("PASS: the composed prompt and examples enforce the new text-bounded contract while retaining the C@7 local-wall-time handoff.");
