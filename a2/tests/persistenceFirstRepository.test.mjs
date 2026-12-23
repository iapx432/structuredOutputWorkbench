import assert from "node:assert/strict";
import {
    CREATE_ANALYSIS_RUN_CYPHER,
    PERSIST_FINDING_PATTERN_SET_CYPHER,
    PERSIST_FINDING_BATCH_REQUEST_CYPHER,
    PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER,
    PERSIST_FINDING_BATCH_RESULT_CYPHER,
    UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER,
    PERSIST_CANDIDATE_RECORDS_CYPHER,
    PERSIST_COMPARISON_SCOPE_CYPHER,
    PERSIST_ASSESSMENT_REQUEST_CYPHER,
    PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER,
    PERSIST_LLM_EXECUTION_ATTEMPT_CYPHER,
    UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER,
    PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER,
    PERSIST_GROUPING_RESULT_CYPHER,
    PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER,
    PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER,
    UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER,
    UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER,
    UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER,
    UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER,
    createAnalysisGraphRepository
} from "../js/analysis/persistenceFirst/persistence/analysisGraphRepository.js";
import { createAnalysisRunContext } from "../js/analysis/persistenceFirst/domain/analysisRun.js";
import { buildFindingPatternSet } from "../js/analysis/persistenceFirst/domain/patterns/findingPatterns.js";
import { createCandidatesFromFindingBatchResult } from "../js/analysis/persistenceFirst/domain/candidates/candidateFactory.js";
import { buildExhaustiveCandidateComparisonPairs, createComparisonScope } from "../js/analysis/persistenceFirst/domain/relationships/relationshipSubjects.js";
import {
    createAssessmentCampaign,
    createAssessmentRequest,
    createJudgementLogicVersion,
    createEvidenceSnapshot,
    createRelationshipAssessment
} from "../js/analysis/persistenceFirst/domain/assessment/relationshipAssessment.js";


// Simulate the integer values returned by the Neo4j JavaScript driver. The
// repository must normalise these before comparing them with JS array lengths.
const neo4jInteger = value => ({
    low: value,
    high: 0,
    toNumber: () => value,
    toString: () => String(value)
});

// Every variable used after the snapshot collection must survive the WITH
// projection. In particular, the batch request query later links the request
// to both ModelConfig and Model.
assert.match(
    PERSIST_FINDING_BATCH_REQUEST_CYPHER,
    /WITH run,\s*modelConfig,\s*model,\s*collect\(snapshot\) AS snapshots/
);

// A failed validation attempt may be followed by one separately persisted recovery attempt.
assert.match(PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER, /request\.status IN \["PENDING", "IN_PROGRESS", "FAILED", "RESPONSE_RECEIVED"\]/,
    "A failed first attempt must not prevent a bounded recovery attempt from attaching to the same request.");

// Group assignment must bind the already-created IssueGroup node. MERGE on the
// whole disposition-to-anonymous-node path can try to create a duplicate node
// with the same constrained issueGroupId.
assert.match(
    PERSIST_GROUPING_RESULT_CYPHER,
    /OPTIONAL MATCH \(group:IssueGroup \{\s*issueGroupId: row\.issueGroupId,\s*groupingRunId: groupingRun\.groupingRunId\s*\}\)/
);
assert.match(PERSIST_GROUPING_RESULT_CYPHER, /MERGE \(disposition\)-\[:ASSIGNS_TO_GROUP\]->\(group\)/);
assert.doesNotMatch(PERSIST_GROUPING_RESULT_CYPHER, /ASSIGNS_TO_GROUP\]->\(:IssueGroup/);
assert.match(PERSIST_GROUPING_RESULT_CYPHER, /count\(group\) AS groupAssignmentCount/);

const experiment = { id: "journey-baseline", version: 4, references: { schema: { id: "journey-interpreter", version: 2 } } };
const schema = {
    schemaId: "schema-test",
    name: "Test schema",
    version: 1,
    definitionJson: '{"type":"object"}'
};
const rows = [{
    experimentId: experiment.id,
    experimentVersion: experiment.version,
    assetReferencesJson: JSON.stringify(experiment.references),
    schemaId: schema.schemaId,
    executionId: "execution-1",
    analysisRecords: [{ finding: {
        findingId: "finding-1",
        category: "structural",
        targetAssetType: "schema",
        disposition: "change",
        priority: "high",
        title: "Missing member",
        description: "A required member is not represented.",
        recommendationTitle: "Add member",
        recommendationText: "Define the missing member.",
        affectedPropertyPathsJson: "[]",
        relatedOutcomeIdsJson: "[]",
        confidence: 0.9
    } }]
}];

const context = await createAnalysisRunContext({ experiment, schema, executionRows: rows });
const patternSet = await buildFindingPatternSet({
    analysisRunId: context.analysisRun.analysisRunId,
    schemaId: schema.schemaId,
    executionRows: rows
});

const calls = [];
const repository = createAnalysisGraphRepository({
    executeReadQuery: async (cypher, parameters) => {
        calls.push({ mode: "read", cypher, parameters });
        return { records: [{ schemaName: "structured-output-analysis", schemaVersion: "1.2.0", targetDatabase: "neo4j" }] };
    },
    executeQuery: async (cypher, parameters) => {
        calls.push({ mode: "write", cypher, parameters });
        if (cypher === CREATE_ANALYSIS_RUN_CYPHER) {
            return { records: [{
                analysisRunId: context.analysisRun.analysisRunId,
                analysisScopeId: context.analysisScope.analysisScopeId,
                inputSnapshotId: context.inputSnapshot.inputSnapshotId,
                matchedExecutionCount: neo4jInteger(1),
                linkedExecutionCount: neo4jInteger(1)
            }] };
        }
        if (cypher === PERSIST_FINDING_PATTERN_SET_CYPHER) {
            return { records: [{
                analysisRunId: context.analysisRun.analysisRunId,
                findingPatternSetId: parameters.patternSet.findingPatternSetId,
                logicalPatternCount: neo4jInteger(parameters.snapshotRows.length),
                snapshotCount: neo4jInteger(parameters.snapshotRows.length),
                findingOccurrenceCount: neo4jInteger(parameters.snapshotRows.reduce((sum, row) => sum + row.snapshot.occurrenceCount, 0))
            }] };
        }
        if (cypher === PERSIST_FINDING_BATCH_RESULT_CYPHER) {
            return { records: [{ findingBatchResultId: "batch-result-1", findingBatchRequestId: "batch-request-1", findingBatchId: "batch-1" }] };
        }
        if (cypher === PERSIST_CANDIDATE_RECORDS_CYPHER) {
            return { records: [{ findingBatchResultId: "batch-result-1", patternAssessmentCount: neo4jInteger(parameters.patternAssessmentRows.length), candidateCount: neo4jInteger(2), patternAssociationCount: neo4jInteger(2), categoryAssignmentCount: neo4jInteger(2), categorySourceSnapshotCount: neo4jInteger(2), interventionProposalCount: neo4jInteger(1) }] };
        }
        if (cypher === PERSIST_COMPARISON_SCOPE_CYPHER) {
            return { records: [{ comparisonScopeId: "comparison-scope-1", includedCandidateCount: neo4jInteger(2), pairSelectionCount: neo4jInteger(1) }] };
        }
        if (cypher === PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER) {
            return { records: [{
                judgementLogicVersionId: parameters.judgementLogicVersion.judgementLogicVersionId,
                contentHash: parameters.judgementLogicVersion.contentHash,
                version: parameters.judgementLogicVersion.version
            }] };
        }
        if (cypher === PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER) {
            return { records: [{
                patternClassificationRequestId: parameters.request.patternClassificationRequestId,
                findingPatternSnapshotId: parameters.request.findingPatternSnapshotId
            }] };
        }
        if (cypher === PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER) {
            return { records: [{
                patternClassificationRequestId: parameters.patternClassificationRequestId,
                llmExecutionAttemptId: parameters.attempt.llmExecutionAttemptId
            }] };
        }
        if (cypher === UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER) {
            return { records: [{ patternClassificationRequestId: parameters.patternClassificationRequestId, status: parameters.status }] };
        }
        if (cypher === UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER) {
            return { records: [{ assessmentRequestId: parameters.assessmentRequestId, status: parameters.status }] };
        }
        if (cypher === UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER) {
            return { records: [{ findingBatchRequestId: parameters.findingBatchRequestId, status: parameters.status }] };
        }
        if (cypher === UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER) {
            return { records: [{
                llmExecutionAttemptId: parameters.llmExecutionAttemptId,
                status: parameters.status,
                patternClassificationRequestId: "pattern-classification-request-1"
            }] };
        }
        if (cypher === PERSIST_ASSESSMENT_REQUEST_CYPHER) {
            return { records: [{
                assessmentCampaignId: parameters.campaign.assessmentCampaignId,
                assessmentRequestId: parameters.request.assessmentRequestId,
                relationshipSubjectId: parameters.request.relationshipSubjectId,
                evidenceSnapshotId: parameters.evidenceSnapshot.evidenceSnapshotId
            }] };
        }
        if (cypher === PERSIST_LLM_EXECUTION_ATTEMPT_CYPHER) {
            return { records: [{ assessmentRequestId: parameters.assessmentRequestId, llmExecutionAttemptId: parameters.attempt.llmExecutionAttemptId }] };
        }
        if (cypher === UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER) {
            return { records: [{ llmExecutionAttemptId: parameters.llmExecutionAttemptId, status: parameters.status }] };
        }
        if (cypher === PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER) {
            return { records: [{ relationshipAssessmentId: parameters.assessment.relationshipAssessmentId, assessmentRequestId: parameters.assessment.assessmentRequestId, executionAttemptCount: neo4jInteger(parameters.llmExecutionAttemptIds.length) }] };
        }
        return { records: [{ analysisRunId: context.analysisRun.analysisRunId, status: "RUNNING" }] };
    }
});

const schemaResult = await repository.verifyGraphSchema();
assert.equal(schemaResult.targetDatabase, "neo4j");
const runResult = await repository.createAnalysisRun({
    experimentId: experiment.id,
    experimentVersion: experiment.version,
    schemaId: schema.schemaId,
    executionIds: context.executionIds,
    analysisRun: context.analysisRun,
    analysisScope: context.analysisScope,
    inputSnapshot: context.inputSnapshot
});
assert.equal(runResult.matchedExecutionCount, 1);
const createRunCall = calls.find(call => call.mode === "write" && call.cypher === CREATE_ANALYSIS_RUN_CYPHER);
assert.equal(createRunCall.parameters.experimentId, experiment.id);
assert.equal(createRunCall.parameters.experimentVersion, experiment.version);
assert.equal(createRunCall.parameters.analysisRun.experimentHash, context.analysisRun.experimentHash);

await assert.rejects(() => repository.updateFindingBatchLLMExecutionAttempt({
    llmExecutionAttemptId: "attempt-invalid-event",
    status: "FAILED",
    requestStatus: "FAILED",
    isValidationFailure: true,
    validationFailureEventId: "different-id",
    validationFailureCode: "INVALID_EVIDENCE_REFERENCE",
    validationFailureDetailsJson: "{}"
}), /must identify its failed LLMExecutionAttempt/,
"Validation failure events must use the failed attempt ID as their stable event identity.");

await repository.updateFindingBatchLLMExecutionAttempt({
    llmExecutionAttemptId: "attempt-validation-event-1",
    status: "FAILED",
    requestStatus: "FAILED",
    completedAt: "2026-12-10T02:10:08.558Z",
    errorCategory: "CANDIDATE_WITHOUT_DIRECT_SUPPORT",
    errorMessage: "Every candidate must have at least one DIRECT_SUPPORT association before it can be persisted.",
    isValidationFailure: true,
    validationFailureEventId: "attempt-validation-event-1",
    validationFailureCode: "CANDIDATE_WITHOUT_DIRECT_SUPPORT",
    validationFailureSummary: "Candidate CAND003 has no direct support.",
    validationFailureDetailsJson: JSON.stringify({ candidateRefs: ["CAND003"], patternRefs: ["PAT001"] }),
    validationFailureAt: "2026-12-10T02:10:08.558Z",
    affectedCandidateRefsJson: '["CAND003"]',
    affectedCandidateIdsJson: '["candidate-3"]',
    affectedPatternRefsJson: '["PAT001"]',
    affectedPatternSnapshotIdsJson: '["pattern-snapshot-1"]',
    affectedEvidenceRefsJson: "[]"
});
const validationEventUpdate = calls.filter(call => call.mode === "write" && call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER).at(-1);
assert.equal(validationEventUpdate.parameters.isValidationFailure, true);
assert.equal(validationEventUpdate.parameters.validationFailureEventId, "attempt-validation-event-1");
assert.equal(validationEventUpdate.parameters.validationFailureCode, "CANDIDATE_WITHOUT_DIRECT_SUPPORT");
assert.equal(validationEventUpdate.parameters.affectedCandidateRefsJson, '["CAND003"]');
for (const property of ["isValidationFailure", "validationFailureEventId", "validationFailureCode", "validationFailureDetailsJson", "affectedCandidateRefsJson", "affectedPatternSnapshotIdsJson"]) {
    assert.ok(UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER.includes(`attempt.${property} = $${property}`),
        `The attempt update must persist ${property}.`);
}

const patternResult = await repository.persistFindingPatternSet({
    analysisRunId: context.analysisRun.analysisRunId,
    ...patternSet
});
assert.equal(patternResult.snapshotCount, 1);
const writeCall = calls.find(call => call.cypher === PERSIST_FINDING_PATTERN_SET_CYPHER);
assert.ok(writeCall);
assert.equal(writeCall.parameters.snapshotRows[0].sourceOccurrences[0].findingId, "finding-1");
assert.equal(Object.hasOwn(writeCall.parameters.snapshotRows[0].snapshot, "sourceOccurrences"), false,
    "nested occurrence maps must not be sent as Neo4j node properties");
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /FindingAnalysisAssessment/);
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /sourceExecutionId/);
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /MATCH \(sourceFinding:Finding \{ findingId: sourceRow\.findingId \}\)/);
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /\]->\(sourceFinding\)/);
assert.doesNotMatch(PERSIST_FINDING_PATTERN_SET_CYPHER, /\]->\(sourceRow\.finding\)/,
    "Cypher relationship endpoints must be node variables, not map-property expressions");
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /WITH run, patternSet, snapshotRow, sourceRows/,
    "FindingPatternSet must remain in scope after the source-occurrence lookup.");
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /WITH run, patternSet, snapshotRow, sourceRows, pattern/,
    "FindingPatternSet must remain in scope after the logical pattern is matched.");
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /WITH run, patternSet, snapshotRow, sourceRows, pattern, snapshot/,
    "FindingPatternSet must remain in scope before its snapshot membership relationship is merged.");
assert.match(PERSIST_FINDING_PATTERN_SET_CYPHER, /MERGE \(patternSet\)-\[:CONTAINS_PATTERN_SNAPSHOT\]->\(snapshot\)/);
assert.match(CREATE_ANALYSIS_RUN_CYPHER, /USES_SCHEMA/);
assert.match(CREATE_ANALYSIS_RUN_CYPHER, /execution\.experimentId = \$experimentId/);
assert.match(CREATE_ANALYSIS_RUN_CYPHER, /execution\.experimentVersion\) = \$experimentVersion/);
assert.match(CREATE_ANALYSIS_RUN_CYPHER, /execution\.assetReferencesJson = \$analysisRun\.assetReferencesJson/);
assert.match(CREATE_ANALYSIS_RUN_CYPHER, /scope\.experimentHash = \$analysisRun\.experimentHash/);
assert.match(CREATE_ANALYSIS_RUN_CYPHER, /executionIdsJson/);
console.log("PASS: persistence repository verifies schema, freezes the source population and persists source-linked pattern snapshots.");

const emptyPatternSet = await buildFindingPatternSet({
    analysisRunId: context.analysisRun.analysisRunId,
    schemaId: schema.schemaId,
    executionRows: [{ executionId: "execution-1", analysisRecords: [] }]
});
assert.equal(emptyPatternSet.snapshots.length, 0);
const emptyPatternWrite = await repository.persistFindingPatternSet({
    analysisRunId: context.analysisRun.analysisRunId,
    ...emptyPatternSet
});
assert.equal(emptyPatternWrite.snapshotCount, 0);
const emptyPatternCall = calls.filter(call => call.cypher === PERSIST_FINDING_PATTERN_SET_CYPHER).at(-1);
assert.deepEqual(emptyPatternCall.parameters.snapshotRows, []);
console.log("PASS: repository persists a zero-snapshot FindingPatternSet without losing the AnalysisRun context.");

await assert.rejects(() => repository.createAnalysisRun({
    experimentId: experiment.id,
    experimentVersion: experiment.version,
    schemaId: schema.schemaId,
    executionIds: ["execution-1", "execution-1"],
    analysisRun: context.analysisRun,
    analysisScope: context.analysisScope,
    inputSnapshot: context.inputSnapshot
}), /unique non-empty strings/);
await assert.rejects(() => repository.persistFindingPatternSet({
    analysisRunId: context.analysisRun.analysisRunId,
    ...patternSet,
    snapshots: [{ ...patternSet.snapshots[0], sourceOccurrences: [] }]
}), /missing exact source occurrence mappings/);
console.log("PASS: repository rejects duplicate source populations and incomplete pattern provenance.");

const classificationRequest = {
    patternClassificationRequestId: "pattern-classification-request-1",
    requestKey: "pattern-classification-request:key-1",
    analysisRunId: context.analysisRun.analysisRunId,
    findingPatternSnapshotId: patternSet.snapshots[0].findingPatternSnapshotId,
    modelConfigId: "model-config-v1",
    provider: "ollama",
    modelTag: "lfm3:1.7b",
    requestJson: "{\"messages\":[]}",
    status: "PENDING",
    createdAt: "2026-12-05T19:00:00.000Z"
};
const classificationRequestWrite = await repository.persistPatternClassificationRequest({
    analysisRunId: context.analysisRun.analysisRunId,
    request: classificationRequest
});
assert.equal(classificationRequestWrite.patternClassificationRequestId, classificationRequest.patternClassificationRequestId);
const classificationAttempt = {
    llmExecutionAttemptId: "pattern-classification-attempt-1",
    patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
    attemptNumber: 1,
    status: "RUNNING",
    startedAt: "2026-12-05T19:00:00.000Z"
};
await repository.persistPatternClassificationAttempt({
    patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
    attempt: classificationAttempt
});
await repository.updatePatternClassificationAttempt({
    llmExecutionAttemptId: classificationAttempt.llmExecutionAttemptId,
    status: "SUCCEEDED",
    requestStatus: "RESPONSE_RECEIVED",
    responseText: "{\"outcome\":\"no_issue_identified\",\"rationale\":\"No underlying issue.\"}"
});
assert.match(PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER, /PatternClassificationRequest/);
assert.match(PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, /LLMExecutionAttempt/);
assert.match(UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, /request.status = \$requestStatus/);
assert.match(UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, /attempt\.providerDurationMs = \$providerDurationMs/);
assert.match(UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, /attempt\.transportDurationMs = \$transportDurationMs/);
assert.match(UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, /attempt\.durationSource = \$durationSource/);
assert.match(UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER, /attempt\.providerDurationMs = \$providerDurationMs/);
assert.match(UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER, /attempt\.providerDurationMs = \$providerDurationMs/);
await repository.updatePatternClassificationRequestStatus({
    patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
    status: "RESULT_PERSISTENCE_PENDING",
    errorMessage: "simulated graph commit failure"
});
await repository.updateFindingBatchRequestStatus({
    findingBatchRequestId: "batch-request-1",
    status: "RESULT_PERSISTENCE_PENDING",
    errorMessage: "simulated graph commit failure"
});
await repository.updateAssessmentRequestStatus({
    assessmentRequestId: "assessment-request-1",
    status: "RESULT_PERSISTENCE_PENDING",
    errorMessage: "simulated graph commit failure"
});
assert.match(UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER, /lastPersistenceError/);
assert.match(UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER, /lastPersistenceError/);
assert.match(UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER, /lastPersistenceError/);
console.log("PASS: unassigned-pattern requests and provider attempts are persisted before classification results, with explicit persistence-pending states.");

const candidateData = await createCandidatesFromFindingBatchResult({
    analysisRunId: context.analysisRun.analysisRunId,
    findingBatchResultId: "batch-result-1",
    proposals: [
        { candidateId: "candidate_repository_1", candidateRef: "CAND001", title: "Candidate A", description: "Description A", interventions: [] },
        { candidateId: "candidate_repository_2", candidateRef: "CAND002", title: "Candidate B", description: "Description B", interventions: [{
            title: "Proposal B",
            description: "Potential schema correction",
            targetAssetType: "schema",
            disposition: "change",
            priority: "medium",
            confidence: 0.75
        }] }
    ],
    patternAssessments: [{
        patternId: patternSet.snapshots[0].findingPatternSnapshotId,
        patternNumber: 1,
        assessmentRationale: "The pattern was considered against both candidates.",
        associations: [
            { candidateId: "candidate_repository_1", candidateRef: "CAND001", role: "DIRECT_SUPPORT", rationale: "The finding describes the missing member addressed by candidate A.", evidenceField: "description", evidenceExcerpt: JSON.parse(patternSet.snapshots[0].identityContentJson).description },
            { candidateId: "candidate_repository_2", candidateRef: "CAND002", role: "DIRECT_SUPPORT", rationale: "The same source statement is intentionally used to test a second distinct candidate.", evidenceField: "description", evidenceExcerpt: JSON.parse(patternSet.snapshots[0].identityContentJson).description }
        ]
    }],
    patternSnapshots: patternSet.snapshots
});
const batchResult = {
    findingBatchResultId: "batch-result-1",
    findingBatchRequestId: "batch-request-1",
    status: "VALIDATED",
    contentHash: "sha256:validated-result",
    resultJson: "{\"proposals\":2}",
    validatedAt: "2026-12-05T19:00:00.000Z",
    proposalCount: 2
};
const resultWrite = await repository.persistFindingBatchResult({
    analysisRunId: context.analysisRun.analysisRunId,
    findingBatchId: "batch-1",
    findingBatchRequestId: "batch-request-1",
    findingBatchResult: batchResult
});
assert.equal(resultWrite.findingBatchResultId, batchResult.findingBatchResultId);
const candidateWrite = await repository.persistCandidates({
    findingBatchResultId: batchResult.findingBatchResultId,
    ...candidateData
});
assert.equal(candidateWrite.candidateCount, 2);
const candidateCall = calls.find(call => call.cypher === PERSIST_CANDIDATE_RECORDS_CYPHER);
assert.equal(candidateCall.parameters.candidateRows.length, 2);
assert.equal(candidateCall.parameters.categoryAssignments[0].sourcePatternSnapshotIds.length, 1);
assert.equal(candidateCall.parameters.patternAssociations.length, 2);
assert.equal(candidateCall.parameters.patternAssessmentRows.length, 1);
assert.match(PERSIST_CANDIDATE_RECORDS_CYPHER, /FindingPatternAssessment/);
assert.match(PERSIST_CANDIDATE_RECORDS_CYPHER, /HAS_CANDIDATE_ASSOCIATION/);
assert.match(PERSIST_CANDIDATE_RECORDS_CYPHER, /CandidatePatternAssociation/);
assert.match(PERSIST_CANDIDATE_RECORDS_CYPHER, /row\.associationRole = "DIRECT_SUPPORT"/);
assert.match(PERSIST_CANDIDATE_RECORDS_CYPHER, /InterventionProposal/);
console.log("PASS: validated batch results and candidate provenance records persist through separate bounded repository operations.");

const candidateIds = candidateData.candidates.map(item => item.candidateId);
const scopeData = await createComparisonScope({
    analysisRunId: context.analysisRun.analysisRunId,
    candidateIds
});
const pairData = await buildExhaustiveCandidateComparisonPairs(candidateIds, scopeData.comparisonScope.comparisonScopeId);
const scopeWrite = await repository.persistComparisonScope({
    analysisRunId: context.analysisRun.analysisRunId,
    comparisonScope: scopeData.comparisonScope,
    candidateIds: scopeData.candidateIds,
    pairSelections: pairData.pairSelections
});
assert.equal(scopeWrite.includedCandidateCount, 2);
assert.equal(scopeWrite.pairSelectionCount, 1);
const pairCall = calls.find(call => call.cypher === PERSIST_COMPARISON_SCOPE_CYPHER);
assert.equal(pairCall.parameters.pairRows.length, 1);
assert.equal(Object.hasOwn(pairCall.parameters.pairRows[0].subject, "participants"), false);
console.log("PASS: comparison scope persists the frozen candidate set, pair decisions and symmetric RelationshipSubject participants.");

const subject = pairData.pairSelections[0].subject;
const campaign = await createAssessmentCampaign({
    analysisRunId: context.analysisRun.analysisRunId,
    comparisonScopeId: scopeData.comparisonScope.comparisonScopeId,
    judgementLogicVersionId: "judgement-logic-v1",
    modelConfigId: "model-config-v1",
    modelProvider: "ollama",
    modelTag: "lfm3:1.7b",
    expectedOutputContractVersion: "candidate-comparison-v2"
});
const evidenceSnapshot = await createEvidenceSnapshot({
    relationshipSubjectId: subject.relationshipSubjectId,
    evidenceType: "CANDIDATE_COMPARISON",
    evidencePayload: { candidates: ["A", "B"], exactPrompt: "Compare the two candidates." }
});
const assessmentRequest = await createAssessmentRequest({
    assessmentCampaignId: campaign.assessmentCampaignId,
    relationshipSubjectId: subject.relationshipSubjectId,
    evidenceSnapshotId: evidenceSnapshot.evidenceSnapshotId,
    judgementLogicVersionId: campaign.judgementLogicVersionId,
    modelConfigId: campaign.modelConfigId,
    expectedOutputContractVersion: campaign.expectedOutputContractVersion
});
const logicVersion = await createJudgementLogicVersion({
    judgementType: "CANDIDATE_COMPARISON",
    version: "candidate-comparison-v2",
    definition: { instructions: "Compare the supplied candidates using the supplied evidence." },
    outputContractVersion: "candidate-comparison-json-v2"
});
const logicWrite = await repository.persistJudgementLogicVersion({ judgementLogicVersion: logicVersion });
assert.equal(logicWrite.judgementLogicVersionId, logicVersion.judgementLogicVersionId);
assert.ok(calls.some(call => call.cypher === PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER));
console.log("PASS: immutable judgement logic definitions are persisted before campaigns request assessments.");
const requestWrite = await repository.persistAssessmentRequest({
    campaign,
    relationshipSubject: subject,
    evidenceSnapshot,
    request: assessmentRequest
});
assert.equal(requestWrite.assessmentRequestId, assessmentRequest.assessmentRequestId);
const attempt = {
    llmExecutionAttemptId: "attempt-1",
    assessmentRequestId: assessmentRequest.assessmentRequestId,
    attemptNumber: 1,
    status: "RUNNING",
    startedAt: "2026-12-05T19:00:00.000Z",
    provider: "ollama",
    modelTag: "lfm3:1.7b"
};
await repository.persistLLMExecutionAttempt({ assessmentRequestId: assessmentRequest.assessmentRequestId, attempt });
await repository.updateLLMExecutionAttempt({
    llmExecutionAttemptId: attempt.llmExecutionAttemptId,
    status: "SUCCEEDED",
    requestStatus: "IN_PROGRESS",
    promptTokens: 120,
    outputTokens: 35,
    durationMs: 3400
});
const relationshipAssessment = await createRelationshipAssessment({
    assessmentRequest,
    relationshipSubject: subject,
    judgement: {
        outcome: "SAME_UNDERLYING_ISSUE",
        confidence: 0.91,
        rationale: "Both candidates describe the same missing distinction.",
        semanticClassifications: ["structural"]
    },
    llmExecutionAttemptIds: [attempt.llmExecutionAttemptId]
});
const assessmentWrite = await repository.persistRelationshipAssessment({ assessment: relationshipAssessment });
assert.equal(assessmentWrite.executionAttemptCount, 1);
const assessmentCall = calls.find(call => call.cypher === PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER);
assert.equal(Object.hasOwn(assessmentCall.parameters.assessment, "participants"), false);
assert.match(PERSIST_ASSESSMENT_REQUEST_CYPHER, /HAS_PAIR_SELECTION/);
assert.match(PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER, /status: "SUCCEEDED"/);
console.log("PASS: assessment requests are persisted before execution attempts, and validated judgements require successful attempts.");

await assert.rejects(() => repository.persistCandidates({
    findingBatchResultId: "batch-result-1",
    candidates: candidateData.candidates,
    patternAssessmentRows: candidateData.patternAssessmentRows,
    categoryAssignments: [{ ...candidateData.categoryAssignments[0], candidateId: "foreign-candidate" }],
    patternAssociations: candidateData.patternAssociations,
    interventionProposals: candidateData.interventionProposals
}), /outside this FindingBatchResult/);
await assert.rejects(() => repository.persistComparisonScope({
    analysisRunId: context.analysisRun.analysisRunId,
    comparisonScope: scopeData.comparisonScope,
    candidateIds: scopeData.candidateIds,
    pairSelections: []
}), /one selection decision for every unordered candidate pair/);
console.log("PASS: repository guards against candidate-provenance leaks and incomplete exhaustive comparison scopes.");
