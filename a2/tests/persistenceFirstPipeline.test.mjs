import assert from "node:assert/strict";
import { runPersistenceFirstAnalysis } from "../js/analysis/persistenceFirst/operations/runPersistenceFirstAnalysis.js";
import {
    CREATE_ANALYSIS_RUN_CYPHER,
    PERSIST_MODEL_CONFIG_CYPHER,
    PERSIST_FINDING_PATTERN_SET_CYPHER,
    PERSIST_FINDING_BATCH_REQUEST_CYPHER,
    PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER,
    UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER,
    UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER,
    PERSIST_FINDING_BATCH_RESULT_CYPHER,
    PERSIST_CANDIDATE_RECORDS_CYPHER,
    PERSIST_PATTERN_OUTCOMES_CYPHER,
    PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER,
    PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER,
    UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER,
    UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER,
    PERSIST_GROUPING_PREVIEW_CYPHER,
    PERSIST_COMPARISON_SCOPE_CYPHER,
    PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER,
    PERSIST_ASSESSMENT_REQUEST_CYPHER,
    PERSIST_LLM_EXECUTION_ATTEMPT_CYPHER,
    UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER,
    UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER,
    PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER,
    PERSIST_GROUPING_RESULT_CYPHER,
    UPDATE_ANALYSIS_RUN_STATUS_CYPHER
} from "../js/analysis/persistenceFirst/persistence/analysisGraphRepository.js";

const experiment = { id: "journey-baseline", version: 4, references: { schema: { id: "journey-interpreter", version: 2 } } };
const schema = {
    schemaId: "schema-persistence-first-test",
    name: "Journey test",
    version: 2,
    definitionJson: JSON.stringify({ type: "object", properties: { origin: { type: "string" } } })
};
const executionRows = [
    {
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: schema.schemaId,
        executionId: "execution-pf-1",
        analysisRecords: [{ assessment: { assessmentId: "finding-assessment-1", findingsAnalysisRunId: "findings-run-test" }, finding: {
            findingId: "finding-pf-1", category: "structural", targetAssetType: "schema", disposition: "change",
            priority: "high", title: "Origin member is ambiguous", description: "Origin is not represented independently.",
            evidenceText: "The model assigned the origin member the same meaning as the destination member.",
            recommendationTitle: "Define origin explicitly", recommendationText: "Add a dedicated origin property.",
            affectedPropertyPathsJson: '["locationName.value"]', relatedOutcomeIdsJson: '["outcome:ambiguous"]', confidence: 0.91
        } }]
    },
    {
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: schema.schemaId,
        executionId: "execution-pf-2",
        analysisRecords: [{ assessment: { assessmentId: "finding-assessment-2", findingsAnalysisRunId: "findings-run-test" }, finding: {
            findingId: "finding-pf-2", category: "semantic", targetAssetType: "semantics", disposition: "change",
            priority: "medium", title: "Destination meaning is unclear", description: "Destination is not distinguished from origin.",
            evidenceText: "The model used the destination value where the origin value was requested.",
            recommendationTitle: "Clarify destination semantics", recommendationText: "Define destination as a separate endpoint role.",
            affectedPropertyPathsJson: '["locationName.value"]', relatedOutcomeIdsJson: '["outcome:ambiguous"]', confidence: 0.84
        } }]
    }
];
const modelConfig = {
    id: "lfm3-1.7b",
    version: 1,
    name: "LFM3 test profile",
    model: { provider: "ollama", tag: "lfm3:1.7b" },
    parameters: { num_ctx: 16384 },
    providerRequest: { stream: false }
};

const writes = [];
const readCalls = [];
const simulatedFailures = {
    candidatePersistence: false,
    findingBatchResultPersistence: false,
    relationshipAssessmentPersistence: false,
    patternOutcomePersistence: false
};
const fakeExecuteReadQuery = async (cypher, parameters) => {
    readCalls.push({ cypher, parameters });
    return { records: [{ schemaName: "structured-output-analysis", schemaVersion: "1.2.0", targetDatabase: "neo4j" }] };
};
const fakeExecuteQuery = async (cypher, parameters) => {
    writes.push({ cypher, parameters });
    if (cypher === CREATE_ANALYSIS_RUN_CYPHER) return { records: [{
        analysisRunId: parameters.analysisRun.analysisRunId,
        analysisScopeId: parameters.analysisScope.analysisScopeId,
        inputSnapshotId: parameters.inputSnapshot.inputSnapshotId,
        matchedExecutionCount: parameters.executionIds.length,
        linkedExecutionCount: parameters.executionIds.length
    }] };
    if (cypher === PERSIST_MODEL_CONFIG_CYPHER) return { records: [{
        configId: parameters.modelConfig.configId,
        parametersJson: parameters.modelConfig.parametersJson,
        optionsJson: parameters.modelConfig.optionsJson,
        contextSize: parameters.modelConfig.contextSize
    }] };
    if (cypher === PERSIST_FINDING_PATTERN_SET_CYPHER) return { records: [{
        analysisRunId: parameters.analysisRunId,
        findingPatternSetId: parameters.patternSet.findingPatternSetId,
        logicalPatternCount: parameters.snapshotRows.length,
        snapshotCount: parameters.snapshotRows.length,
        findingOccurrenceCount: parameters.snapshotRows.reduce((sum, item) => sum + item.snapshot.occurrenceCount, 0)
    }] };
    if (cypher === PERSIST_FINDING_BATCH_REQUEST_CYPHER) return { records: [{
        findingBatchId: parameters.batch.findingBatchId,
        findingBatchRequestId: parameters.request.findingBatchRequestId,
        patternSnapshotCount: parameters.patternSnapshotIds.length
    }] };
    if (cypher === PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER) return { records: [{
        findingBatchRequestId: parameters.findingBatchRequestId,
        llmExecutionAttemptId: parameters.attempt.llmExecutionAttemptId
    }] };
    if (cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER) return { records: [{
        llmExecutionAttemptId: parameters.llmExecutionAttemptId,
        status: parameters.status,
        findingBatchRequestId: "batch-request"
    }] };
    if (cypher === UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER) return { records: [{
        findingBatchRequestId: parameters.findingBatchRequestId,
        status: parameters.status
    }] };
    if (cypher === PERSIST_FINDING_BATCH_RESULT_CYPHER) {
        if (simulatedFailures.findingBatchResultPersistence) throw new Error("Simulated FindingBatchResult graph write failure.");
        return { records: [{
        findingBatchResultId: parameters.findingBatchResult.findingBatchResultId,
        findingBatchRequestId: parameters.findingBatchRequestId,
        findingBatchId: parameters.findingBatchId
    }] };
    }
    if (cypher === PERSIST_CANDIDATE_RECORDS_CYPHER) {
        if (simulatedFailures.candidatePersistence) throw new Error("Simulated candidate graph write failure.");
        return { records: [{
        findingBatchResultId: parameters.findingBatchResultId,
        candidateCount: parameters.candidateRows.length,
        patternAssessmentCount: parameters.patternAssessmentRows.length,
        patternAssociationCount: parameters.patternAssociations.length,
        categoryAssignmentCount: parameters.categoryAssignments.length,
        categorySourceSnapshotCount: parameters.categoryAssignments.reduce((sum, row) => sum + row.sourcePatternSnapshotIds.length, 0),
        interventionProposalCount: parameters.interventionProposals.length
    }] };
    }
    if (cypher === PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER) return { records: [{
        patternClassificationRequestId: parameters.request.patternClassificationRequestId,
        findingPatternSnapshotId: parameters.request.findingPatternSnapshotId
    }] };
    if (cypher === PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER) return { records: [{
        patternClassificationRequestId: parameters.patternClassificationRequestId,
        llmExecutionAttemptId: parameters.attempt.llmExecutionAttemptId
    }] };
    if (cypher === UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER) return { records: [{
        llmExecutionAttemptId: parameters.llmExecutionAttemptId,
        status: parameters.status,
        patternClassificationRequestId: "pattern-classification-request"
    }] };
    if (cypher === UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER) return { records: [{
        patternClassificationRequestId: parameters.patternClassificationRequestId,
        status: parameters.status
    }] };
    if (cypher === PERSIST_PATTERN_OUTCOMES_CYPHER) {
        if (simulatedFailures.patternOutcomePersistence) throw new Error("Simulated PatternOutcome graph write failure.");
        return { records: [{
        outcomeCount: parameters.outcomes.length,
        associatedCandidateCount: parameters.outcomes.reduce((sum, item) => sum + item.candidateIds.length, 0),
        classificationRequestCount: parameters.outcomes.filter(item => item.patternClassificationRequestId).length
    }] };
    }
    if (cypher === PERSIST_GROUPING_PREVIEW_CYPHER) return { records: [{
        groupingPreviewId: parameters.preview.groupingPreviewId,
        outstandingPairCount: parameters.preview.outstandingPairCount
    }] };
    if (cypher === PERSIST_COMPARISON_SCOPE_CYPHER) return { records: [{
        comparisonScopeId: parameters.comparisonScope.comparisonScopeId,
        includedCandidateCount: parameters.candidateIds.length,
        pairSelectionCount: parameters.pairRows.length
    }] };
    if (cypher === PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER) return { records: [{
        judgementLogicVersionId: parameters.judgementLogicVersion.judgementLogicVersionId,
        contentHash: parameters.judgementLogicVersion.contentHash,
        version: parameters.judgementLogicVersion.version
    }] };
    if (cypher === PERSIST_ASSESSMENT_REQUEST_CYPHER) return { records: [{
        assessmentCampaignId: parameters.campaign.assessmentCampaignId,
        assessmentRequestId: parameters.request.assessmentRequestId,
        relationshipSubjectId: parameters.request.relationshipSubjectId,
        evidenceSnapshotId: parameters.evidenceSnapshot.evidenceSnapshotId
    }] };
    if (cypher === PERSIST_LLM_EXECUTION_ATTEMPT_CYPHER) return { records: [{
        assessmentRequestId: parameters.assessmentRequestId,
        llmExecutionAttemptId: parameters.attempt.llmExecutionAttemptId
    }] };
    if (cypher === UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER) return { records: [{
        llmExecutionAttemptId: parameters.llmExecutionAttemptId,
        status: parameters.status
    }] };
    if (cypher === UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER) return { records: [{
        assessmentRequestId: parameters.assessmentRequestId,
        status: parameters.status
    }] };
    if (cypher === PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER) {
        if (simulatedFailures.relationshipAssessmentPersistence) throw new Error("Simulated RelationshipAssessment graph write failure.");
        return { records: [{
        relationshipAssessmentId: parameters.assessment.relationshipAssessmentId,
        assessmentRequestId: parameters.assessment.assessmentRequestId,
        executionAttemptCount: parameters.llmExecutionAttemptIds.length
    }] };
    }
    if (cypher === PERSIST_GROUPING_RESULT_CYPHER) return { records: [{
        groupingRunId: parameters.groupingRun.groupingRunId,
        groupingResultId: parameters.groupingResult.groupingResultId,
        selectedAssessmentCount: parameters.assessmentIds.length,
        groupCount: parameters.issueGroups.length,
        membershipCount: parameters.memberships.length,
        conflictCount: parameters.conflicts.length,
        dispositionCount: parameters.candidateDispositions.length,
        groupAssignmentCount: parameters.candidateDispositions.filter(item => item.issueGroupId != null).length
    }] };
    if (cypher === UPDATE_ANALYSIS_RUN_STATUS_CYPHER) return { records: [{
        analysisRunId: parameters.analysisRunId,
        status: parameters.status
    }] };
    throw new Error(`Unexpected Cypher operation in test: ${cypher.slice(0, 80)}`);
};

const events = [];
const progress = [];
const boundaries = [];
const llmRequests = [];
let injectedInvalidFindingBatchResponse = false;
const candidateProposalTemplates = [
    {
        title: "Origin does not have a distinct semantic role",
        description: "The origin endpoint is not represented independently in the journey schema.",
        interventions: [{ title: "Add an origin property", description: "Define the origin endpoint explicitly.", targetAssetType: "schema", disposition: "change", priority: "high", confidence: 0.9 }]
    },
    {
        title: "Destination does not have a distinct semantic role",
        description: "The destination endpoint is not represented independently in the journey schema.",
        interventions: [{ title: "Add a destination property", description: "Define the destination endpoint explicitly.", targetAssetType: "schema", disposition: "change", priority: "medium", confidence: 0.88 }]
    }
];

function buildCandidateProposalResponse(request, issueTemplates = candidateProposalTemplates, { includeMixedRoles = false } = {}) {
    const requestContent = JSON.parse(request.messages[1].content);
    if (request.analysisMetadata?.stage === "candidate_proposal") {
        const patterns = requestContent.patterns ?? [];
        const issues = issueTemplates.slice(0, patterns.length).map(item => ({
            title: item.title,
            description: item.description,
            interventions: item.interventions
        }));
        return {
            summary: issues.length
                ? `${issues.length} candidate issue(s) are proposed from the supplied patterns.`
                : "No candidate issue is identified from the supplied patterns.",
            issues
        };
    }

    if (request.analysisMetadata?.stage === "pattern_association") {
        const patterns = requestContent.patterns ?? [];
        const candidates = requestContent.candidates ?? [];
        const patternAssessments = patterns.map((pattern, index) => {
            const evidenceField = typeof pattern.evidenceRefs?.description === "string"
                ? "description"
                : typeof pattern.evidenceRefs?.recommendation === "string" ? "recommendation" : "title";
            const evidenceRef = pattern.evidenceRefs[evidenceField];
            const directAssociation = candidate => ({
                candidateRef: candidate.candidateRef,
                role: "DIRECT_SUPPORT",
                rationale: `The ${evidenceField} observation directly supports the candidate problem '${candidate.title}'.`,
                evidenceRef
            });
            let associations = index < candidates.length ? [directAssociation(candidates[index])] : [];
            if (includeMixedRoles && patterns.length >= 2 && candidates.length >= 2) {
                if (index === 0) {
                    associations = [
                        directAssociation(candidates[0]),
                        {
                            candidateRef: candidates[1].candidateRef,
                            role: "CONTEXTUAL",
                            rationale: "This observation provides relevant context for the second proposal but does not directly establish its underlying issue.",
                            evidenceRef
                        }
                    ];
                }
                else if (index === 1) {
                    associations = [
                        {
                            candidateRef: candidates[0].candidateRef,
                            role: "COUNTER_EVIDENCE",
                            rationale: "This observation qualifies the first proposal and indicates that its stated cause may not explain this pattern.",
                            evidenceRef
                        },
                        directAssociation(candidates[1])
                    ];
                }
            }
            return {
                patternRef: pattern.patternRef,
                assessmentRationale: associations.length
                    ? `The source observation was assessed against the available candidates using its ${evidenceField} evidence.`
                    : "No candidate has a defensible relationship to this source pattern.",
                associations
            };
        });
        return { patternAssessments };
    }

    throw new Error(`Unexpected test LLM stage '${request.analysisMetadata?.stage}'.`);
}

const pairJudgement = {
    outcome: "SAME_UNDERLYING_ISSUE",
    confidence: 0.82,
    rationale: "Both proposals identify the same missing distinction between the two journey endpoint roles.",
    semanticClassifications: ["structural", "semantic"]
};

const result = await runPersistenceFirstAnalysis({
    experiment,
    executeReadQuery: fakeExecuteReadQuery,
    executeQuery: fakeExecuteQuery,
    executionRows,
    schema,
    scopeCriteria: {
        type: "CORPUS_CLASS_POPULATION",
        analysisPurpose: "asset_development",
        includedCorpusClasses: ["core"],
        selectionRule: "ALL_CORE_EXECUTIONS_PLUS_SELECTED_EXTENDED_QUESTIONS",
        selectedExtendedQuestionKeys: [],
        selectedExecutionIds: ["execution-pf-1", "execution-pf-2"]
    },
    modelConfig,
    executeLLMRequest: async request => {
        llmRequests.push(request);
        let content = request.analysisMetadata?.analysisType === "candidate_comparison"
            ? pairJudgement
            : buildCandidateProposalResponse(request, candidateProposalTemplates, { includeMixedRoles: true });
        if (request.analysisMetadata?.stage === "pattern_association" && !injectedInvalidFindingBatchResponse) {
            // The first association response uses a reference outside the application's
            // pattern-scoped evidence catalogue. The application must reject and recover.
            content.patternAssessments[0].associations[0].evidenceRef = "EV_UNKNOWN";
            injectedInvalidFindingBatchResponse = true;
        }
        return {
            transport: { success: true, durationSeconds: 0.275 },
            response: {
                normalised: {
                    outcome: { httpSuccess: true, finishReason: "stop" },
                    generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(content) }],
                    performance: {
                        tokenUsage: { promptTokens: 120, cachedInputTokens: 12, outputTokens: 80 },
                        timing: {
                            load: { seconds: 0.01, nanoseconds: 10000000 },
                            promptEvaluation: { seconds: 0.02, nanoseconds: 20000000 },
                            generation: { seconds: 0.04, nanoseconds: 40000000 },
                            totalServer: { seconds: 0.245, nanoseconds: 245000000 }
                        },
                        derived: { generationTokensPerSecond: 2000 }
                    }
                }
            }
        };
    },
    waitForBoundary: async label => { boundaries.push(label); return true; },
    onEvent: event => events.push(event),
    onProgress: item => progress.push(item),
    now: (() => { let tick = 0; return () => `2026-12-05T19:00:${String(tick++ % 60).padStart(2, "0")}.000Z`; })()
});

assert.equal(result.status, "COMPLETED");
const primaryRunWrite = writes.find(call => call.cypher === CREATE_ANALYSIS_RUN_CYPHER);
assert.equal(primaryRunWrite.parameters.analysisRun.analysisType, "INTERVENTION_ANALYSIS");
assert.equal(primaryRunWrite.parameters.analysisRun.analysisPurpose, "asset_development");
assert.equal(JSON.parse(primaryRunWrite.parameters.analysisRun.corpusSelectionJson).analysisPurpose, "asset_development");
assert.deepEqual(JSON.parse(primaryRunWrite.parameters.analysisScope.criteriaJson).selectedExecutionIds, ["execution-pf-1", "execution-pf-2"]);
assert.equal(result.totals.executions, 2);
assert.equal(result.totals.patterns, 2);
assert.equal(result.totals.candidates, 2);
assert.equal(result.totals.comparisons, 1);
assert.equal(result.totals.groups, 1);
assert.equal(llmRequests.length, 4, "Candidate proposal, invalid association, association recovery and candidate comparison must be separate requests.");
assert.equal(llmRequests[0].analysisMetadata?.stage, "candidate_proposal");
assert.equal(llmRequests[1].analysisMetadata?.stage, "pattern_association");
assert.equal(llmRequests[2].analysisMetadata?.stage, "pattern_association");
assert.equal(llmRequests[2].analysisMetadata?.recoveryAttempt, 1);
assert.match(llmRequests[1].messages[0].content, /candidateRef/i);
assert.match(llmRequests[1].messages.at(-1).content, /evidenceRef/i);
const applicationCandidateCatalogue = JSON.parse(llmRequests[1].messages[1].content).candidates;
assert.deepEqual(applicationCandidateCatalogue.map(item => item.candidateRef), ["CAND001", "CAND002"],
    "The association stage must receive application-assigned candidate references after proposal generation.");
assert.equal(Object.hasOwn(applicationCandidateCatalogue[0], "candidateId"), false,
    "Persistent candidate IDs must remain application-side; the LLM receives only scoped references.");
assert.equal(llmRequests[3].analysisMetadata?.analysisType, "candidate_comparison");
const pairEvidenceText = llmRequests[3].messages.find(message => message.role === "user")?.content ?? "";
const pairEvidence = JSON.parse(pairEvidenceText);
assert.match(pairEvidenceText, /The model assigned the origin member the same meaning as the destination member\./);
assert.match(pairEvidenceText, /The model used the destination value where the origin value was requested\./);
const comparedAssociations = [
    ...pairEvidence.comparison.left.sourcePatterns.map(item => item.candidateAssociation),
    ...pairEvidence.comparison.right.sourcePatterns.map(item => item.candidateAssociation)
];
assert.deepEqual(new Set(comparedAssociations.map(item => item.role)), new Set(["DIRECT_SUPPORT", "CONTEXTUAL", "COUNTER_EVIDENCE"]));
assert.ok(comparedAssociations.every(item => item.rationale && item.evidenceExcerpt),
    "Pairwise comparison evidence must retain the typed association rationale and exact quoted evidence.");
assert.ok([...pairEvidence.comparison.left.sourcePatterns, ...pairEvidence.comparison.right.sourcePatterns]
    .every(item => typeof item.patternAssessmentRationale === "string" && item.patternAssessmentRationale.length > 0));
assert.match(llmRequests[3].messages[0].content, /COUNTER_EVIDENCE/);
assert.equal(llmRequests[3].analysisMetadata?.judgementLogicVersion, "candidate-comparison-v2");
const collectEvidenceKeys = value => value && typeof value === "object"
    ? Object.entries(value).flatMap(([key, item]) => [key, ...collectEvidenceKeys(item)])
    : [];
const pairEvidenceKeys = new Set(collectEvidenceKeys(pairEvidence));
for (const forbiddenKey of ["candidateId", "findingPatternSnapshotId", "findingPatternId", "sourceFindingIds", "sourceExecutionIds", "executionId", "analysisRunId", "schemaId"]) {
    assert.equal(pairEvidenceKeys.has(forbiddenKey), false, `LLM comparison evidence must not expose application identity field ${forbiddenKey}.`);
}
assert.ok(readCalls.length >= 1);
assert.ok(writes.some(call => call.cypher === PERSIST_MODEL_CONFIG_CYPHER));
assert.ok(writes.some(call => call.cypher === PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER));
assert.ok(writes.some(call => call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER));
const findingBatchAttemptCreates = writes.filter(call => call.cypher === PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
const findingBatchAttemptUpdates = writes.filter(call => call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
assert.equal(findingBatchAttemptCreates.length, 3, "Candidate proposal and both association attempts must be persisted separately.");
assert.deepEqual(findingBatchAttemptCreates.map(call => call.parameters.attempt.attemptNumber), [1, 2, 3]);
assert.deepEqual(findingBatchAttemptCreates.map(call => call.parameters.attempt.stage), ["candidate_proposal", "pattern_association", "pattern_association"],
    "Each stage and recovery attempt must be recorded under the same FindingBatchRequest with its actual stage identity.");
assert.deepEqual(findingBatchAttemptUpdates.map(call => call.parameters.status), ["SUCCEEDED", "FAILED", "SUCCEEDED"]);
const findingBatchAttemptUpdate = findingBatchAttemptUpdates[1];
assert.equal(findingBatchAttemptUpdate.parameters.durationMs, 245,
    "durationMs should use Ollama's provider-reported total_server timing in milliseconds.");
assert.equal(findingBatchAttemptUpdate.parameters.providerDurationMs, 245);
assert.equal(findingBatchAttemptUpdate.parameters.transportDurationMs, 275,
    "Client transport elapsed time should be retained separately from provider duration.");
assert.equal(findingBatchAttemptUpdate.parameters.durationSource, "provider_reported");
assert.equal(findingBatchAttemptUpdate.parameters.isValidationFailure, true,
    "A typed evidence-reference validation failure must be persisted as a diagnostic event even when recovery succeeds.");
assert.equal(findingBatchAttemptUpdate.parameters.validationFailureEventId, findingBatchAttemptUpdate.parameters.llmExecutionAttemptId);
assert.equal(findingBatchAttemptUpdate.parameters.validationFailureCode, "INVALID_EVIDENCE_REFERENCE");
assert.deepEqual(JSON.parse(findingBatchAttemptUpdate.parameters.affectedCandidateRefsJson), ["CAND001"]);
assert.deepEqual(JSON.parse(findingBatchAttemptUpdate.parameters.affectedPatternRefsJson), ["PAT001"]);
assert.deepEqual(JSON.parse(findingBatchAttemptUpdate.parameters.affectedEvidenceRefsJson).sort(), [
    "EV_P001_DESCRIPTION", "EV_P001_RECOMMENDATION", "EV_P001_TITLE", "EV_UNKNOWN"
].sort());
const invalidEvidenceEvent = events.find(event => event.event === "Validation failure event recorded");
assert.equal(invalidEvidenceEvent?.level, "WARN");
assert.equal(invalidEvidenceEvent?.details.validationCode, "INVALID_EVIDENCE_REFERENCE");
assert.equal(invalidEvidenceEvent?.details.validationFailureEventId, findingBatchAttemptUpdate.parameters.llmExecutionAttemptId);
assert.deepEqual(invalidEvidenceEvent?.details.candidateRefs, ["CAND001"]);
assert.deepEqual(invalidEvidenceEvent?.details.patternRefs, ["PAT001"]);
assert.ok(writes.some(call => call.cypher === PERSIST_PATTERN_OUTCOMES_CYPHER));
assert.ok(writes.some(call => call.cypher === PERSIST_GROUPING_RESULT_CYPHER));

const batchRequestWriteIndex = writes.findIndex(call => call.cypher === PERSIST_FINDING_BATCH_REQUEST_CYPHER);
const batchAttemptWriteIndex = writes.findIndex(call => call.cypher === PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
const batchResultWriteIndex = writes.findIndex(call => call.cypher === PERSIST_FINDING_BATCH_RESULT_CYPHER);
const candidateWriteIndex = writes.findIndex(call => call.cypher === PERSIST_CANDIDATE_RECORDS_CYPHER);
const assessmentRequestWriteIndex = writes.findIndex(call => call.cypher === PERSIST_ASSESSMENT_REQUEST_CYPHER);
const groupingWriteIndex = writes.findIndex(call => call.cypher === PERSIST_GROUPING_RESULT_CYPHER);
assert.ok(batchRequestWriteIndex < batchAttemptWriteIndex && batchAttemptWriteIndex < batchResultWriteIndex && batchResultWriteIndex < candidateWriteIndex,
    "FindingBatchRequest and execution attempt must be persisted before the validated result and candidates.");
assert.ok(assessmentRequestWriteIndex < groupingWriteIndex, "Assessment requests/results must be persisted before deterministic grouping.");
assert.ok(events.some(event => event.event === "FindingPatternSet committed"));
assert.ok(events.some(event => event.event === "Candidate-pair assessment committed"));
assert.ok(events.some(event => event.event === "Deterministic grouping result committed"));
const llmAttemptEvents = events.filter(event => event.event === "LLM request attempt completed");
assert.equal(llmAttemptEvents.length, 4,
    "Every persistence-first LLM attempt must emit one completion event, including validation failures and recovery attempts.");
const candidateProposalAttemptEvent = llmAttemptEvents.find(event => event.details.stage === "candidate_proposal");
assert.equal(candidateProposalAttemptEvent.details.status, "SUCCEEDED");
const initialFindingAttemptEvent = llmAttemptEvents.find(event => event.details.stage === "pattern_association" && event.details.attempt === 1);
assert.equal(initialFindingAttemptEvent.level, "WARN");
assert.equal(initialFindingAttemptEvent.details.status, "FAILED");
assert.equal(initialFindingAttemptEvent.details.promptTokens, 120);
assert.equal(initialFindingAttemptEvent.details.outputTokens, 80);
assert.equal(initialFindingAttemptEvent.details.totalTokens, 200);
assert.equal(initialFindingAttemptEvent.details.loadMs, 10);
assert.equal(initialFindingAttemptEvent.details.promptEvalMs, 20);
assert.equal(initialFindingAttemptEvent.details.generationMs, 40);
assert.equal(initialFindingAttemptEvent.details.durationMs, 245);
assert.equal(initialFindingAttemptEvent.details.generationTokensPerSecond, 2000);
const recoveredFindingAttemptEvent = llmAttemptEvents.find(event => event.details.stage === "pattern_association" && event.details.attempt === 2);
assert.equal(recoveredFindingAttemptEvent.details.status, "SUCCEEDED");
assert.equal(recoveredFindingAttemptEvent.details.recovery, true);
const comparisonAttemptEvent = llmAttemptEvents.find(event => event.details.stage === "candidate_comparison");
assert.equal(comparisonAttemptEvent.details.status, "SUCCEEDED");
assert.equal(boundaries.length, 4, "Safe boundaries are checked before the finding batch, candidate scope, pair assessment and deterministic grouping.");
assert.equal(progress.at(-1).phase, "Complete");
console.log("PASS: persistence-first pipeline freezes source evidence, persists requests before LLM calls, records validated outcomes and groups candidates deterministically.");

// A candidate without direct support is retained only as a proposal in the
// persisted LLM attempt. It must generate a failure event on each failed
// association attempt, and no FindingBatchResult/Candidate records may commit.
{
    writes.length = 0;
    readCalls.length = 0;
    llmRequests.length = 0;
    boundaries.length = 0;
    progress.length = 0;
    const unsupportedEvents = [];
    let associationResponseCount = 0;

    await assert.rejects(() => runPersistenceFirstAnalysis({
        experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows,
        schema,
        scopeCriteria: {
            type: "CORPUS_CLASS_POPULATION",
            analysisPurpose: "asset_development",
            includedCorpusClasses: ["core"],
            selectionRule: "ALL_CORE_EXECUTIONS_PLUS_SELECTED_EXTENDED_QUESTIONS",
            selectedExtendedQuestionKeys: [],
            selectedExecutionIds: ["execution-pf-1", "execution-pf-2"]
        },
        modelConfig,
        executeLLMRequest: async request => {
            llmRequests.push(request);
            let content;
            if (request.analysisMetadata?.stage === "candidate_proposal") {
                content = buildCandidateProposalResponse(request, candidateProposalTemplates);
            }
            else if (request.analysisMetadata?.stage === "pattern_association") {
                associationResponseCount += 1;
                const requestContent = JSON.parse(request.messages[1].content);
                const firstCandidate = requestContent.candidates[0];
                content = {
                    patternAssessments: requestContent.patterns.map(pattern => ({
                        patternRef: pattern.patternRef,
                        assessmentRationale: "The source pattern was assessed against the proposal catalogue.",
                        associations: [{
                            candidateRef: firstCandidate.candidateRef,
                            role: "DIRECT_SUPPORT",
                            rationale: "The pattern directly supports the first candidate only.",
                            evidenceRef: pattern.evidenceRefs.description
                        }]
                    }))
                };
            }
            else {
                throw new Error(`Unexpected LLM stage in unsupported-candidate test: ${request.analysisMetadata?.stage}`);
            }
            return {
                transport: { success: true, durationSeconds: 0.02 },
                response: {
                    normalised: {
                        outcome: { httpSuccess: true, finishReason: "stop" },
                        generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(content) }],
                        performance: {
                            tokenUsage: { promptTokens: 100, outputTokens: 60 },
                            timing: {
                                load: { seconds: 0.001 },
                                promptEvaluation: { seconds: 0.002 },
                                generation: { seconds: 0.01 },
                                totalServer: { seconds: 0.013 }
                            },
                            derived: { generationTokensPerSecond: 6000 }
                        }
                    }
                }
            };
        },
        waitForBoundary: async () => true,
        onEvent: event => unsupportedEvents.push(event),
        onProgress: () => {},
        now: (() => { let tick = 0; return () => `2026-12-10T03:00:${String(tick++ % 60).padStart(2, "0")}.000Z`; })()
    }), /Every candidate must have at least one DIRECT_SUPPORT association/);

    assert.equal(associationResponseCount, 2, "The invalid association response and one recovery response are both retained as separate attempts.");
    const unsupportedAttemptUpdates = writes.filter(call => call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
    const failureAttemptUpdates = unsupportedAttemptUpdates.filter(call => call.parameters.isValidationFailure === true);
    assert.equal(failureAttemptUpdates.length, 2);
    assert.ok(failureAttemptUpdates.every(call => call.parameters.validationFailureCode === "CANDIDATE_WITHOUT_DIRECT_SUPPORT"));
    assert.ok(failureAttemptUpdates.every(call => call.parameters.validationFailureEventId === call.parameters.llmExecutionAttemptId));
    assert.deepEqual(JSON.parse(failureAttemptUpdates[0].parameters.affectedCandidateRefsJson), ["CAND002"]);
    assert.deepEqual(JSON.parse(failureAttemptUpdates[0].parameters.affectedCandidateIdsJson).length, 1);
    assert.deepEqual(JSON.parse(failureAttemptUpdates[0].parameters.affectedPatternRefsJson), ["PAT001", "PAT002"]);
    const requestWrite = writes.find(call => call.cypher === PERSIST_FINDING_BATCH_REQUEST_CYPHER);
    assert.deepEqual(
        JSON.parse(failureAttemptUpdates[0].parameters.affectedPatternSnapshotIdsJson),
        [...requestWrite.parameters.patternSnapshotIds].sort(),
        "The event must link all pattern snapshots in scope for an unsupported-candidate failure."
    );
    const failureWarnings = unsupportedEvents.filter(event => event.event === "Validation failure event recorded");
    assert.equal(failureWarnings.length, 2);
    assert.ok(failureWarnings.every(event => event.level === "WARN"));
    assert.ok(failureWarnings.every(event => event.details.candidateRefs.includes("CAND002")));
    assert.ok(!writes.some(call => call.cypher === PERSIST_FINDING_BATCH_RESULT_CYPHER),
        "A batch with an unsupported candidate must not produce an accepted FindingBatchResult.");
    assert.ok(!writes.some(call => call.cypher === PERSIST_CANDIDATE_RECORDS_CYPHER),
        "No candidate or association is accepted from a batch that fails direct-support validation.");
    assert.ok(writes.some(call => call.cypher === UPDATE_ANALYSIS_RUN_STATUS_CYPHER && call.parameters.status === "FAILED_INCOMPLETE"));
}

console.log("PASS: unsupported candidates remain rejected while each failed association attempt becomes a durable, searchable validation failure event.");

// The frozen population must have a completed execution-level assessment for
// every execution. A completed assessment with zero findings is still valid.
{
    writes.length = 0;
    let missingAssessmentError = null;
    try {
        await runPersistenceFirstAnalysis({
            experiment,
            executeReadQuery: fakeExecuteReadQuery,
            executeQuery: fakeExecuteQuery,
            executionRows: [{ experimentId: experiment.id, experimentVersion: experiment.version, assetReferencesJson: JSON.stringify(experiment.references), schemaId: schema.schemaId, executionId: "execution-pf-not-assessed", analysisRecords: [] }],
            schema,
            modelConfig,
            executeLLMRequest: async () => { throw new Error("The LLM must not be called for an incomplete source scope."); }
        });
    }
    catch (error) { missingAssessmentError = error; }
    assert.match(missingAssessmentError?.message ?? "", /completed FindingAnalysisAssessment/);
    assert.equal(writes.length, 0, "An incomplete source population must be rejected before any graph write.");

    await assert.rejects(() => runPersistenceFirstAnalysis({
        experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows: [{
            experimentId: experiment.id,
            experimentVersion: experiment.version,
            assetReferencesJson: JSON.stringify(experiment.references),
            schemaId: schema.schemaId,
            executionId: "execution-pf-no-findings-run",
            analysisRecords: [{ assessment: { assessmentId: "assessment-without-run", findingCount: 0 }, finding: null }]
        }],
        schema,
        modelConfig,
        executeLLMRequest: async () => { throw new Error("The LLM must not be called without frozen Findings Analysis provenance."); }
    }), /missing findingsAnalysisRunId/);

    const zeroFindingResult = await runPersistenceFirstAnalysis({
    experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows: [{
            experimentId: experiment.id,
            experimentVersion: experiment.version,
            assetReferencesJson: JSON.stringify(experiment.references),
            schemaId: schema.schemaId,
            executionId: "execution-pf-zero-findings",
            analysisRecords: [{ assessment: { assessmentId: "finding-assessment-zero", findingsAnalysisRunId: "findings-run-test", findingCount: 0 }, finding: null }]
        }],
        schema,
        modelConfig,
        executeLLMRequest: async () => { throw new Error("A zero-finding assessment must not require another LLM call."); },
        now: () => "2026-12-05T19:25:00.000Z"
    });
    assert.equal(zeroFindingResult.status, "COMPLETED");
    assert.equal(zeroFindingResult.totals.patterns, 0);
    assert.equal(writes.filter(call => call.cypher === PERSIST_FINDING_PATTERN_SET_CYPHER).at(-1).parameters.snapshotRows.length, 0);
    console.log("PASS: unassessed executions are rejected, while completed zero-finding assessments produce an explicit empty PatternSet.");
}

// Identical provider payloads in separate intentional runs keep distinct
// batch/request/input-snapshot identities while retaining the same content hash.
{
    writes.length = 0;
    llmRequests.length = 0;
    const singleExecution = [{
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: schema.schemaId,
        executionId: "execution-pf-repeat",
        analysisRecords: [{ assessment: { assessmentId: "finding-assessment-pf-repeat", findingsAnalysisRunId: "findings-run-test", findingCount: 1 }, finding: {
            findingId: "finding-pf-repeat",
            category: "structural",
            targetAssetType: "schema",
            disposition: "change",
            priority: "high",
            title: "Origin is not represented independently",
            description: "The journey schema does not represent origin as an independent endpoint.",
            evidenceText: "The origin field is interpreted as a generic location.",
            recommendationTitle: "Add an origin role",
            recommendationText: "Represent origin independently from destination.",
            affectedPropertyPathsJson: '["locationName.value"]',
            relatedOutcomeIdsJson: "[]",
            confidence: 0.9
        } }]
    }];
    const singleCandidateTemplates = [{
        title: "Origin lacks an independent semantic role",
        description: "The origin endpoint is not represented independently in the journey schema.",
        interventions: [{ title: "Add an origin role", description: "Define the origin endpoint as a distinct schema member.", targetAssetType: "schema", disposition: "change", priority: "high", confidence: 0.9 }]
    }];
    const requestRunResults = [];
    for (let runIndex = 0; runIndex < 2; runIndex++) {
        const repeatedRun = await runPersistenceFirstAnalysis({
            experiment,
            executeReadQuery: fakeExecuteReadQuery,
            executeQuery: fakeExecuteQuery,
            executionRows: singleExecution,
            schema,
            modelConfig,
            executeLLMRequest: async request => {
                llmRequests.push(request);
                return {
                    transport: { success: true },
                    response: { normalised: {
                        outcome: { httpSuccess: true, finishReason: "stop" },
                        generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(buildCandidateProposalResponse(request, singleCandidateTemplates)) }],
                        performance: { tokenUsage: { promptTokens: 40, outputTokens: 25 }, totalServerMs: 100 }
                    } }
                };
            },
            waitForBoundary: async () => true,
            onEvent: () => {},
            onProgress: () => {},
            now: () => "2026-12-05T19:30:00.000Z"
        });
        assert.equal(repeatedRun.status, "COMPLETED");
        requestRunResults.push(writes.filter(call => call.cypher === PERSIST_FINDING_BATCH_REQUEST_CYPHER).at(-1));
    }
    const [firstRequestWrite, secondRequestWrite] = requestRunResults;
    assert.notEqual(firstRequestWrite.parameters.request.findingBatchRequestId, secondRequestWrite.parameters.request.findingBatchRequestId);
    assert.notEqual(firstRequestWrite.parameters.batch.findingBatchId, secondRequestWrite.parameters.batch.findingBatchId);
    assert.notEqual(firstRequestWrite.parameters.inputSnapshot.findingBatchInputSnapshotId, secondRequestWrite.parameters.inputSnapshot.findingBatchInputSnapshotId);
    assert.equal(firstRequestWrite.parameters.request.contentHash, secondRequestWrite.parameters.request.contentHash,
        "Identical request bytes should retain the same content hash across separate runs.");
    assert.equal(firstRequestWrite.parameters.inputSnapshot.contentHash, secondRequestWrite.parameters.inputSnapshot.contentHash);
    console.log("PASS: identical batch payloads across separate runs have distinct run-scoped identities and retain their shared content hash.");
}


// Unassigned snapshots receive a persisted request and attempt before the
// classification LLM call; only the validated result creates PatternOutcome.
{
    writes.length = 0;
    llmRequests.length = 0;
    const classificationEvents = [];
    const unassignedExecutionRows = [{
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: schema.schemaId,
        executionId: "execution-pf-unassigned",
        analysisRecords: [{ assessment: { assessmentId: "finding-assessment-pf-unassigned", findingsAnalysisRunId: "findings-run-test", findingCount: 1 }, finding: {
            findingId: "finding-pf-unassigned",
            category: "validation",
            targetAssetType: "guidance",
            disposition: "monitor",
            priority: "low",
            title: "Output was already consistent",
            description: "The output conforms to the schema and needs no correction.",
            recommendationTitle: "No change required",
            recommendationText: "Continue monitoring the existing behaviour.",
            affectedPropertyPathsJson: "[]",
            relatedOutcomeIdsJson: "[]"
        } }]
    }];
    const unassignedResult = await runPersistenceFirstAnalysis({
    experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows: unassignedExecutionRows,
        schema,
        modelConfig,
        executeLLMRequest: async request => {
            llmRequests.push(request);
            if (request.analysisMetadata?.stage === "unassigned_pattern_classification") {
                const requestWriteIndex = writes.findIndex(call => call.cypher === PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER);
                const attemptWriteIndex = writes.findIndex(call => call.cypher === PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER);
                assert.ok(requestWriteIndex >= 0, "PatternClassificationRequest must be committed before its LLM call.");
                assert.ok(attemptWriteIndex > requestWriteIndex, "LLMExecutionAttempt must be committed after the request and before the call.");
                assert.equal(writes[requestWriteIndex].parameters.request.findingPatternSnapshotId, request.applicationContext.patternId);
                return {
                    transport: { success: true, durationSeconds: 0.125 },
                    response: { normalised: {
                        outcome: { httpSuccess: true, finishReason: "stop" },
                        generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({ outcome: "no_issue_identified", rationale: "The output already conforms to the selected schema." }) }],
                        performance: {
                            tokenUsage: { promptTokens: 30, outputTokens: 15 },
                            timing: { totalServer: { seconds: 0.087, nanoseconds: 87000000 } }
                        }
                    } }
                };
            }
            return {
                transport: { success: true, durationSeconds: 0.2 },
                response: { normalised: {
                    outcome: { httpSuccess: true, finishReason: "stop" },
                    generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(buildCandidateProposalResponse(request, [])) }]
                } }
            };
        },
        waitForBoundary: async () => true,
        onEvent: event => classificationEvents.push(event),
        onProgress: () => {},
        now: () => "2026-12-05T19:10:00.000Z"
    });
    assert.equal(unassignedResult.status, "COMPLETED");
    assert.equal(unassignedResult.totals.candidates, 0);
    assert.equal(llmRequests.length, 2, "The batch proposal and one-pattern classification are separate calls.");
    const classificationRequestCall = writes.find(call => call.cypher === PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER);
    const classificationAttemptCall = writes.find(call => call.cypher === PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER);
    const classificationAttemptUpdateCall = writes.find(call => call.cypher === UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER);
    const outcomeCall = writes.find(call => call.cypher === PERSIST_PATTERN_OUTCOMES_CYPHER);
    assert.ok(classificationRequestCall);
    assert.ok(classificationAttemptCall);
    const findingBatchAttemptUpdate = writes.find(call => call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
    assert.equal(findingBatchAttemptUpdate.parameters.durationMs, 200,
        "When no provider duration is available, durationMs should fall back to client transport elapsed time.");
    assert.equal(findingBatchAttemptUpdate.parameters.providerDurationMs, null);
    assert.equal(findingBatchAttemptUpdate.parameters.transportDurationMs, 200);
    assert.equal(findingBatchAttemptUpdate.parameters.durationSource, "client_transport");
    assert.equal(classificationAttemptUpdateCall.parameters.requestStatus, "RESPONSE_RECEIVED");
    assert.equal(classificationAttemptUpdateCall.parameters.durationMs, 87,
        "Unassigned-pattern attempt must persist Ollama total_server duration instead of null.");
    assert.equal(classificationAttemptUpdateCall.parameters.providerDurationMs, 87);
    assert.equal(classificationAttemptUpdateCall.parameters.transportDurationMs, 125);
    assert.equal(classificationAttemptUpdateCall.parameters.durationSource, "provider_reported");
    const classificationAttemptEvent = classificationEvents.find(event =>
        event.event === "LLM request attempt completed" && event.details.stage === "unassigned_pattern_classification");
    assert.ok(classificationAttemptEvent, "Unassigned-pattern classification must log its LLM usage metrics.");
    assert.equal(classificationAttemptEvent.details.promptTokens, 30);
    assert.equal(classificationAttemptEvent.details.outputTokens, 15);
    assert.equal(classificationAttemptEvent.details.durationMs, 87);
    assert.equal(outcomeCall.parameters.outcomes[0].patternClassificationRequestId, classificationRequestCall.parameters.request.patternClassificationRequestId);
    assert.match(PERSIST_PATTERN_OUTCOMES_CYPHER, /RESULT_OF_REQUEST/);
    assert.match(PERSIST_PATTERN_OUTCOMES_CYPHER, /request\.status = "VALIDATED"/);
    console.log("PASS: unassigned-pattern classification is request-first, attempt-tracked and linked to its validated PatternOutcome.");
}

// Stop between candidate-pair requests leaves a saved, non-authoritative preview.
{
    writes.length = 0;
    llmRequests.length = 0;
    const stoppedResult = await runPersistenceFirstAnalysis({
    experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows,
        schema,
        modelConfig,
        executeLLMRequest: async request => {
            llmRequests.push(request);
            return {
                transport: { success: true },
                response: { normalised: {
                    outcome: { httpSuccess: true, finishReason: "stop" },
                    generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(buildCandidateProposalResponse(request)) }]
                } }
            };
        },
        waitForBoundary: async label => !label.startsWith("candidate comparison 1/"),
        onEvent: () => {},
        onProgress: () => {},
        now: () => "2026-12-05T19:11:00.000Z"
    });
    assert.equal(stoppedResult.status, "STOPPED_INCOMPLETE");
    assert.equal(stoppedResult.totals.candidates, 2);
    assert.equal(stoppedResult.totals.comparisons, 0);
    const previewCall = writes.find(call => call.cypher === PERSIST_GROUPING_PREVIEW_CYPHER);
    assert.ok(previewCall, "Stopping after comparison scope creation must persist a grouping preview.");
    assert.equal(previewCall.parameters.preview.complete, false);
    assert.equal(previewCall.parameters.preview.stopRequested, true);
    assert.equal(previewCall.parameters.preview.outstandingPairCount, 1);
    assert.equal(llmRequests.length, 2, "Stop at the candidate comparison boundary prevents the pair LLM call after the proposal and association stages.");
    console.log("PASS: Stop after candidate-scope creation persists a non-authoritative GroupingPreview with outstanding comparisons.");
}


// A Stop request after the final assessment but before deterministic grouping
// must preserve a complete set of assessments as a preview, not commit groups.
{
    writes.length = 0;
    llmRequests.length = 0;
    const stoppedAfterFinalAssessment = await runPersistenceFirstAnalysis({
    experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows,
        schema,
        modelConfig,
        executeLLMRequest: async request => {
            llmRequests.push(request);
            const content = request.analysisMetadata?.analysisType === "candidate_comparison"
                ? pairJudgement
                : buildCandidateProposalResponse(request);
            return {
                transport: { success: true },
                response: { normalised: {
                    outcome: { httpSuccess: true, finishReason: "stop" },
                    generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(content) }]
                } }
            };
        },
        waitForBoundary: async label => label !== "deterministic grouping",
        onEvent: () => {},
        onProgress: () => {},
        now: () => "2026-12-05T19:12:00.000Z"
    });
    assert.equal(stoppedAfterFinalAssessment.status, "STOPPED_INCOMPLETE");
    assert.equal(stoppedAfterFinalAssessment.totals.comparisons, 1);
    const preview = writes.find(call => call.cypher === PERSIST_GROUPING_PREVIEW_CYPHER);
    assert.ok(preview);
    assert.equal(preview.parameters.preview.complete, false);
    assert.equal(preview.parameters.preview.stopRequested, true);
    assert.equal(preview.parameters.preview.outstandingPairCount, 0);
    assert.equal(writes.some(call => call.cypher === PERSIST_GROUPING_RESULT_CYPHER), false,
        "The final authoritative grouping write must not happen after Stop.");
    console.log("PASS: Stop after the final pair assessment but before grouping persists a complete-evidence, non-authoritative preview.");
}

// A persistence failure after a successful provider call must not rewrite the
// successful LLMExecutionAttempt as FAILED.
{
    writes.length = 0;
    llmRequests.length = 0;
    simulatedFailures.candidatePersistence = true;
    let caught = null;
    try {
        await runPersistenceFirstAnalysis({
            experiment,
            executeReadQuery: fakeExecuteReadQuery,
            executeQuery: fakeExecuteQuery,
            executionRows,
            schema,
            modelConfig,
            executeLLMRequest: async request => {
                llmRequests.push(request);
                return {
                    transport: { success: true },
                    response: { normalised: {
                        outcome: { httpSuccess: true, finishReason: "stop" },
                        generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(buildCandidateProposalResponse(request)) }]
                    } }
                };
            },
            waitForBoundary: async () => true,
            onEvent: () => {},
            onProgress: () => {},
            now: () => "2026-12-05T19:13:00.000Z"
        });
    }
    catch (error) { caught = error; }
    finally { simulatedFailures.candidatePersistence = false; }
    assert.ok(caught);
    const attemptUpdate = writes.find(call => call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
    assert.equal(attemptUpdate.parameters.status, "SUCCEEDED");
    assert.equal(attemptUpdate.parameters.requestStatus, "RESPONSE_RECEIVED");
    assert.ok(writes.some(call => call.cypher === PERSIST_FINDING_BATCH_RESULT_CYPHER),
        "The validated response remains committed even if candidate persistence fails.");
    console.log("PASS: downstream candidate persistence failure does not misclassify a successful finding-batch LLM attempt.");
}

// A validated provider response that cannot be committed as FindingBatchResult
// remains a successful execution and is explicitly marked for result persistence.
{
    writes.length = 0;
    llmRequests.length = 0;
    simulatedFailures.findingBatchResultPersistence = true;
    let caught = null;
    try {
        await runPersistenceFirstAnalysis({
            experiment,
            executeReadQuery: fakeExecuteReadQuery,
            executeQuery: fakeExecuteQuery,
            executionRows,
            schema,
            modelConfig,
            executeLLMRequest: async request => {
                llmRequests.push(request);
                return {
                    transport: { success: true },
                    response: { normalised: {
                        outcome: { httpSuccess: true, finishReason: "stop" },
                        generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(buildCandidateProposalResponse(request)) }]
                    } }
                };
            },
            waitForBoundary: async () => true,
            onEvent: () => {},
            onProgress: () => {},
            now: () => "2026-12-05T19:13:30.000Z"
        });
    }
    catch (error) { caught = error; }
    finally { simulatedFailures.findingBatchResultPersistence = false; }
    assert.ok(caught);
    const batchAttemptUpdate = writes.find(call => call.cypher === UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER);
    const batchRequestStatusUpdate = writes.find(call => call.cypher === UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER);
    assert.equal(batchAttemptUpdate.parameters.status, "SUCCEEDED");
    assert.equal(batchAttemptUpdate.parameters.requestStatus, "RESPONSE_RECEIVED");
    assert.equal(batchRequestStatusUpdate.parameters.status, "RESULT_PERSISTENCE_PENDING");
    console.log("PASS: validated FindingBatch response remains a successful attempt when its graph result cannot be committed.");
}

// Failure to persist an unassigned PatternOutcome must retain the successful
// classification attempt and mark its request as persistence-pending.
{
    writes.length = 0;
    llmRequests.length = 0;
    simulatedFailures.patternOutcomePersistence = true;
    let caught = null;
    try {
        await runPersistenceFirstAnalysis({
            experiment,
            executeReadQuery: fakeExecuteReadQuery,
            executeQuery: fakeExecuteQuery,
            executionRows: [{
                experimentId: experiment.id,
                experimentVersion: experiment.version,
                assetReferencesJson: JSON.stringify(experiment.references),
                schemaId: schema.schemaId,
                executionId: "execution-pf-classification-persist-failure",
                analysisRecords: [{ assessment: { assessmentId: "finding-assessment-pf-classification-persist-failure", findingsAnalysisRunId: "findings-run-test", findingCount: 1 }, finding: {
                    findingId: "finding-pf-classification-persist-failure",
                    category: "validation", targetAssetType: "guidance", disposition: "monitor", priority: "low",
                    title: "No actionable issue", description: "The output is already valid.",
                    recommendationTitle: "No change", recommendationText: "Retain current behaviour.",
                    affectedPropertyPathsJson: "[]", relatedOutcomeIdsJson: "[]"
                } }]
            }],
            schema,
            modelConfig,
            executeLLMRequest: async request => {
                llmRequests.push(request);
                const content = request.analysisMetadata?.stage === "unassigned_pattern_classification"
                    ? { outcome: "no_issue_identified", rationale: "No issue is evidenced." }
                    : buildCandidateProposalResponse(request, []);
                return {
                    transport: { success: true },
                    response: { normalised: {
                        outcome: { httpSuccess: true, finishReason: "stop" },
                        generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(content) }]
                    } }
                };
            },
            waitForBoundary: async () => true,
            onEvent: () => {},
            onProgress: () => {},
            now: () => "2026-12-05T19:13:45.000Z"
        });
    }
    catch (error) { caught = error; }
    finally { simulatedFailures.patternOutcomePersistence = false; }
    assert.ok(caught);
    const classificationAttemptUpdate = writes.find(call => call.cypher === UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER);
    const requestStatusUpdate = writes.find(call => call.cypher === UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER);
    assert.equal(classificationAttemptUpdate.parameters.status, "SUCCEEDED");
    assert.equal(classificationAttemptUpdate.parameters.requestStatus, "RESPONSE_RECEIVED");
    assert.equal(requestStatusUpdate.parameters.status, "RESULT_PERSISTENCE_PENDING");
    console.log("PASS: PatternOutcome graph-write failure retains the successful classification attempt and pending request state.");
}

// A provider success followed by a RelationshipAssessment graph-write failure
// leaves the call successful and the AssessmentRequest awaiting persistence.
{
    writes.length = 0;
    llmRequests.length = 0;
    simulatedFailures.relationshipAssessmentPersistence = true;
    const incompleteResult = await runPersistenceFirstAnalysis({
    experiment,
        executeReadQuery: fakeExecuteReadQuery,
        executeQuery: fakeExecuteQuery,
        executionRows,
        schema,
        modelConfig,
        executeLLMRequest: async request => {
            llmRequests.push(request);
            const content = request.analysisMetadata?.analysisType === "candidate_comparison"
                ? pairJudgement
                : buildCandidateProposalResponse(request);
            return {
                transport: { success: true },
                response: { normalised: {
                    outcome: { httpSuccess: true, finishReason: "stop" },
                    generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(content) }]
                } }
            };
        },
        waitForBoundary: async () => true,
        onEvent: () => {},
        onProgress: () => {},
        now: () => "2026-12-05T19:14:00.000Z"
    });
    simulatedFailures.relationshipAssessmentPersistence = false;
    assert.equal(incompleteResult.status, "INCOMPLETE_ASSESSMENTS");
    const comparisonAttemptUpdate = writes.filter(call => call.cypher === UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER);
    assert.equal(comparisonAttemptUpdate.length, 1);
    assert.equal(comparisonAttemptUpdate[0].parameters.status, "SUCCEEDED");
    assert.ok(writes.some(call => call.cypher === UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER &&
        call.parameters.status === "RESULT_PERSISTENCE_PENDING"));
    assert.ok(!writes.some(call => call.cypher === UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER && call.parameters.status === "FAILED"));
    console.log("PASS: assessment persistence failure preserves the successful provider attempt and marks the request for persistence recovery.");
}
