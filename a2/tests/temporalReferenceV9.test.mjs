import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { EXPERIMENT_CATALOGUE } from "../js/assets/experimentCatalogue.js";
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

const [d8, e9] = await Promise.all([resolve(8), resolve(9)]);

assert.equal(e9.experiment.id, "guidance-isolation");
assert.equal(e9.experiment.version, 9);
assert.equal(e9.experiment.name, "Guidance isolation E — reference-clock-assisted relative temporal interpretation");
assert.ok(EXPERIMENT_CATALOGUE.some(item => item.id === "guidance-isolation" && item.version === 9));

assert.equal(e9.references.modelConfig.version, 4);
assert.equal(e9.references.schema.version, 3);
assert.equal(e9.references.guidance.version, 5);
assert.equal(e9.references.semantics.version, 5);
assert.equal(e9.references.examples.version, 3);
assert.equal(e9.references.referenceContext.version, 3);
assert.deepEqual(e9.references.questionSet, {
    assetType: "questionSet",
    id: "test-questions",
    version: 1,
    fileName: "test-questions.v1.questions.json",
    url: e9.references.questionSet.url
});

// The D@8 snapshot remains the text-bounded baseline; E@9 changes temporal handling.
assert.equal(d8.references.referenceContext.version, 2);
assert.equal(d8.references.guidance.version, 4);
assert.equal(d8.references.semantics.version, 4);
assert.equal(d8.references.examples.version, 2);
assert.deepEqual(
    d8.assets.referenceContext.properties.map(property => property.id),
    ["timeZone"],
    "D@8 must remain unchanged and timezone-only"
);

const referenceContext = e9.assets.referenceContext;
assert.deepEqual(
    referenceContext.properties.map(property => property.id),
    ["currentUtcTime", "timeZone", "currentLocalTime"]
);
assert.deepEqual(
    referenceContext.properties.find(property => property.id === "currentLocalTime").dependsOn,
    ["currentUtcTime", "timeZone"]
);

const fixedNow = new Date("2026-12-11T09:22:00.000Z");
const values = resolveReferenceContextValues(referenceContext, {
    now: fixedNow,
    timeZone: "Europe/London"
});

const expectedLocal = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "long",
    timeZone: "Europe/London"
}).format(fixedNow);

assert.equal(values.currentUtcTime, "2026-12-11T09:22:00.000Z");
assert.equal(values.timeZone, "Europe/London");
assert.equal(values.currentLocalTime, expectedLocal);
assert.match(values.currentLocalTime, /09:22:00/);

const questionSet = e9.assets.questionSet;
assert.equal(questionSet.id, "test-questions");
assert.equal(questionSet.version, 1);
assert.equal(questionSet.name, "TestQuestions");
assert.equal(questionSet.questions.length, 4);
assert.deepEqual(questionSet.questions.map(item => item.question), [
    "I want to travel to Welwyn Garden City with my friend James in 20 minutes time.",
    "Arrange a visit to the Oxford Hospital next Friday.",
    "Arrange a visit to the Fire Station in London on Saturday this week.",
    "Plan a trip to the A&E Department in Manchester Railway Station in two hours time."
]);
assert.ok(questionSet.questions.every(item => item.corpusClass === "core"));

const composed = composeExternalRequest({
    resolvedExperiment: e9,
    userQuestion: questionSet.questions[0].question,
    mode: "schema",
    runtimeContext: { now: fixedNow, timeZone: "Europe/London", values }
});
const systemMessage = composed.messages.find(message => message.role === "system").content;
assert.ok(systemMessage.includes(`Current UTC time (reference instant): ${values.currentUtcTime}`));
assert.ok(systemMessage.includes(`Reference timezone: ${values.timeZone}`));
assert.ok(systemMessage.includes(`Current local time: ${values.currentLocalTime}`));
assert.match(systemMessage, /Use currentLocalTime as the reference for interpreting relative date and time expressions/i);
assert.match(systemMessage, /in 20 minutes/i);
assert.match(systemMessage, /Do not convert local time to UTC/i);
assert.match(systemMessage, /Do not invent a clock time/i);
assert.ok(!systemMessage.includes("the application deliberately does not supply a current date or time"));

const guidance = e9.assets.guidance;
const semantics = e9.assets.semantics;
assert.match(guidance, /reference-clock snapshot/i);
assert.match(guidance, /resolve relative expressions into/i);
assert.match(semantics.interpretationGuidance.join("\n"), /relative durations.*currentLocalTime/i);
assert.match(semantics.interpretationGuidance.join("\n"), /Do not convert local time to UTC/i);
assert.match(semantics.propertyMeanings.find(item => item.property === "locationType").description, /explicitly stated/i);

// The stale relative-time wording that encoded 'tomorrow => incomplete' is
// absent from examples v3; the location demonstrations remain, and D@8 retains v2 unchanged.
assert.ok(e9.assets.examples.examples.every(example => !/tomorrow/i.test(example.input)));
assert.equal(d8.assets.examples.version, 2);
assert.ok(d8.assets.examples.examples.some(example => /tomorrow/i.test(example.input)));

console.log("PASS: E@9 resolves reference-context v3 with currentUtcTime, IANA timeZone and currentLocalTime from one frozen runtime instant.");
console.log("PASS: E@9 composes the restored clock into the prompt while prohibiting UTC/offset/DST conversion and retaining D@8 location-type semantics.");
console.log("PASS: TestQuestions v1 contains all four user-supplied questions and is referenced by E@9; D@8 assets remain unchanged.");
