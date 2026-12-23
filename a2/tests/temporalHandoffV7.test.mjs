import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { composeExternalRequest } from "../js/interpretation/externalRequestComposer.js";
import { resolveReferenceContextValues } from "../js/interpretation/referenceContext.js";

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

const [b6, c7] = await Promise.all([resolve(6), resolve(7)]);

assert.equal(c7.experiment.name, "Guidance isolation C — local wall-time handoff (application-owned UTC normalization)");
assert.equal(c7.experiment.assets.modelConfig.version, 4);
assert.equal(c7.experiment.assets.schema.version, 2);
assert.equal(c7.experiment.assets.guidance.version, 3);
assert.equal(c7.experiment.assets.semantics.version, 3);
assert.equal(c7.experiment.assets.examples.version, 1);
assert.equal(c7.experiment.assets.referenceContext.version, 2);
assert.equal(c7.experiment.assets.questionSet.version, 1);

for (const role of ["modelConfig", "schema", "examples", "questionSet"]) {
    assert.deepEqual(
        c7.references[role],
        b6.references[role],
        `${role} must remain identical between B@6 and C@7`
    );
}
for (const role of ["guidance", "semantics", "referenceContext"]) {
    assert.notDeepEqual(
        c7.references[role],
        b6.references[role],
        `${role} must be explicitly versioned for the local-wall-time handoff contract`
    );
}

assert.equal(c7.assets.modelConfig.model.tag, "qwen3.5:4b");
assert.equal(c7.assets.modelConfig.parameters.num_ctx, 16384);
assert.equal(c7.assets.modelConfig.parameters.num_predict, 12288);
assert.equal(c7.assets.modelConfig.providerRequest.think, true);

const b6TimeDescription = b6.assets.semantics.propertyMeanings.find(item => item.property === "time").description;
assert.ok(b6TimeDescription.includes("UTC ISO 8601"), "B@6 must retain its original UTC output contract");
assert.deepEqual(
    b6.assets.referenceContext.properties.map(item => item.id).sort(),
    ["currentLocalTime", "currentUtcTime", "timeZone"],
    "B@6 must retain its original reference-context values"
);

const referenceContextValues = resolveReferenceContextValues(
    c7.assets.referenceContext,
    { now: new Date("2026-12-10T00:00:00.000Z"), timeZone: "Europe/London" }
);
assert.deepEqual(referenceContextValues, { timeZone: "Europe/London" });
assert.ok(!Object.hasOwn(referenceContextValues, "currentUtcTime"));
assert.ok(!Object.hasOwn(referenceContextValues, "currentLocalTime"));

const question = "Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.";
const request = composeExternalRequest({
    resolvedExperiment: c7,
    userQuestion: question,
    mode: "schema",
    runtimeContext: {
        now: new Date("2026-12-10T00:00:00.000Z"),
        timeZone: "Europe/London"
    }
});

const systemMessage = request.messages[0].content;
assert.ok(systemMessage.includes("Reference timezone: Europe/London"));
assert.ok(systemMessage.includes("YYYY-MM-DDTHH:mm:ss"));
assert.ok(systemMessage.includes("Do not perform clock or calendar transformations"));
assert.ok(systemMessage.includes("Convert local time to UTC"));
assert.ok(systemMessage.includes("not a UTC instant"));
assert.ok(!systemMessage.includes("Current UTC time:"));
assert.ok(!systemMessage.includes("Current local time:"));
assert.ok(!systemMessage.includes("Resolve relative date and time expressions"));
assert.equal(request.messages[1].content, question);

const timeValueDescription = request.jsonSchema.properties.time.properties.value.description;
assert.ok(timeValueDescription.includes("timezone-naive ISO 8601 local datetime"));
assert.ok(timeValueDescription.includes("YYYY-MM-DDTHH:mm:ss"));
assert.ok(timeValueDescription.includes("not a UTC instant"));

console.log("PASS: C@7 preserves the v6 model/schema/examples/question-set controls while versioning the coordinated guidance, semantics and reference-context contract.");
console.log("PASS: C@7 sends only the IANA timezone, requests timezone-naive local wall time, and explicitly prohibits LLM clock/calendar/UTC transformations.");
