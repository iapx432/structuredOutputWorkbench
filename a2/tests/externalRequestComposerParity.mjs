import assert from "node:assert/strict";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { composeExternalRequest } from "../js/interpretation/externalRequestComposer.js";
import { buildOllamaRequest } from "../js/llm/providers/ollama/ollamaRequest.js";
import { DEFAULT_PROVIDER_SETTINGS } from "../js/config/providerSettings.js";


const fetchFromProject = async url => {
    const filePath = fileURLToPath(url);
    const source = await fs.readFile(filePath, "utf8");

    return {
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () => source
    };
};


const resolvedExperiment = await loadAndResolveExperiment(
    { id: "journey-baseline", version: 1 },
    { fetchImpl: fetchFromProject }
);

const baselineUrl = new URL(
    "./fixtures/externalRequestParityBaseline.v1.json",
    import.meta.url
);
const baseline = JSON.parse(await fs.readFile(baselineUrl, "utf8"));

const expectedReferences = {
    experiment: { id: "journey-baseline", version: 1 },
    modelConfig: { id: "lfm3-1.7b", version: 1 },
    schema: { id: "journey-interpreter", version: 1 },
    guidance: { id: "journey-interpreter", version: 1 },
    semantics: { id: "journey-interpreter", version: 1 },
    examples: { id: "journey-interpreter", version: 1 },
    referenceContext: { id: "journey-interpreter", version: 1 },
    questionSet: { id: "journey-baseline", version: 1 }
};


const failures = [];
let comparisonCount = 0;
let scenarioCount = 0;
let schemaComparisonCount = 0;

const hash = value => crypto
    .createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");

function compare(label, actual, expected) {
    comparisonCount++;

    try {
        assert.equal(actual, expected);
    }
    catch (error) {
        failures.push(`${label}\n${error.message}`);
    }
}


for (const [referenceName, expected] of Object.entries(expectedReferences)) {
    const actual = resolvedExperiment.references[referenceName];

    try {
        assert.deepStrictEqual(
            actual && { id: actual.id, version: actual.version },
            expected
        );
        comparisonCount++;
    }
    catch (error) {
        comparisonCount++;
        failures.push(`Asset reference '${referenceName}'\n${error.message}`);
    }
}


const exampleQuestions = resolvedExperiment.assets.examples.examples.map(
    example => example.input
);

const questions = [
    ...exampleQuestions,
    "Drive to 5 Deel Street, Penley at 8am tomorrow.",
    "Find a route from Oxford to Cardiff next Friday afternoon.",
    "Find somewhere near Café René, 12 Rue de l'Église.\nI would prefer to avoid motorways.",
    "Schedule the journey from next Tuesday."
];

const runtimeContexts = [
    {
        id: "london-winter",
        value: {
            now: new Date("2026-01-15T12:34:56.000Z"),
            timeZone: "Europe/London"
        }
    },
    {
        id: "london-summer",
        value: {
            now: new Date("2026-07-15T12:34:56.000Z"),
            timeZone: "Europe/London"
        }
    },
    {
        id: "london-spring-transition",
        value: {
            now: new Date("2026-03-29T00:30:00.000Z"),
            timeZone: "Europe/London"
        }
    },
    {
        id: "london-autumn-transition",
        value: {
            now: new Date("2026-10-25T00:30:00.000Z"),
            timeZone: "Europe/London"
        }
    },
    {
        id: "new-york",
        value: {
            now: new Date("2026-11-20T12:34:56.000Z"),
            timeZone: "America/New_York"
        }
    },
    {
        id: "kathmandu",
        value: {
            now: new Date("2026-11-20T12:34:56.000Z"),
            timeZone: "Asia/Kathmandu"
        }
    },
    {
        id: "utc",
        value: {
            now: new Date("2026-11-20T12:34:56.000Z"),
            timeZone: "UTC"
        }
    },
    {
        id: "captured-context-override",
        value: {
            now: new Date("2026-08-02T15:00:00.000Z"),
            timeZone: "Asia/Tokyo",
            values: {
                currentUtcTime: "2026-08-02T15:00:00.000Z",
                timeZone: "Europe/London",
                currentLocalTime: "Sunday, 2 August 2026 at 16:00:00 BST"
            }
        }
    }
];

const modes = ["reasoning", "instructions", "semantics", "schema"];

for (const question of questions) {
    for (const contextCase of runtimeContexts) {
        for (const mode of modes) {
            scenarioCount++;

            const caseId = `${mode}::${contextCase.id}::${hash(question).slice(0, 16)}`;
            const expected = baseline.cases[caseId];

            if (!expected) {
                failures.push(`Missing captured baseline case: ${caseId}`);
                comparisonCount += 3;
                continue;
            }

            const composedRequest = composeExternalRequest({
                resolvedExperiment,
                userQuestion: question,
                mode,
                runtimeContext: contextCase.value
            });

            const providerRequest = buildOllamaRequest({
                composedRequest,
                url: DEFAULT_PROVIDER_SETTINGS.providers.llm.url
            });

            const label = `${mode} | ${contextCase.id} | ${JSON.stringify(question)}`;

            compare(
                `${label}: messages baseline`,
                hash(composedRequest.messages),
                expected.messagesSha256
            );

            compare(
                `${label}: Ollama request baseline`,
                hash(providerRequest),
                expected.ollamaRequestSha256
            );

            compare(
                `${label}: output constraint baseline`,
                hash(mode === "schema" ? composedRequest.jsonSchema : null),
                expected.jsonSchemaSha256
            );

            if (mode === "schema") {
                schemaComparisonCount++;
            }
        }
    }
}


if (scenarioCount !== baseline.expectedScenarioCount) {
    failures.push(
        `Scenario count mismatch: generated ${scenarioCount}, baseline expects ${baseline.expectedScenarioCount}.`
    );
}

if (failures.length) {
    console.error(
        `FAIL: ${failures.length} parity regression(s) failed out of ${comparisonCount}.\n\n` +
        failures.join("\n\n")
    );
    process.exitCode = 1;
}
else {
    console.log(
        `PASS: exact experiment asset identities resolved (${Object.keys(expectedReferences).length} references).`
    );
    console.log(
        `PASS: messages and complete Ollama requests match the captured pre-retirement baseline across ${scenarioCount} scenarios ` +
        `(${questions.length} questions x ${runtimeContexts.length} runtime contexts x ${modes.length} modes).`
    );
    console.log(
        `PASS: generated JSON Schema matches the captured baseline in ${schemaComparisonCount} schema-mode scenarios.`
    );
    console.log(
        `PASS: ${comparisonCount} deterministic comparisons completed without an LLM call.`
    );
}
