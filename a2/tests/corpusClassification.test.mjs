import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    CORPUS_CLASSES,
    validateCorpusClass,
    validateQuestionSetAsset
} from "../js/assets/questionCorpus.js";
import { resolveExperimentAssets } from "../js/assets/assetResolver.js";
import { createExecutionRecord } from "../js/llm/execution/executionRecord.js";
import { executionRecordToCypher } from "../js/llm/execution/executionRecordToCypher.js";

assert.deepEqual(CORPUS_CLASSES, ["core", "extended", "outlier"]);

for (const corpusClass of CORPUS_CLASSES) {
    assert.equal(validateCorpusClass(corpusClass), corpusClass);
}

for (const invalidClass of [undefined, null, "", "CORE", "unknown", 1]) {
    assert.throws(
        () => validateCorpusClass(invalidClass),
        /must be exactly one of: core, extended, outlier/
    );
}
console.log("PASS: corpusClass accepts only the three explicit classifications.");

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /<select id="corpus-class" required>/);
assert.match(html, /<option value="" selected>Select Class\.\.\.<\/option>/);
for (const corpusClass of CORPUS_CLASSES) {
    assert.match(html, new RegExp(`<option value="${corpusClass}">`));
}
assert.doesNotMatch(html, /<option value="(?:core|extended|outlier)" selected/);
console.log("PASS: interactive UI requires an explicit class and does not preselect one.");

const validQuestionSet = {
    id: "questions-fixture",
    version: 1,
    questions: [
        { corpusClass: "core" },
        { corpusClass: "extended" },
        { corpusClass: "outlier" }
    ]
};
assert.equal(validateQuestionSetAsset(validQuestionSet), validQuestionSet);
assert.equal(
    validateQuestionSetAsset({ id: "empty-fixture", version: 1, questions: [] }).questions.length,
    0
);

for (const questions of [
    [{ question: "Missing class" }],
    [{ corpusClass: "unsupported" }],
    [null],
    ["not-an-object"]
]) {
    assert.throws(
        () => validateQuestionSetAsset({ id: "invalid", version: 1, questions }),
        /Question-set entry/
    );
}
assert.throws(
    () => validateQuestionSetAsset({ id: "invalid", version: 1 }),
    /'questions' must be an array/
);
console.log("PASS: question-set validation rejects missing/invalid corpus classes and malformed entries.");

const resolvedValidQuestionSet = await resolveExperimentAssets(
    {
        id: "experiment-fixture",
        version: 1,
        assets: {
            questionSet: { id: "questions-fixture", version: 1 }
        }
    },
    {
        fetchImpl: async () => ({
            ok: true,
            status: 200,
            statusText: "OK",
            text: async () => JSON.stringify(validQuestionSet)
        })
    }
);
assert.equal(resolvedValidQuestionSet.assets.questionSet.questions.length, 3);

await assert.rejects(
    () => resolveExperimentAssets(
        {
            id: "experiment-fixture",
            version: 1,
            assets: {
                questionSet: { id: "questions-fixture", version: 1 }
            }
        },
        {
            fetchImpl: async () => ({
                ok: true,
                status: 200,
                statusText: "OK",
                text: async () => JSON.stringify({
                    id: "questions-fixture",
                    version: 1,
                    questions: [{ question: "No classification" }]
                })
            })
        }
    ),
    /corpusClass must be exactly one of/
);
console.log("PASS: experiment resolution validates the referenced question-set asset.");

const execution = {
    timestamps: {},
    transport: { success: false, error: "test failure", durationSeconds: 0.1 },
    response: null
};

const record = createExecutionRecord({
    configuration: { provider: { name: "ollama" } },
    execution,
    context: {
        question: "An explicitly classified question",
        mode: "reasoning",
        corpusClass: "outlier",
        questionSource: "question_asset",
        questionId: "Q-OUT-001",
        questionSet: { id: "journey-baseline", version: 3 }
    }
});

assert.equal(record.schemaVersion, 2);
assert.equal(record.context.corpusClass, "outlier");
assert.equal(record.context.questionSource, "question_asset");
assert.equal(record.context.questionId, "Q-OUT-001");
assert.deepEqual(record.context.questionSet, { id: "journey-baseline", version: 3 });
assert.equal(Object.isFrozen(record.context), true);

assert.throws(
    () => createExecutionRecord({
        configuration: {},
        execution,
        context: { question: "Unclassified question" }
    }),
    /context.corpusClass must be exactly one of/
);
console.log("PASS: execution records require and immutably retain question classification and identity.");

const cypher = await executionRecordToCypher(record);
assert.match(cypher, /corpusClass: "outlier"/);
assert.match(cypher, /questionSource: "question_asset"/);
assert.match(cypher, /questionId: "Q-OUT-001"/);
assert.match(cypher, /questionSetId: "journey-baseline"/);
assert.match(cypher, /questionSetVersion: 3/);
console.log("PASS: execution graph persistence writes class and question-set provenance onto Execution.");

await assert.rejects(
    () => executionRecordToCypher({
        identity: { executionId: "legacy-test" },
        context: { question: "Legacy unclassified question" },
        timestamps: {},
        configuration: {},
        transport: {},
        response: {}
    }),
    /context.corpusClass must be exactly one of/
);
console.log("PASS: graph writer does not silently classify unlabelled execution records.");
