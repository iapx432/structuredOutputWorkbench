import assert from "node:assert/strict";

import { canonicalJson, sha256Hex } from "../js/analysis/persistenceFirst/domain/identity.js";
import {
    LIST_ANALYSIS_SCHEMAS_CYPHER,
    LOAD_SCHEMA_EXECUTIONS_CYPHER,
    loadAvailableSchemas,
    loadSchemaExecutions,
    LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER,
    loadCurrentIssueSynthesis,
    LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER,
    LOAD_PERSISTENCE_FIRST_GROUPS_FOR_ANALYSIS_RUN_CYPHER,
    loadLatestPersistenceFirstGroupRows,
    loadPersistenceFirstGroupRowsForAnalysisRun,
    VALIDATION_FAILURE_COMPARISON_READ_MODEL,
    LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER,
    loadValidationFailureComparisonRows
} from "../js/analysis/analysisRepository.js";


const calls = [];
const fakeReadQuery = async (cypher, parameters) => {
    calls.push({ cypher, parameters });
    return { records: [{ schemaId: "schema-1" }] };
};

const experiment = { id: "journey-baseline", version: 4, assets: { schema: { id: "journey-interpreter", version: 2 } } };
const schemaHash = await sha256Hex(canonicalJson(experiment.assets.schema));
const schemas = await loadAvailableSchemas(fakeReadQuery, experiment);
assert.deepEqual(schemas, [{ schemaId: "schema-1" }]);
assert.equal(calls[0].cypher, LIST_ANALYSIS_SCHEMAS_CYPHER);
assert.deepEqual(calls[0].parameters, { experimentId: experiment.id, experimentVersion: experiment.version, schemaHash });

const executions = await loadSchemaExecutions(fakeReadQuery, experiment);
assert.deepEqual(executions, [{ schemaId: "schema-1" }]);
assert.equal(calls[1].cypher, LOAD_SCHEMA_EXECUTIONS_CYPHER);
assert.deepEqual(calls[1].parameters, { experimentId: experiment.id, experimentVersion: experiment.version, schemaHash });

const synthesisRows = await loadCurrentIssueSynthesis(fakeReadQuery, "schema-1");
assert.deepEqual(synthesisRows, [{ schemaId: "schema-1" }]);
assert.equal(calls[2].cypher, LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER);
assert.deepEqual(calls[2].parameters, { schemaId: "schema-1" });
assert.match(LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER, /HAS_CURRENT_ISSUE_SYNTHESIS/);
assert.match(LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER, /SUPPORTED_BY/);
assert.match(LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER, /CLASSIFIES_PATTERN/);
assert.match(LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER, /SynthesisPatternOutcome/);
assert.match(LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER, /patternOutcomes AS patternOutcomes/);

await assert.rejects(
    () => loadSchemaExecutions(fakeReadQuery, { id: "", version: 4, assets: { schema: { version: 2 } } }),
    /experiment identity and resolved schema asset are required/
);

assert.match(LIST_ANALYSIS_SCHEMAS_CYPHER, /USES_SCHEMA/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /normalisedResultJson/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /execution\.experimentId = \$experimentId/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /execution\.experimentVersion\) = \$experimentVersion/);
assert.match(LIST_ANALYSIS_SCHEMAS_CYPHER, /execution\.experimentId = \$experimentId/);
assert.match(LIST_ANALYSIS_SCHEMAS_CYPHER, /schema\.hash = \$schemaHash/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /schema\.hash = \$schemaHash/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /HAS_VALIDATION/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /HAS_FINDING/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /thinkingContent/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /systemMessageContent/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /staticGuidance\.sourceAssetsJson AS staticSourceAssetsJson/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /USES_MODEL/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /CALL \{\s+WITH execution/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /executionModelConfig\.parametersJson AS executionModelParametersJson/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /recommendationText: finding\.recommendationText/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /FindingAnalysisAssessment/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /Finding\)/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /\[identifies:IDENTIFIES\]/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /confidence: identifies\.confidence/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /analysisThinkingMode: assessment\.analysisThinkingMode/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /HAS_ASSESSMENT/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /HAS_FINDINGS_ASSESSMENT/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /findingsAnalysisRunId: assessmentRun\.analysisRunId/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /experimentId: assessmentRun\.experimentId/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /assetReferencesJson: assessmentScope\.assetReferencesJson/);
assert.match(LOAD_SCHEMA_EXECUTIONS_CYPHER, /executionIdsJson: assessmentScope\.executionIdsJson/);
assert.doesNotMatch(LOAD_SCHEMA_EXECUTIONS_CYPHER, /:Assessment\b|:Issue\b|:Correction\b|SUGGESTS/);
await assert.rejects(() => loadCurrentIssueSynthesis(fakeReadQuery, ""), /schemaId is required/);

const persistenceFirstRows = await loadLatestPersistenceFirstGroupRows(fakeReadQuery, experiment);
assert.deepEqual(persistenceFirstRows, [{ schemaId: "schema-1" }]);
assert.equal(calls[3].cypher, LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER);
assert.deepEqual(calls[3].parameters, { experimentId: experiment.id, experimentVersion: experiment.version, executionIdsJson: null });
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /HAS_SCOPE/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /MATCH \(run:AnalysisRun \{ experimentId: \$experimentId, experimentVersion: \$experimentVersion \}\)/);
assert.doesNotMatch(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /MATCH \(run:AnalysisRun\)[\s\S]*WHERE[^`]*\$analysisRunId/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /scope\.experimentId = run\.experimentId/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /scope\.executionIdsJson = \$executionIdsJson/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /HAS_GROUPING_RUN/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /PRODUCES_GROUPING_RESULT/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /HAS_ISSUE_GROUP/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /HAS_MEMBERSHIP/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /INCLUDES_CANDIDATE/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /PROPOSES_INTERVENTION/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /INCLUDES_FINDING/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /HAS_PATTERN_OUTCOME/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /run\.analysisType = "INTERVENTION_ANALYSIS"/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /OPTIONAL MATCH \(run\)-\[:HAS_GROUPING_RUN\]/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /HAS_FINDING_BATCH[\s\S]*HAS_REQUEST[\s\S]*HAS_EXECUTION_ATTEMPT/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /attempt\.isValidationFailure = true/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /INCLUDES_PATTERN_SNAPSHOT/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /validationFailureEvents/);
assert.match(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /runCandidates/);
assert.doesNotMatch(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, /IssueSynthesis|UnderlyingIssue|SUPPORTED_BY/);
await assert.rejects(() => loadLatestPersistenceFirstGroupRows(fakeReadQuery, { id: "", version: 4 }), /experiment identity is required/);

const scopedRows = await loadLatestPersistenceFirstGroupRows(fakeReadQuery, experiment, [
    { executionId: "execution-b" },
    { executionId: "execution-a" }
]);
assert.deepEqual(scopedRows, [{ schemaId: "schema-1" }]);
assert.deepEqual(calls[4].parameters, {
    experimentId: experiment.id,
    experimentVersion: experiment.version,
    executionIdsJson: '["execution-a","execution-b"]'
});

const explicitRunRows = await loadPersistenceFirstGroupRowsForAnalysisRun(fakeReadQuery, "analysis-run-historical");
assert.deepEqual(explicitRunRows, [{ schemaId: "schema-1" }]);
assert.deepEqual(calls[5].parameters, { analysisRunId: "analysis-run-historical" });
assert.equal(calls[5].cypher, LOAD_PERSISTENCE_FIRST_GROUPS_FOR_ANALYSIS_RUN_CYPHER);
assert.match(LOAD_PERSISTENCE_FIRST_GROUPS_FOR_ANALYSIS_RUN_CYPHER, /MATCH \(run:AnalysisRun \{ analysisRunId: \$analysisRunId \}\)/);
await assert.rejects(() => loadPersistenceFirstGroupRowsForAnalysisRun(fakeReadQuery, ""), /analysisRunId is required/);

assert.equal(VALIDATION_FAILURE_COMPARISON_READ_MODEL.id, "validation-failure.comparison");
assert.equal(VALIDATION_FAILURE_COMPARISON_READ_MODEL.version, 1);
assert.deepEqual(VALIDATION_FAILURE_COMPARISON_READ_MODEL.resultGrain, [
    "experimentId", "experimentVersion", "analysisRunId", "stage", "validationCode", "provider", "modelTag", "modelConfigId"
]);
assert.equal(VALIDATION_FAILURE_COMPARISON_READ_MODEL.measures.requestCount.additive, false);
const comparisonResult = await loadValidationFailureComparisonRows(fakeReadQuery, [
    { id: "guidance-isolation", version: 6 },
    { id: "guidance-isolation", version: 5 }
], { stage: "pattern_association", validationCode: "INVALID_EVIDENCE_REFERENCE", provider: "ollama", modelTag: "qwen3.5:4b" }, { skip: 20, limit: 50 });
assert.deepEqual(comparisonResult.records, [{ schemaId: "schema-1" }]);
assert.deepEqual(comparisonResult.readModel, {
    id: "validation-failure.comparison",
    version: 1,
    resultGrain: VALIDATION_FAILURE_COMPARISON_READ_MODEL.resultGrain
});
assert.deepEqual(comparisonResult.paging, { skip: 20, limit: 50, hasMore: false });
assert.equal(calls[6].cypher, LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER);
assert.deepEqual(calls[6].parameters, {
    experimentScopes: [
        { id: "guidance-isolation", version: 5 },
        { id: "guidance-isolation", version: 6 }
    ],
    stage: "pattern_association",
    validationCode: "INVALID_EVIDENCE_REFERENCE",
    providerFilter: "ollama",
    modelTagFilter: "qwen3.5:4b",
    skip: 20,
    limitPlusOne: 51
});
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /UNWIND \$experimentScopes AS selected/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /experimentId: selected\.id,[\s\S]*experimentVersion: selected\.version/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /attempt\.isValidationFailure = true/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /count\(DISTINCT attempt\.llmExecutionAttemptId\) AS failedAttemptCount/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /count\(DISTINCT request\.findingBatchRequestId\) AS requestCount/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /laterAttempt\.stage = attempt\.stage/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /laterAttempt\.status = "SUCCEEDED"/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /run\.analysisRunId AS analysisRunId/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /ORDER BY analysisRunCreatedAt DESC[\s\S]*analysisRunId ASC/);
// Neo4j's JS driver binds ordinary JavaScript numbers as FLOAT; SKIP/LIMIT
// must therefore cast validated paging parameters to INTEGER expressions.
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /SKIP toInteger\(\$skip\)/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /LIMIT toInteger\(\$limitPlusOne\)/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /modelConfigId/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /modelConfig\.parametersJson AS modelConfigParametersJson/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /modelConfig\.optionsJson AS modelConfigOptionsJson/);
assert.match(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, /modelConfig\.contextSize AS modelConfigContextSize/);
await assert.rejects(() => loadValidationFailureComparisonRows(fakeReadQuery, []), /Select at least one Experiment version/);
await assert.rejects(() => loadValidationFailureComparisonRows(fakeReadQuery, [
    { id: "guidance-isolation", version: 6 }, { id: "guidance-isolation", version: 6 }
]), /Duplicate Experiment comparison scope/);
await assert.rejects(() => loadValidationFailureComparisonRows(fakeReadQuery, [
    { id: "guidance-isolation", version: 6 }
], {}, { limit: 251 }), /page size/);
await assert.rejects(() => loadValidationFailureComparisonRows(fakeReadQuery, [
    { id: "guidance-isolation", version: 6 }
], { modelTag: "x".repeat(129) }), /128 characters or fewer/);
console.log("PASS: analysis repository uses scoped, read-only data queries and validates inputs.");
