import assert from "node:assert/strict";
import {
    ANALYSIS_PURPOSES,
    buildExtendedQuestionOptions,
    countClasses,
    resolveCorpusPopulation
} from "../js/analysis/corpusPopulation.js";
import { canonicalJson } from "../js/analysis/persistenceFirst/domain/identity.js";

const rows = [
    { executionId: "core-1", corpusClass: "core", question: "Core A" },
    { executionId: "core-2", corpusClass: "core", question: "Core A" },
    { executionId: "extended-a-1", corpusClass: "extended", questionId: "EXT-A", questionSetId: "questions", questionSetVersion: 2, question: "Extended A" },
    { executionId: "extended-a-2", corpusClass: "extended", questionId: "EXT-A", questionSetId: "questions", questionSetVersion: 2, question: "Extended A" },
    { executionId: "extended-b-1", corpusClass: "extended", questionId: "EXT-B", questionSetId: "questions", questionSetVersion: 2, question: "Extended B" },
    { executionId: "outlier-1", corpusClass: "outlier", question: "Outlier A" },
    { executionId: "legacy-1", corpusClass: null, question: "Historical unclassified" }
];

assert.deepEqual(countClasses(rows), { core: 2, extended: 3, outlier: 1, unclassified: 1 });

const extendedOptions = buildExtendedQuestionOptions(rows);
assert.equal(extendedOptions.length, 2);
assert.deepEqual(extendedOptions.find(option => option.questionId === "EXT-A").executionIds, ["extended-a-1", "extended-a-2"]);

const noPurpose = resolveCorpusPopulation(rows, {});
assert.equal(noPurpose.purpose, null);
assert.deepEqual(noPurpose.executionRows, []);
assert.equal(noPurpose.excludedCount, rows.length);

const assetCoreOnly = resolveCorpusPopulation(rows, { purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT });
assert.deepEqual(assetCoreOnly.executionRows.map(row => row.executionId), ["core-1", "core-2"]);
assert.deepEqual(assetCoreOnly.includedCorpusClasses, ["core"]);
assert.equal(assetCoreOnly.excludedCount, 5);
assert.equal(assetCoreOnly.scopeCriteria.selectionRule, "ALL_CORE_EXECUTIONS_PLUS_SELECTED_EXTENDED_QUESTIONS");
assert.equal(assetCoreOnly.canRun, true);

const extendedOnlyRows = rows.filter(row => row.corpusClass === "extended");
const noCoreAssetDevelopment = resolveCorpusPopulation(extendedOnlyRows, {
    purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT,
    selectedExtendedQuestionKeys: buildExtendedQuestionOptions(extendedOnlyRows).map(option => option.questionKey)
});
assert.equal(noCoreAssetDevelopment.canRun, false);
assert.deepEqual(noCoreAssetDevelopment.executionRows, []);
assert.match(noCoreAssetDevelopment.blockingReason, /at least one Core execution/);

const selectedExtendedKey = extendedOptions.find(option => option.questionId === "EXT-A").questionKey;
const assetWithExtended = resolveCorpusPopulation(rows, {
    purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT,
    selectedExtendedQuestionKeys: [selectedExtendedKey]
});
assert.deepEqual(assetWithExtended.executionRows.map(row => row.executionId), [
    "core-1", "core-2", "extended-a-1", "extended-a-2"
]);
assert.deepEqual(assetWithExtended.includedCorpusClasses, ["core", "extended"]);
assert.deepEqual(assetWithExtended.scopeCriteria.selectedExecutionIds, [
    "core-1", "core-2", "extended-a-1", "extended-a-2"
]);
assert.deepEqual(assetWithExtended.scopeCriteria.selectedExtendedQuestionKeys, [selectedExtendedKey]);
assert.equal(assetWithExtended.excludedCount, 3);

const resilience = resolveCorpusPopulation(rows, {
    purpose: ANALYSIS_PURPOSES.RESILIENCE_TEST,
    selectedExtendedQuestionKeys: [selectedExtendedKey]
});
assert.deepEqual(resilience.executionRows.map(row => row.executionId), ["outlier-1"]);
assert.deepEqual(resilience.includedCorpusClasses, ["outlier"]);
assert.deepEqual(resilience.selectedExtendedQuestionKeys, []);
assert.equal(resilience.scopeCriteria.selectionRule, "ALL_OUTLIER_EXECUTIONS_IN_SELECTED_SCHEMA");

assert.throws(() => resolveCorpusPopulation(rows, {
    purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT,
    selectedExtendedQuestionKeys: ["unknown-key"]
}), /no longer available/);
assert.throws(() => resolveCorpusPopulation(rows, {
    purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT,
    selectedExtendedQuestionKeys: "not-an-array"
}), /must be an array/);
assert.throws(() => resolveCorpusPopulation([
    ...rows,
    { executionId: "core-1", corpusClass: "core" }
], { purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT }), /duplicate execution IDs/);

// Neo4j returns integer properties as driver Integer wrappers. Those wrappers
// must be converted before question-set provenance enters a canonical scope.
const neo4jIntegerPrototype = {
    toNumber() { return 3; },
    toString() { return "3"; }
};
const neo4jQuestionSetVersion = Object.assign(
    Object.create(neo4jIntegerPrototype),
    { low: 3, high: 0 }
);
const driverRows = [
    { executionId: "driver-core", corpusClass: "core", question: "Core" },
    {
        executionId: "driver-extended",
        corpusClass: "extended",
        questionId: "EXT-DRIVER",
        questionSetId: "driver-set",
        questionSetVersion: neo4jQuestionSetVersion,
        question: "Extended driver integer"
    }
];
const driverOptions = buildExtendedQuestionOptions(driverRows);
assert.equal(driverOptions[0].questionSetVersion, 3);
assert.equal(typeof driverOptions[0].questionSetVersion, "number");
const driverPopulation = resolveCorpusPopulation(driverRows, {
    purpose: ANALYSIS_PURPOSES.ASSET_DEVELOPMENT,
    selectedExtendedQuestionKeys: [driverOptions[0].questionKey]
});
assert.equal(driverPopulation.scopeCriteria.questionSetReferences[0].version, 3);
assert.equal(typeof driverPopulation.scopeCriteria.questionSetReferences[0].version, "number");
assert.doesNotThrow(() => canonicalJson(driverPopulation.scopeCriteria));

console.log("PASS: corpus population selection isolates populations, freezes execution identity and converts Neo4j integer provenance to canonical native values.");
