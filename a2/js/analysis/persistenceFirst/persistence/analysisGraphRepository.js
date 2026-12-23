/* =========================================
   Persistence-first Neo4j repository.

   This repository persists immutable analysis context before LLM work begins.
   It uses parameterised Cypher exclusively and validates source coverage before
   creating dependent analytical records.
========================================= */

export const PERSIST_MODEL_CONFIG_CYPHER = `
MERGE (modelConfig:ModelConfig { configId: $modelConfig.configId })
ON CREATE SET modelConfig += $modelConfig
WITH modelConfig
WHERE modelConfig.parametersJson = $modelConfig.parametersJson
  AND modelConfig.optionsJson = $modelConfig.optionsJson
  AND coalesce(modelConfig.contextSize, -1) = coalesce($modelConfig.contextSize, -1)
RETURN modelConfig.configId AS configId,
       modelConfig.parametersJson AS parametersJson,
       modelConfig.optionsJson AS optionsJson,
       modelConfig.contextSize AS contextSize
`;

export const VERIFY_GRAPH_SCHEMA_CYPHER = `
MATCH (version:GraphSchemaVersion {
    schemaName: $schemaName,
    schemaVersion: $schemaVersion,
    targetDatabase: $databaseName
})
RETURN
    version.schemaName AS schemaName,
    version.schemaVersion AS schemaVersion,
    version.targetDatabase AS targetDatabase,
    version.installedAt AS installedAt
`;

export const CREATE_ANALYSIS_RUN_CYPHER = `
MATCH (schema:Schema { schemaId: $schemaId })
CALL {
    WITH schema
    UNWIND $executionIds AS executionId
    MATCH (execution:Execution { executionId: executionId })-[:USES_SCHEMA]->(schema)
    WHERE execution.experimentId = $experimentId
      AND toInteger(execution.experimentVersion) = $experimentVersion
      AND execution.assetReferencesJson = $analysisRun.assetReferencesJson
    RETURN collect(execution) AS executions
}
WITH schema, executions
WHERE size(executions) = size($executionIds)
MERGE (run:AnalysisRun { analysisRunId: $analysisRun.analysisRunId })
ON CREATE SET run += $analysisRun
WITH schema, run, executions
WHERE run.schemaId = $schemaId
  AND run.experimentId = $experimentId
  AND run.experimentVersion = $experimentVersion
  AND run.experimentHash = $analysisRun.experimentHash
  AND run.assetReferencesJson = $analysisRun.assetReferencesJson
  AND run.analysisScopeId = $analysisScope.analysisScopeId
  AND run.inputSnapshotId = $inputSnapshot.inputSnapshotId
MERGE (scope:AnalysisScope { analysisScopeId: $analysisScope.analysisScopeId })
ON CREATE SET scope += $analysisScope
MERGE (snapshot:InputSnapshot { inputSnapshotId: $inputSnapshot.inputSnapshotId })
ON CREATE SET snapshot += $inputSnapshot
WITH schema, run, executions, scope, snapshot
WHERE scope.executionIdsJson = $analysisScope.executionIdsJson
  AND scope.schemaId = $schemaId
  AND scope.experimentId = $experimentId
  AND scope.experimentVersion = $experimentVersion
  AND scope.experimentHash = $analysisRun.experimentHash
  AND scope.assetReferencesJson = $analysisRun.assetReferencesJson
  AND snapshot.contentHash = $inputSnapshot.contentHash
  AND snapshot.executionIdsJson = $inputSnapshot.executionIdsJson
  AND snapshot.experimentId = $experimentId
  AND snapshot.experimentVersion = $experimentVersion
  AND snapshot.experimentHash = $analysisRun.experimentHash
  AND snapshot.assetReferencesJson = $analysisRun.assetReferencesJson
MERGE (run)-[:ANALYSES_SCHEMA]->(schema)
MERGE (run)-[:HAS_SCOPE]->(scope)
MERGE (run)-[:HAS_INPUT_SNAPSHOT]->(snapshot)
CALL {
    WITH scope, executions
    UNWIND executions AS execution
    MERGE (scope)-[:INCLUDES_EXECUTION]->(execution)
    RETURN count(execution) AS linkedExecutionCount
}
RETURN
    run.analysisRunId AS analysisRunId,
    scope.analysisScopeId AS analysisScopeId,
    snapshot.inputSnapshotId AS inputSnapshotId,
    size(executions) AS matchedExecutionCount,
    linkedExecutionCount
`;

export const PERSIST_FINDING_PATTERN_SET_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
MERGE (rule:PatternMatchingRuleVersion {
    patternMatchingRuleVersionId: $matchingRule.patternMatchingRuleVersionId
})
ON CREATE SET rule += $matchingRule
WITH run, rule
WHERE rule.version = $matchingRule.version
MERGE (patternSet:FindingPatternSet { findingPatternSetId: $patternSet.findingPatternSetId })
ON CREATE SET patternSet += $patternSet
WITH run, rule, patternSet
WHERE patternSet.patternSetKey = $patternSet.patternSetKey
MERGE (run)-[:HAS_PATTERN_SET]->(patternSet)
MERGE (patternSet)-[:USES_PATTERN_MATCHING_RULE]->(rule)
CALL {
    WITH run, patternSet
    UNWIND $snapshotRows AS snapshotRow
    CALL {
        WITH snapshotRow
        UNWIND snapshotRow.sourceOccurrences AS occurrence
        MATCH (execution:Execution { executionId: occurrence.executionId })
            -[:HAS_ASSESSMENT]->(:FindingAnalysisAssessment)
            -[:IDENTIFIES]->(finding:Finding { findingId: occurrence.findingId })
        RETURN collect(occurrence) AS sourceRows
    }
    // Keep patternSet explicitly in every projection. If it is dropped here,
    // MERGE (patternSet)-[...] can bind a new anonymous node instead of the
    // previously matched FindingPatternSet.
    WITH run, patternSet, snapshotRow, sourceRows
    WHERE size(sourceRows) = size(snapshotRow.sourceOccurrences)
    MERGE (pattern:FindingPattern { findingPatternId: snapshotRow.pattern.findingPatternId })
    ON CREATE SET pattern += snapshotRow.pattern
    WITH run, patternSet, snapshotRow, sourceRows, pattern
    WHERE pattern.patternIdentityKey = snapshotRow.pattern.patternIdentityKey
    MERGE (snapshot:FindingPatternSnapshot {
        findingPatternSnapshotId: snapshotRow.snapshot.findingPatternSnapshotId
    })
    ON CREATE SET snapshot += snapshotRow.snapshot
    WITH run, patternSet, snapshotRow, sourceRows, pattern, snapshot
    WHERE snapshot.snapshotKey = snapshotRow.snapshot.snapshotKey
      AND snapshot.findingPatternId = pattern.findingPatternId
      AND snapshot.analysisRunId = run.analysisRunId
    MERGE (pattern)-[:HAS_SNAPSHOT]->(snapshot)
    MERGE (patternSet)-[:CONTAINS_PATTERN_SNAPSHOT]->(snapshot)
    CALL {
        WITH snapshot, sourceRows
        UNWIND sourceRows AS sourceRow
        MATCH (sourceFinding:Finding { findingId: sourceRow.findingId })
        MERGE (snapshot)-[sourceRel:INCLUDES_FINDING {
            sourceExecutionId: sourceRow.executionId
        }]->(sourceFinding)
        ON CREATE SET sourceRel.confidence = sourceRow.confidence
        RETURN count(sourceFinding) AS linkedSourceOccurrenceCount
    }
    RETURN
        count(DISTINCT pattern) AS logicalPatternCount,
        count(DISTINCT snapshot) AS snapshotCount,
        coalesce(sum(snapshot.occurrenceCount), 0) AS findingOccurrenceCount
}
RETURN
    run.analysisRunId AS analysisRunId,
    patternSet.findingPatternSetId AS findingPatternSetId,
    logicalPatternCount,
    snapshotCount,
    findingOccurrenceCount
`;

export const PERSIST_FINDING_BATCH_REQUEST_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
MATCH (modelConfig:ModelConfig { configId: $request.modelConfigId })
MERGE (model:Model { provider: $request.provider, modelTag: $request.modelTag })
UNWIND $patternSnapshotIds AS snapshotId
MATCH (snapshot:FindingPatternSnapshot {
    findingPatternSnapshotId: snapshotId,
    analysisRunId: $analysisRunId
})
WITH run, modelConfig, model, collect(snapshot) AS snapshots
WHERE size(snapshots) = size($patternSnapshotIds)
MERGE (batch:FindingBatch { findingBatchId: $batch.findingBatchId })
ON CREATE SET batch += $batch
MERGE (inputSnapshot:FindingBatchInputSnapshot {
    findingBatchInputSnapshotId: $inputSnapshot.findingBatchInputSnapshotId
})
ON CREATE SET inputSnapshot += $inputSnapshot
MERGE (request:FindingBatchRequest { findingBatchRequestId: $request.findingBatchRequestId })
ON CREATE SET request += $request
WITH run, modelConfig, model, snapshots, batch, inputSnapshot, request
WHERE batch.analysisRunId = run.analysisRunId
  AND batch.batchKey = $batch.batchKey
  AND inputSnapshot.contentHash = $inputSnapshot.contentHash
  AND request.requestKey = $request.requestKey
  AND request.analysisRunId = run.analysisRunId
  AND request.findingBatchId = batch.findingBatchId
  AND request.modelConfigId = modelConfig.configId
  AND request.requestJson = $request.requestJson
MERGE (run)-[:HAS_FINDING_BATCH]->(batch)
MERGE (batch)-[:HAS_INPUT_SNAPSHOT]->(inputSnapshot)
MERGE (batch)-[:HAS_REQUEST]->(request)
MERGE (request)-[:USES_MODEL_CONFIG]->(modelConfig)
MERGE (request)-[:USES_MODEL]->(model)
FOREACH (snapshot IN snapshots |
    MERGE (inputSnapshot)-[:INCLUDES_PATTERN_SNAPSHOT]->(snapshot)
)
RETURN
    batch.findingBatchId AS findingBatchId,
    request.findingBatchRequestId AS findingBatchRequestId,
    size(snapshots) AS patternSnapshotCount
`;


export const PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER = `
MATCH (request:FindingBatchRequest { findingBatchRequestId: $findingBatchRequestId })
WHERE request.status IN ["PENDING", "IN_PROGRESS", "FAILED", "RESPONSE_RECEIVED"]
MERGE (attempt:LLMExecutionAttempt { llmExecutionAttemptId: $attempt.llmExecutionAttemptId })
ON CREATE SET attempt += $attempt
WITH request, attempt
WHERE attempt.findingBatchRequestId = request.findingBatchRequestId
MERGE (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt)
SET request.status = "IN_PROGRESS",
    request.statusUpdatedAt = $attempt.startedAt
RETURN request.findingBatchRequestId AS findingBatchRequestId,
       attempt.llmExecutionAttemptId AS llmExecutionAttemptId
`;

export const UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER = `
MATCH (attempt:LLMExecutionAttempt { llmExecutionAttemptId: $llmExecutionAttemptId })
SET attempt.status = $status,
    attempt.completedAt = $completedAt,
    attempt.errorCategory = $errorCategory,
    attempt.errorMessage = $errorMessage,
    attempt.finishReason = $finishReason,
    attempt.promptTokens = $promptTokens,
    attempt.outputTokens = $outputTokens,
    attempt.durationMs = $durationMs,
    attempt.providerDurationMs = $providerDurationMs,
    attempt.transportDurationMs = $transportDurationMs,
    attempt.durationSource = $durationSource,
    attempt.responseJson = $responseJson,
    attempt.responseText = $responseText,
    attempt.responseContentHash = $responseContentHash,
    attempt.isValidationFailure = $isValidationFailure,
    attempt.validationFailureEventId = $validationFailureEventId,
    attempt.validationFailureCode = $validationFailureCode,
    attempt.validationFailureSummary = $validationFailureSummary,
    attempt.validationFailureDetailsJson = $validationFailureDetailsJson,
    attempt.validationFailureAt = $validationFailureAt,
    attempt.affectedCandidateRefsJson = $affectedCandidateRefsJson,
    attempt.affectedCandidateIdsJson = $affectedCandidateIdsJson,
    attempt.affectedPatternRefsJson = $affectedPatternRefsJson,
    attempt.affectedPatternSnapshotIdsJson = $affectedPatternSnapshotIdsJson,
    attempt.affectedEvidenceRefsJson = $affectedEvidenceRefsJson
WITH attempt
MATCH (request:FindingBatchRequest)-[:HAS_EXECUTION_ATTEMPT]->(attempt)
SET request.status = $requestStatus,
    request.statusUpdatedAt = $completedAt
RETURN attempt.llmExecutionAttemptId AS llmExecutionAttemptId,
       attempt.status AS status,
       request.findingBatchRequestId AS findingBatchRequestId
`;

export const UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER = `
MATCH (request:FindingBatchRequest { findingBatchRequestId: $findingBatchRequestId })
WHERE request.status IN ["RESPONSE_RECEIVED", "RESULT_PERSISTENCE_PENDING"]
SET request.status = $status,
    request.statusUpdatedAt = $updatedAt,
    request.lastPersistenceError = $errorMessage
RETURN request.findingBatchRequestId AS findingBatchRequestId,
       request.status AS status
`;

export const PERSIST_FINDING_BATCH_RESULT_CYPHER = `
MATCH (batch:FindingBatch { findingBatchId: $findingBatchId })
MATCH (batch)-[:HAS_REQUEST]->(request:FindingBatchRequest { findingBatchRequestId: $findingBatchRequestId })
WHERE batch.analysisRunId = $analysisRunId
MERGE (result:FindingBatchResult { findingBatchResultId: $findingBatchResult.findingBatchResultId })
ON CREATE SET result += $findingBatchResult
WITH batch, request, result
WHERE result.findingBatchRequestId = request.findingBatchRequestId
  AND result.contentHash = $findingBatchResult.contentHash
MERGE (request)-[:HAS_VALIDATED_RESULT]->(result)
MERGE (batch)-[:HAS_RESULT]->(result)
SET request.status = "VALIDATED",
    request.statusUpdatedAt = $findingBatchResult.validatedAt
RETURN
    result.findingBatchResultId AS findingBatchResultId,
    request.findingBatchRequestId AS findingBatchRequestId,
    batch.findingBatchId AS findingBatchId
`;

export const PERSIST_CANDIDATE_RECORDS_CYPHER = `
MATCH (result:FindingBatchResult { findingBatchResultId: $findingBatchResultId })
CALL {
    WITH result
    UNWIND $patternAssessmentRows AS row
    MATCH (snapshot:FindingPatternSnapshot { findingPatternSnapshotId: row.findingPatternSnapshotId })
    WHERE snapshot.analysisRunId = result.analysisRunId
    MERGE (assessment:FindingPatternAssessment { findingPatternAssessmentId: row.findingPatternAssessmentId })
    ON CREATE SET assessment += row
    WITH result, snapshot, assessment, row
    WHERE assessment.assessmentKey = row.assessmentKey
      AND assessment.findingBatchResultId = result.findingBatchResultId
      AND assessment.findingPatternSnapshotId = snapshot.findingPatternSnapshotId
    MERGE (result)-[:HAS_PATTERN_ASSESSMENT]->(assessment)
    MERGE (assessment)-[:ASSESSES_PATTERN_SNAPSHOT]->(snapshot)
    RETURN count(assessment) AS patternAssessmentCount
}
CALL {
    WITH result
    UNWIND $candidateRows AS row
    MERGE (candidate:Candidate { candidateId: row.candidateId })
    ON CREATE SET candidate += row
    WITH result, candidate, row
    WHERE candidate.proposalKey = row.proposalKey
      AND candidate.findingBatchResultId = result.findingBatchResultId
    MERGE (result)-[:PROPOSED_CANDIDATE]->(candidate)
    RETURN count(DISTINCT candidate) AS candidateCount
}
CALL {
    WITH result
    UNWIND $patternAssociations AS row
    MATCH (candidate:Candidate { candidateId: row.candidateId })
    MATCH (snapshot:FindingPatternSnapshot { findingPatternSnapshotId: row.findingPatternSnapshotId })
    MATCH (assessment:FindingPatternAssessment { findingPatternAssessmentId: row.findingPatternAssessmentId })
    WHERE candidate.analysisRunId = result.analysisRunId
      AND snapshot.analysisRunId = result.analysisRunId
      AND assessment.analysisRunId = result.analysisRunId
      AND assessment.findingPatternSnapshotId = snapshot.findingPatternSnapshotId
    MERGE (association:CandidatePatternAssociation {
        candidatePatternAssociationId: row.candidatePatternAssociationId
    })
    ON CREATE SET association += row
    WITH candidate, snapshot, association, row
    WHERE association.associationKey = row.associationKey
    MERGE (candidate)-[:HAS_PATTERN_ASSOCIATION]->(association)
    MERGE (association)-[:ASSOCIATES_PATTERN_SNAPSHOT]->(snapshot)
    MERGE (assessment)-[:HAS_CANDIDATE_ASSOCIATION]->(association)
    // DERIVED_FROM is the candidate's direct-support provenance only.
    // Contextual and counter-evidence remain available through the typed
    // CandidatePatternAssociation path and must not appear as support links.
    FOREACH (_ IN CASE WHEN row.associationRole = "DIRECT_SUPPORT" THEN [1] ELSE [] END |
        MERGE (candidate)-[:DERIVED_FROM]->(snapshot)
    )
    RETURN count(association) AS patternAssociationCount
}
CALL {
    WITH result
    UNWIND $categoryAssignments AS row
    MATCH (candidate:Candidate { candidateId: row.candidateId })
    WHERE candidate.analysisRunId = result.analysisRunId
    MERGE (assignment:CandidateCategoryAssignment {
        candidateCategoryAssignmentId: row.candidateCategoryAssignmentId
    })
    ON CREATE SET assignment += row
    WITH candidate, assignment, row
    WHERE assignment.candidateCategoryAssignmentKey = row.candidateCategoryAssignmentKey
    MERGE (candidate)-[:HAS_CATEGORY_ASSIGNMENT]->(assignment)
    CALL {
        WITH assignment, row
        UNWIND row.sourcePatternSnapshotIds AS snapshotId
        MATCH (snapshot:FindingPatternSnapshot { findingPatternSnapshotId: snapshotId })
        MERGE (assignment)-[:DERIVED_FROM]->(snapshot)
        RETURN count(snapshot) AS sourceSnapshotCount
    }
    RETURN count(DISTINCT assignment) AS categoryAssignmentCount,
           sum(sourceSnapshotCount) AS categorySourceSnapshotCount
}
CALL {
    WITH result
    UNWIND $interventionProposals AS row
    MATCH (candidate:Candidate { candidateId: row.candidateId })
    WHERE candidate.analysisRunId = result.analysisRunId
    MERGE (intervention:InterventionProposal { interventionProposalId: row.interventionProposalId })
    ON CREATE SET intervention += row
    WITH candidate, intervention, row
    WHERE intervention.proposalKey = row.proposalKey
    MERGE (candidate)-[:PROPOSES_INTERVENTION]->(intervention)
    RETURN count(intervention) AS interventionProposalCount
}
RETURN
    result.findingBatchResultId AS findingBatchResultId,
    coalesce(patternAssessmentCount, 0) AS patternAssessmentCount,
    candidateCount,
    patternAssociationCount,
    coalesce(categoryAssignmentCount, 0) AS categoryAssignmentCount,
    coalesce(categorySourceSnapshotCount, 0) AS categorySourceSnapshotCount,
    interventionProposalCount
`;

export const PERSIST_COMPARISON_SCOPE_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
CALL {
    WITH run
    UNWIND $candidateIds AS candidateId
    MATCH (candidate:Candidate { candidateId: candidateId })
    WHERE candidate.analysisRunId = run.analysisRunId
    RETURN collect(candidate) AS candidates
}
WITH run, candidates
WHERE size(candidates) = size($candidateIds)
MERGE (scope:ComparisonScope { comparisonScopeId: $comparisonScope.comparisonScopeId })
ON CREATE SET scope += $comparisonScope
WITH run, scope, candidates
WHERE scope.candidateIdsJson = $comparisonScope.candidateIdsJson
  AND scope.policyVersion = $comparisonScope.policyVersion
MERGE (run)-[:HAS_COMPARISON_SCOPE]->(scope)
CALL {
    WITH scope, candidates
    UNWIND candidates AS candidate
    MERGE (scope)-[:INCLUDES_CANDIDATE]->(candidate)
    RETURN count(candidate) AS includedCandidateCount
}
CALL {
    WITH scope
    UNWIND $pairRows AS row
    MATCH (scope)-[:INCLUDES_CANDIDATE]->(leftCandidate:Candidate { candidateId: row.participants[0].candidateId })
    MATCH (scope)-[:INCLUDES_CANDIDATE]->(rightCandidate:Candidate { candidateId: row.participants[1].candidateId })
    WHERE leftCandidate.analysisRunId = scope.analysisRunId
      AND rightCandidate.analysisRunId = scope.analysisRunId
    MERGE (subject:RelationshipSubject { relationshipSubjectId: row.subject.relationshipSubjectId })
    ON CREATE SET subject += row.subject
    WITH scope, row, leftCandidate, rightCandidate, subject
    WHERE subject.subjectKey = row.subject.subjectKey
    MERGE (subject)-[:HAS_PARTICIPANT { participantRole: row.participants[0].participantRole }]->(leftCandidate)
    MERGE (subject)-[:HAS_PARTICIPANT { participantRole: row.participants[1].participantRole }]->(rightCandidate)
    MERGE (decision:PairSelectionDecision { pairSelectionDecisionId: row.decision.pairSelectionDecisionId })
    ON CREATE SET decision += row.decision
    WITH scope, row, subject, decision
    WHERE decision.pairKey = row.decision.pairKey
    MERGE (scope)-[:HAS_PAIR_SELECTION]->(decision)
    MERGE (decision)-[:SELECTS_SUBJECT]->(subject)
    RETURN count(decision) AS pairSelectionCount
}
RETURN
    scope.comparisonScopeId AS comparisonScopeId,
    includedCandidateCount,
    pairSelectionCount
`;

export const PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER = `
MERGE (logic:JudgementLogicVersion {
    judgementLogicVersionId: $judgementLogicVersion.judgementLogicVersionId
})
ON CREATE SET logic += $judgementLogicVersion
WITH logic
WHERE logic.logicKey = $judgementLogicVersion.logicKey
  AND logic.contentHash = $judgementLogicVersion.contentHash
  AND logic.definitionJson = $judgementLogicVersion.definitionJson
RETURN logic.judgementLogicVersionId AS judgementLogicVersionId,
       logic.contentHash AS contentHash,
       logic.version AS version
`;

export const PERSIST_ASSESSMENT_REQUEST_CYPHER = `
MATCH (scope:ComparisonScope { comparisonScopeId: $campaign.comparisonScopeId })
MATCH (logic:JudgementLogicVersion { judgementLogicVersionId: $campaign.judgementLogicVersionId })
MATCH (modelConfig:ModelConfig { configId: $campaign.modelConfigId })
MERGE (model:Model { provider: $campaign.modelProvider, modelTag: $campaign.modelTag })
MATCH (scope)-[:HAS_PAIR_SELECTION]->(:PairSelectionDecision)-[:SELECTS_SUBJECT]->
      (subject:RelationshipSubject { relationshipSubjectId: $request.relationshipSubjectId })
MERGE (campaign:AssessmentCampaign { assessmentCampaignId: $campaign.assessmentCampaignId })
ON CREATE SET campaign += $campaign
WITH scope, logic, modelConfig, model, subject, campaign
WHERE campaign.campaignKey = $campaign.campaignKey
  AND campaign.modelProvider = $campaign.modelProvider
  AND campaign.modelTag = $campaign.modelTag
MERGE (evidence:EvidenceSnapshot { evidenceSnapshotId: $evidenceSnapshot.evidenceSnapshotId })
ON CREATE SET evidence += $evidenceSnapshot
WITH scope, logic, modelConfig, model, subject, campaign, evidence
WHERE evidence.contentHash = $evidenceSnapshot.contentHash
MERGE (request:AssessmentRequest { assessmentRequestId: $request.assessmentRequestId })
ON CREATE SET request += $request
WITH scope, logic, modelConfig, model, subject, campaign, evidence, request
WHERE request.requestKey = $request.requestKey
  AND request.assessmentCampaignId = campaign.assessmentCampaignId
  AND request.relationshipSubjectId = subject.relationshipSubjectId
  AND request.evidenceSnapshotId = evidence.evidenceSnapshotId
  AND request.judgementLogicVersionId = campaign.judgementLogicVersionId
  AND request.modelConfigId = campaign.modelConfigId
  AND request.expectedOutputContractVersion = campaign.expectedOutputContractVersion
MERGE (campaign)-[:ASSESSES_SCOPE]->(scope)
MERGE (campaign)-[:USES_JUDGEMENT_LOGIC]->(logic)
MERGE (campaign)-[:USES_MODEL_CONFIG]->(modelConfig)
MERGE (campaign)-[:USES_MODEL]->(model)
MERGE (campaign)-[:HAS_ASSESSMENT_REQUEST]->(request)
MERGE (request)-[:ASSESSES_SUBJECT]->(subject)
MERGE (request)-[:USES_EVIDENCE_SNAPSHOT]->(evidence)
MERGE (subject)-[:HAS_EVIDENCE_SNAPSHOT]->(evidence)
RETURN
    campaign.assessmentCampaignId AS assessmentCampaignId,
    request.assessmentRequestId AS assessmentRequestId,
    subject.relationshipSubjectId AS relationshipSubjectId,
    evidence.evidenceSnapshotId AS evidenceSnapshotId
`;

export const PERSIST_LLM_EXECUTION_ATTEMPT_CYPHER = `
MATCH (request:AssessmentRequest { assessmentRequestId: $assessmentRequestId })
WHERE request.status IN ["PENDING", "IN_PROGRESS"]
MERGE (attempt:LLMExecutionAttempt { llmExecutionAttemptId: $attempt.llmExecutionAttemptId })
ON CREATE SET attempt += $attempt
WITH request, attempt
WHERE attempt.assessmentRequestId = request.assessmentRequestId
MERGE (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt)
SET request.status = "IN_PROGRESS",
    request.statusUpdatedAt = $attempt.startedAt
RETURN request.assessmentRequestId AS assessmentRequestId,
       attempt.llmExecutionAttemptId AS llmExecutionAttemptId
`;

export const UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER = `
MATCH (request:AssessmentRequest { assessmentRequestId: $assessmentRequestId })
WHERE request.status IN ["IN_PROGRESS", "RESULT_PERSISTENCE_PENDING"]
SET request.status = $status,
    request.statusUpdatedAt = $updatedAt,
    request.lastPersistenceError = $errorMessage
RETURN request.assessmentRequestId AS assessmentRequestId,
       request.status AS status
`;

export const UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER = `
MATCH (attempt:LLMExecutionAttempt { llmExecutionAttemptId: $llmExecutionAttemptId })
SET attempt.status = $status,
    attempt.completedAt = $completedAt,
    attempt.errorCategory = $errorCategory,
    attempt.errorMessage = $errorMessage,
    attempt.finishReason = $finishReason,
    attempt.promptTokens = $promptTokens,
    attempt.outputTokens = $outputTokens,
    attempt.durationMs = $durationMs,
    attempt.providerDurationMs = $providerDurationMs,
    attempt.transportDurationMs = $transportDurationMs,
    attempt.durationSource = $durationSource,
    attempt.responseJson = $responseJson,
    attempt.responseText = $responseText,
    attempt.responseContentHash = $responseContentHash
WITH attempt
MATCH (request:AssessmentRequest)-[:HAS_EXECUTION_ATTEMPT]->(attempt)
FOREACH (_ IN CASE WHEN $requestStatus IS NULL THEN [] ELSE [1] END |
    SET request.status = $requestStatus,
        request.statusUpdatedAt = $completedAt
)
RETURN attempt.llmExecutionAttemptId AS llmExecutionAttemptId,
       attempt.status AS status
`;

export const PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER = `
MATCH (request:AssessmentRequest { assessmentRequestId: $assessment.assessmentRequestId })
MATCH (subject:RelationshipSubject { relationshipSubjectId: $assessment.relationshipSubjectId })
MATCH (evidence:EvidenceSnapshot { evidenceSnapshotId: $assessment.evidenceSnapshotId })
CALL {
    WITH request
    UNWIND $llmExecutionAttemptIds AS attemptId
    MATCH (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt:LLMExecutionAttempt {
        llmExecutionAttemptId: attemptId,
        status: "SUCCEEDED"
    })
    RETURN collect(attempt) AS attempts
}
WITH request, subject, evidence, attempts
WHERE size(attempts) = size($llmExecutionAttemptIds)
MERGE (assessment:RelationshipAssessment { relationshipAssessmentId: $assessment.relationshipAssessmentId })
ON CREATE SET assessment += $assessment
WITH request, subject, evidence, attempts, assessment
WHERE assessment.assessmentRequestId = request.assessmentRequestId
  AND assessment.outcome = $assessment.outcome
MERGE (request)-[:HAS_ASSESSMENT]->(assessment)
MERGE (assessment)-[:ASSESSES_SUBJECT]->(subject)
MERGE (assessment)-[:BASED_ON_EVIDENCE]->(evidence)
FOREACH (attempt IN attempts |
    MERGE (assessment)-[:USES_EXECUTION_ATTEMPT]->(attempt)
)
SET request.status = "COMPLETED",
    request.statusUpdatedAt = $assessment.assessedAt
RETURN assessment.relationshipAssessmentId AS relationshipAssessmentId,
       assessment.assessmentRequestId AS assessmentRequestId,
       size(attempts) AS executionAttemptCount
`;



export const PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
MATCH (snapshot:FindingPatternSnapshot {
    findingPatternSnapshotId: $request.findingPatternSnapshotId,
    analysisRunId: $analysisRunId
})
MATCH (modelConfig:ModelConfig { configId: $request.modelConfigId })
MERGE (model:Model { provider: $request.provider, modelTag: $request.modelTag })
MERGE (request:PatternClassificationRequest { patternClassificationRequestId: $request.patternClassificationRequestId })
ON CREATE SET request += $request
WITH run, snapshot, modelConfig, model, request
WHERE request.requestKey = $request.requestKey
  AND request.analysisRunId = run.analysisRunId
  AND request.findingPatternSnapshotId = snapshot.findingPatternSnapshotId
MERGE (run)-[:HAS_PATTERN_CLASSIFICATION_REQUEST]->(request)
MERGE (request)-[:CLASSIFIES_PATTERN]->(snapshot)
MERGE (request)-[:USES_MODEL_CONFIG]->(modelConfig)
MERGE (request)-[:USES_MODEL]->(model)
RETURN request.patternClassificationRequestId AS patternClassificationRequestId,
       snapshot.findingPatternSnapshotId AS findingPatternSnapshotId
`;

export const PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER = `
MATCH (request:PatternClassificationRequest { patternClassificationRequestId: $patternClassificationRequestId })
WHERE request.status IN ["PENDING", "IN_PROGRESS"]
MERGE (attempt:LLMExecutionAttempt { llmExecutionAttemptId: $attempt.llmExecutionAttemptId })
ON CREATE SET attempt += $attempt
WITH request, attempt
WHERE attempt.patternClassificationRequestId = request.patternClassificationRequestId
MERGE (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt)
SET request.status = "IN_PROGRESS",
    request.statusUpdatedAt = $attempt.startedAt
RETURN request.patternClassificationRequestId AS patternClassificationRequestId,
       attempt.llmExecutionAttemptId AS llmExecutionAttemptId
`;

export const UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER = `
MATCH (attempt:LLMExecutionAttempt { llmExecutionAttemptId: $llmExecutionAttemptId })
SET attempt.status = $status,
    attempt.completedAt = $completedAt,
    attempt.errorCategory = $errorCategory,
    attempt.errorMessage = $errorMessage,
    attempt.finishReason = $finishReason,
    attempt.promptTokens = $promptTokens,
    attempt.outputTokens = $outputTokens,
    attempt.durationMs = $durationMs,
    attempt.providerDurationMs = $providerDurationMs,
    attempt.transportDurationMs = $transportDurationMs,
    attempt.durationSource = $durationSource,
    attempt.responseJson = $responseJson,
    attempt.responseText = $responseText,
    attempt.responseContentHash = $responseContentHash
WITH attempt
MATCH (request:PatternClassificationRequest)-[:HAS_EXECUTION_ATTEMPT]->(attempt)
SET request.status = $requestStatus,
    request.statusUpdatedAt = $completedAt
RETURN attempt.llmExecutionAttemptId AS llmExecutionAttemptId,
       attempt.status AS status,
       request.patternClassificationRequestId AS patternClassificationRequestId
`;

export const UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER = `
MATCH (request:PatternClassificationRequest { patternClassificationRequestId: $patternClassificationRequestId })
WHERE request.status IN ["RESPONSE_RECEIVED", "RESULT_PERSISTENCE_PENDING"]
SET request.status = $status,
    request.statusUpdatedAt = $updatedAt,
    request.lastPersistenceError = $errorMessage
RETURN request.patternClassificationRequestId AS patternClassificationRequestId,
       request.status AS status
`;

export const PERSIST_PATTERN_OUTCOMES_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
UNWIND $outcomes AS row
MATCH (snapshot:FindingPatternSnapshot {
    findingPatternSnapshotId: row.findingPatternSnapshotId,
    analysisRunId: $analysisRunId
})
CALL {
    WITH run, snapshot, row
    OPTIONAL MATCH (request:PatternClassificationRequest {
        patternClassificationRequestId: row.patternClassificationRequestId
    })
    WITH run, snapshot, row, request
    WHERE row.patternClassificationRequestId IS NULL
       OR (request IS NOT NULL
           AND request.analysisRunId = run.analysisRunId
           AND request.findingPatternSnapshotId = snapshot.findingPatternSnapshotId
           AND request.status IN ["RESPONSE_RECEIVED", "VALIDATED"])
    RETURN count(request) AS matchingClassificationRequestCount
}
WITH run, snapshot, row, matchingClassificationRequestCount
WHERE matchingClassificationRequestCount = CASE WHEN row.patternClassificationRequestId IS NULL THEN 0 ELSE 1 END
MERGE (outcome:PatternOutcome { patternOutcomeId: row.patternOutcomeId })
ON CREATE SET outcome += row
WITH run, snapshot, outcome, row
WHERE outcome.outcomeKey = row.outcomeKey
  AND outcome.findingPatternSnapshotId = snapshot.findingPatternSnapshotId
MERGE (run)-[:HAS_PATTERN_OUTCOME]->(outcome)
MERGE (outcome)-[:CLASSIFIES_PATTERN]->(snapshot)
CALL {
    WITH run, outcome, row
    OPTIONAL MATCH (request:PatternClassificationRequest {
        patternClassificationRequestId: row.patternClassificationRequestId
    })
    FOREACH (_ IN CASE WHEN request IS NULL THEN [] ELSE [1] END |
        SET request.status = "VALIDATED",
            request.statusUpdatedAt = row.classifiedAt
        MERGE (outcome)-[:RESULT_OF_REQUEST]->(request)
    )
    RETURN count(request) AS classificationRequestCount
}
CALL {
    WITH outcome, row
    UNWIND row.candidateIds AS candidateId
    MATCH (candidate:Candidate { candidateId: candidateId })
    WHERE candidate.analysisRunId = $analysisRunId
    MERGE (outcome)-[:ASSOCIATED_WITH_CANDIDATE]->(candidate)
    RETURN count(candidate) AS associatedCandidateCount
}
RETURN count(outcome) AS outcomeCount,
       coalesce(sum(associatedCandidateCount), 0) AS associatedCandidateCount,
       coalesce(sum(classificationRequestCount), 0) AS classificationRequestCount
`;

export const PERSIST_GROUPING_RESULT_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
MATCH (scope:ComparisonScope { comparisonScopeId: $comparisonScopeId })
MERGE (logic:GroupingPolicyVersion { groupingPolicyVersionId: $policy.groupingPolicyVersionId })
ON CREATE SET logic += $policy
MERGE (selection:AssessmentSelection { assessmentSelectionId: $selection.assessmentSelectionId })
ON CREATE SET selection += $selection
WITH run, scope, logic, selection
WHERE selection.selectionKey = $selection.selectionKey
  AND logic.version = $policy.version
  AND logic.definitionJson = $policy.definitionJson
MERGE (groupingRun:GroupingRun { groupingRunId: $groupingRun.groupingRunId })
ON CREATE SET groupingRun += $groupingRun
WITH run, scope, logic, selection, groupingRun
WHERE groupingRun.analysisRunId = run.analysisRunId
  AND groupingRun.comparisonScopeId = scope.comparisonScopeId
  AND groupingRun.assessmentSelectionId = selection.assessmentSelectionId
MERGE (result:GroupingResult { groupingResultId: $groupingResult.groupingResultId })
ON CREATE SET result += $groupingResult
WITH run, scope, logic, selection, groupingRun, result
WHERE result.groupingRunId = groupingRun.groupingRunId
MERGE (groupingRun)-[:USES_ASSESSMENT_SELECTION]->(selection)
MERGE (groupingRun)-[:APPLIES_GROUPING_POLICY]->(logic)
MERGE (groupingRun)-[:PRODUCES_GROUPING_RESULT]->(result)
MERGE (run)-[:HAS_GROUPING_RUN]->(groupingRun)
CALL {
    WITH selection
    UNWIND $assessmentIds AS assessmentId
    MATCH (assessment:RelationshipAssessment { relationshipAssessmentId: assessmentId })
    MERGE (selection)-[:INCLUDES_ASSESSMENT]->(assessment)
    RETURN count(assessment) AS selectedAssessmentCount
}
CALL {
    WITH groupingRun, result
    UNWIND $issueGroups AS row
    MERGE (group:IssueGroup { issueGroupId: row.issueGroupId })
    ON CREATE SET group += row
    WITH groupingRun, result, group, row
    WHERE group.groupingRunId = groupingRun.groupingRunId
      AND group.groupKey = row.groupKey
    MERGE (groupingRun)-[:HAS_ISSUE_GROUP]->(group)
    MERGE (result)-[:CONTAINS_ISSUE_GROUP]->(group)
    RETURN count(group) AS groupCount
}
CALL {
    WITH groupingRun
    UNWIND $memberships AS row
    MATCH (group:IssueGroup { issueGroupId: row.issueGroupId, groupingRunId: groupingRun.groupingRunId })
    MATCH (candidate:Candidate { candidateId: row.candidateId })
    WHERE candidate.analysisRunId = $analysisRunId
    MERGE (membership:GroupMembership { groupMembershipId: row.groupMembershipId })
    ON CREATE SET membership += row
    WITH group, candidate, membership, row
    WHERE membership.membershipKey = row.membershipKey
    MERGE (group)-[:HAS_MEMBERSHIP]->(membership)
    MERGE (membership)-[:INCLUDES_CANDIDATE]->(candidate)
    RETURN count(membership) AS membershipCount
}
CALL {
    WITH groupingRun, result
    UNWIND $conflicts AS row
    MERGE (conflict:GroupingConflict { groupingConflictId: row.groupingConflictId })
    ON CREATE SET conflict += row
    WITH groupingRun, result, conflict, row
    WHERE conflict.groupingRunId = groupingRun.groupingRunId
      AND conflict.candidateIdsJson = row.candidateIdsJson
      AND conflict.conflictsJson = row.conflictsJson
    MERGE (groupingRun)-[:HAS_GROUPING_CONFLICT]->(conflict)
    MERGE (result)-[:CONTAINS_GROUPING_CONFLICT]->(conflict)
    CALL {
        WITH conflict, row
        UNWIND row.candidateIds AS candidateId
        MATCH (candidate:Candidate { candidateId: candidateId })
        MERGE (conflict)-[:INVOLVES_CANDIDATE]->(candidate)
        RETURN count(candidate) AS conflictCandidateCount
    }
    RETURN count(conflict) AS conflictCount
}
CALL {
    WITH groupingRun, result
    UNWIND $candidateDispositions AS row
    MATCH (candidate:Candidate { candidateId: row.candidateId })
    WHERE candidate.analysisRunId = $analysisRunId
    MERGE (disposition:CandidateGroupingDisposition {
        candidateGroupingDispositionId: row.candidateGroupingDispositionId
    })
    ON CREATE SET disposition += row
    WITH groupingRun, result, candidate, disposition, row
    WHERE disposition.groupingRunId = groupingRun.groupingRunId
      AND disposition.candidateId = candidate.candidateId
    MERGE (groupingRun)-[:HAS_CANDIDATE_DISPOSITION]->(disposition)
    MERGE (result)-[:DISPOSES_CANDIDATE]->(disposition)
    MERGE (disposition)-[:DISPOSES]->(candidate)
    OPTIONAL MATCH (group:IssueGroup {
        issueGroupId: row.issueGroupId,
        groupingRunId: groupingRun.groupingRunId
    })
    WITH groupingRun, result, candidate, disposition, row, group
    WHERE row.issueGroupId IS NULL OR group IS NOT NULL
    FOREACH (_ IN CASE WHEN group IS NULL THEN [] ELSE [1] END |
        MERGE (disposition)-[:ASSIGNS_TO_GROUP]->(group)
    )
    RETURN count(disposition) AS dispositionCount,
           count(group) AS groupAssignmentCount
}
RETURN groupingRun.groupingRunId AS groupingRunId,
       result.groupingResultId AS groupingResultId,
       selectedAssessmentCount,
       groupCount,
       membershipCount,
       conflictCount,
       dispositionCount,
       groupAssignmentCount
`;

export const PERSIST_GROUPING_PREVIEW_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
MATCH (scope:ComparisonScope { comparisonScopeId: $comparisonScopeId })
MERGE (preview:GroupingPreview { groupingPreviewId: $preview.groupingPreviewId })
ON CREATE SET preview += $preview
WITH run, scope, preview
WHERE preview.previewKey = $preview.previewKey
MERGE (run)-[:HAS_GROUPING_PREVIEW]->(preview)
MERGE (preview)-[:PREVIEWS_SCOPE]->(scope)
RETURN preview.groupingPreviewId AS groupingPreviewId,
       preview.outstandingPairCount AS outstandingPairCount,
       preview.completedAssessmentCount AS completedAssessmentCount
`;


export const UPDATE_ANALYSIS_RUN_STATUS_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
SET run.status = $status,
    run.statusUpdatedAt = $updatedAt,
    run.statusDetail = $statusDetail
RETURN run.analysisRunId AS analysisRunId, run.status AS status
`;

function assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new TypeError(`${name} must be an object.`);
    }
}

function assertText(value, name) {
    if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} is required.`);
}

function assertUniqueStrings(values, name) {
    if (!Array.isArray(values) || values.length === 0 ||
        values.some(value => typeof value !== "string" || !value.trim()) ||
        new Set(values).size !== values.length) {
        throw new TypeError(`${name} must be a non-empty array of unique non-empty strings.`);
    }
}

function normalizeNeo4jDriverValues(value) {
    // The Neo4j JavaScript driver returns Cypher INTEGER values as its own
    // Integer objects. Convert safe values at the repository boundary so the
    // rest of the application receives ordinary JavaScript numbers.
    if (value && typeof value.toNumber === "function") {
        const number = value.toNumber();
        return Number.isSafeInteger(number) ? number : value.toString();
    }

    if (Array.isArray(value)) {
        return value.map(normalizeNeo4jDriverValues);
    }

    if (value && typeof value === "object") {
        const prototype = Object.getPrototypeOf(value);
        if (prototype === Object.prototype || prototype === null) {
            return Object.fromEntries(
                Object.entries(value).map(([key, item]) => [key, normalizeNeo4jDriverValues(item)])
            );
        }
    }

    return value;
}

function requireOneRecord(result, message) {
    if (!Array.isArray(result?.records) || result.records.length !== 1) {
        throw new Error(message);
    }
    return normalizeNeo4jDriverValues(result.records[0]);
}

export function createAnalysisGraphRepository({ executeQuery, executeReadQuery }) {
    if (typeof executeQuery !== "function" || typeof executeReadQuery !== "function") {
        throw new TypeError("Analysis graph repository requires executeQuery and executeReadQuery functions.");
    }

    return Object.freeze({
        async verifyGraphSchema({ databaseName = "neo4j", schemaName = "structured-output-analysis", schemaVersion = "1.2.0" } = {}) {
            const result = await executeReadQuery(VERIFY_GRAPH_SCHEMA_CYPHER, {
                databaseName,
                schemaName,
                schemaVersion
            });
            const record = requireOneRecord(result, `Graph schema ${schemaName} v${schemaVersion} is not installed in database ${databaseName}.`);
            return record;
        },

        async persistModelConfig({ modelConfig }) {
            assertObject(modelConfig, "modelConfig");
            assertText(modelConfig.configId, "modelConfig.configId");
            assertText(modelConfig.parametersJson, "modelConfig.parametersJson");
            assertText(modelConfig.optionsJson, "modelConfig.optionsJson");
            const result = await executeQuery(PERSIST_MODEL_CONFIG_CYPHER, { modelConfig });
            return requireOneRecord(result, `ModelConfig ${modelConfig.configId} could not be persisted or its identity conflicts with existing settings.`);
        },

        async createAnalysisRun({ experimentId, experimentVersion, schemaId, executionIds, analysisRun, analysisScope, inputSnapshot }) {
            assertText(experimentId, "experimentId");
            if (!Number.isSafeInteger(Number(experimentVersion)) || Number(experimentVersion) < 1) throw new TypeError("experimentVersion must be a positive integer.");
            assertText(schemaId, "schemaId");
            assertUniqueStrings(executionIds, "executionIds");
            assertObject(analysisRun, "analysisRun");
            assertObject(analysisScope, "analysisScope");
            assertObject(inputSnapshot, "inputSnapshot");
            assertText(analysisRun.analysisRunId, "analysisRun.analysisRunId");
            assertText(analysisScope.analysisScopeId, "analysisScope.analysisScopeId");
            assertText(inputSnapshot.inputSnapshotId, "inputSnapshot.inputSnapshotId");
            if (analysisRun.experimentId !== experimentId || Number(analysisRun.experimentVersion) !== Number(experimentVersion) ||
                analysisScope.experimentId !== experimentId || Number(analysisScope.experimentVersion) !== Number(experimentVersion) ||
                inputSnapshot.experimentId !== experimentId || Number(inputSnapshot.experimentVersion) !== Number(experimentVersion) ||
                analysisRun.schemaId !== schemaId || analysisRun.analysisScopeId !== analysisScope.analysisScopeId ||
                analysisRun.inputSnapshotId !== inputSnapshot.inputSnapshotId) {
                throw new Error("AnalysisRun references do not match the supplied scope and input snapshot identities.");
            }
            if (analysisScope.executionCount !== executionIds.length) {
                throw new Error("AnalysisScope executionCount does not match the frozen execution population.");
            }

            const result = await executeQuery(CREATE_ANALYSIS_RUN_CYPHER, {
                experimentId,
                experimentVersion: Number(experimentVersion),
                schemaId,
                executionIds,
                analysisRun,
                analysisScope,
                inputSnapshot
            });
            const record = requireOneRecord(result, "AnalysisRun could not be created: the Experiment, schema or one or more frozen source executions were not found, or an identity conflicted with an existing record.");
            if (record.matchedExecutionCount !== executionIds.length || record.linkedExecutionCount !== executionIds.length) {
                throw new Error(
                    "AnalysisRun source-execution coverage did not match the frozen population " +
                    `(expected ${executionIds.length}, matched ${record.matchedExecutionCount}, ` +
                    `linked ${record.linkedExecutionCount}). Verify that each selected Execution ` +
                    "has the selected Experiment identity and exactly one USES_SCHEMA relationship to the selected Schema."
                );
            }
            return record;
        },

        async persistFindingPatternSet({ analysisRunId, patternSet, matchingRule, patterns, snapshots }) {
            assertText(analysisRunId, "analysisRunId");
            assertObject(patternSet, "patternSet");
            assertObject(matchingRule, "matchingRule");
            if (!Array.isArray(patterns) || !Array.isArray(snapshots) || patterns.length !== snapshots.length) {
                throw new Error("A complete pattern and snapshot population is required; both may be empty when no findings were identified.");
            }
            const patternsById = new Map(patterns.map(pattern => [pattern.findingPatternId, pattern]));
            const snapshotRows = snapshots.map(snapshot => {
                const pattern = patternsById.get(snapshot.findingPatternId);
                if (!pattern) throw new Error(`No logical FindingPattern record exists for snapshot ${snapshot.findingPatternSnapshotId}.`);
                assertUniqueStrings(snapshot.sourceFindingIds, `snapshot ${snapshot.findingPatternSnapshotId} sourceFindingIds`);
                if (snapshot.analysisRunId !== analysisRunId) throw new Error("A FindingPatternSnapshot belongs to a different AnalysisRun.");
                const { sourceOccurrences, ...snapshotProperties } = snapshot;
                if (!Array.isArray(sourceOccurrences) || sourceOccurrences.length !== snapshot.sourceFindingIds.length) {
                    throw new Error(`Snapshot ${snapshot.findingPatternSnapshotId} is missing exact source occurrence mappings.`);
                }
                const occurrenceFindingIds = sourceOccurrences.map(item => item.findingId).sort();
                const occurrenceExecutionIds = [...new Set(sourceOccurrences.map(item => item.executionId))].sort();
                if (JSON.stringify(occurrenceFindingIds) !== JSON.stringify([...snapshot.sourceFindingIds].sort()) ||
                    JSON.stringify(occurrenceExecutionIds) !== JSON.stringify([...snapshot.sourceExecutionIds].sort())) {
                    throw new Error(`Snapshot ${snapshot.findingPatternSnapshotId} source occurrence mappings do not reconcile to its finding/execution IDs.`);
                }
                return { pattern, snapshot: snapshotProperties, sourceOccurrences };
            });

            const result = await executeQuery(PERSIST_FINDING_PATTERN_SET_CYPHER, {
                analysisRunId,
                patternSet,
                matchingRule,
                snapshotRows
            });
            const record = requireOneRecord(result, "FindingPatternSet persistence failed: a source Finding is missing or the AnalysisRun is not present.");
            if (record.logicalPatternCount !== patterns.length || record.snapshotCount !== snapshots.length) {
                throw new Error("FindingPatternSet persistence returned incomplete pattern/snapshot coverage.");
            }
            return record;
        },

        async persistFindingBatchRequest({ analysisRunId, patternSnapshotIds, batch, inputSnapshot, request }) {
            assertText(analysisRunId, "analysisRunId");
            assertUniqueStrings(patternSnapshotIds, "patternSnapshotIds");
            assertObject(batch, "batch");
            assertObject(inputSnapshot, "inputSnapshot");
            assertObject(request, "request");
            if (batch.analysisRunId !== analysisRunId) throw new Error("FindingBatch belongs to a different AnalysisRun.");
            assertText(request.modelConfigId, "request.modelConfigId");

            const result = await executeQuery(PERSIST_FINDING_BATCH_REQUEST_CYPHER, {
                analysisRunId,
                patternSnapshotIds,
                batch,
                inputSnapshot,
                request
            });
            const record = requireOneRecord(result, "FindingBatchRequest persistence failed: a selected pattern snapshot or AnalysisRun is missing.");
            if (record.patternSnapshotCount !== patternSnapshotIds.length) {
                throw new Error("FindingBatchRequest does not cover every selected pattern snapshot.");
            }
            return record;
        },

        async persistFindingBatchLLMExecutionAttempt({ findingBatchRequestId, attempt }) {
            assertText(findingBatchRequestId, "findingBatchRequestId");
            assertObject(attempt, "attempt");
            assertText(attempt.llmExecutionAttemptId, "attempt.llmExecutionAttemptId");
            assertText(attempt.startedAt, "attempt.startedAt");
            if (attempt.findingBatchRequestId !== findingBatchRequestId) {
                throw new Error("LLMExecutionAttempt must reference the supplied FindingBatchRequest.");
            }
            const result = await executeQuery(PERSIST_FINDING_BATCH_LLM_ATTEMPT_CYPHER, { findingBatchRequestId, attempt });
            return requireOneRecord(result, "LLMExecutionAttempt could not be persisted against its FindingBatchRequest.");
        },

        async updateFindingBatchLLMExecutionAttempt({
            llmExecutionAttemptId,
            status,
            requestStatus,
            completedAt = new Date().toISOString(),
            errorCategory = null,
            errorMessage = null,
            finishReason = null,
            promptTokens = null,
            outputTokens = null,
            durationMs = null,
            providerDurationMs = null,
            transportDurationMs = null,
            durationSource = null,
            responseJson = null,
            responseText = null,
            responseContentHash = null,
            isValidationFailure = false,
            validationFailureEventId = null,
            validationFailureCode = null,
            validationFailureSummary = null,
            validationFailureDetailsJson = null,
            validationFailureAt = null,
            affectedCandidateRefsJson = "[]",
            affectedCandidateIdsJson = "[]",
            affectedPatternRefsJson = "[]",
            affectedPatternSnapshotIdsJson = "[]",
            affectedEvidenceRefsJson = "[]"
        }) {
            assertText(llmExecutionAttemptId, "llmExecutionAttemptId");
            if (!new Set(["SUCCEEDED", "FAILED", "CANCELLED"]).has(status)) throw new Error("LLMExecutionAttempt status must be SUCCEEDED, FAILED or CANCELLED.");
            if (!new Set(["IN_PROGRESS", "RESPONSE_RECEIVED", "VALIDATED", "FAILED", "CANCELLED"]).has(requestStatus)) throw new Error("Unsupported FindingBatchRequest status.");
            if (isValidationFailure && (status !== "FAILED" || validationFailureEventId !== llmExecutionAttemptId || !validationFailureCode || !validationFailureDetailsJson)) {
                throw new Error("A validation failure event must identify its failed LLMExecutionAttempt and retain its validation code and details.");
            }
            const result = await executeQuery(UPDATE_FINDING_BATCH_LLM_ATTEMPT_CYPHER, {
                llmExecutionAttemptId, status, requestStatus, completedAt, errorCategory, errorMessage,
                finishReason, promptTokens, outputTokens, durationMs, providerDurationMs, transportDurationMs, durationSource, responseJson, responseText, responseContentHash,
                isValidationFailure, validationFailureEventId, validationFailureCode, validationFailureSummary,
                validationFailureDetailsJson, validationFailureAt, affectedCandidateRefsJson, affectedCandidateIdsJson,
                affectedPatternRefsJson, affectedPatternSnapshotIdsJson, affectedEvidenceRefsJson
            });
            return requireOneRecord(result, `LLMExecutionAttempt ${llmExecutionAttemptId} was not found on a FindingBatchRequest.`);
        },

        async persistFindingBatchResult({ analysisRunId, findingBatchId, findingBatchRequestId, findingBatchResult }) {
            assertText(analysisRunId, "analysisRunId");
            assertText(findingBatchId, "findingBatchId");
            assertText(findingBatchRequestId, "findingBatchRequestId");
            assertObject(findingBatchResult, "findingBatchResult");
            assertText(findingBatchResult.findingBatchResultId, "findingBatchResult.findingBatchResultId");
            if (findingBatchResult.findingBatchRequestId !== findingBatchRequestId) {
                throw new Error("FindingBatchResult must reference the persisted FindingBatchRequest.");
            }
            assertText(findingBatchResult.contentHash, "findingBatchResult.contentHash");

            const result = await executeQuery(PERSIST_FINDING_BATCH_RESULT_CYPHER, {
                analysisRunId,
                findingBatchId,
                findingBatchRequestId,
                findingBatchResult
            });
            return requireOneRecord(result, "Validated FindingBatchResult could not be attached to its persisted request.");
        },

        async updateFindingBatchRequestStatus({ findingBatchRequestId, status, updatedAt = new Date().toISOString(), errorMessage = null }) {
            assertText(findingBatchRequestId, "findingBatchRequestId");
            if (!new Set(["RESULT_PERSISTENCE_PENDING"]).has(status)) throw new Error("Unsupported FindingBatchRequest persistence status.");
            const result = await executeQuery(UPDATE_FINDING_BATCH_REQUEST_STATUS_CYPHER, {
                findingBatchRequestId, status, updatedAt, errorMessage
            });
            return requireOneRecord(result, `FindingBatchRequest ${findingBatchRequestId} was not found in a response-received state.`);
        },

        async persistCandidates({ findingBatchResultId, candidates, patternAssessmentRows, categoryAssignments, patternAssociations, interventionProposals }) {
            assertText(findingBatchResultId, "findingBatchResultId");
            for (const [name, value] of Object.entries({ candidates, patternAssessmentRows, categoryAssignments, patternAssociations, interventionProposals })) {
                if (!Array.isArray(value)) throw new TypeError(`${name} must be an array.`);
            }
            const candidateRows = candidates.map(candidate => candidate);
            const assignmentRows = categoryAssignments.map(assignment => ({
                ...assignment,
                sourcePatternSnapshotIds: JSON.parse(assignment.sourcePatternSnapshotIdsJson ?? "[]")
            }));
            if (new Set(candidates.map(item => item.candidateId)).size !== candidates.length) {
                throw new Error("Candidate IDs must be unique within a FindingBatchResult.");
            }
            if (candidates.some(item => item.findingBatchResultId !== findingBatchResultId)) {
                throw new Error("Every Candidate must belong to the supplied FindingBatchResult.");
            }
            const candidateIdSet = new Set(candidates.map(item => item.candidateId));
            if (patternAssessmentRows.some(item => item.findingBatchResultId !== findingBatchResultId)) {
                throw new Error("Every FindingPatternAssessment must belong to the supplied FindingBatchResult.");
            }
            const patternAssessmentIds = patternAssessmentRows.map(item => item.findingPatternAssessmentId);
            if (patternAssessmentIds.some(id => typeof id !== "string" || !id.trim()) || new Set(patternAssessmentIds).size !== patternAssessmentIds.length) {
                throw new Error("patternAssessmentRows must contain unique, non-empty record identities.");
            }
            const patternAssessmentIdSet = new Set(patternAssessmentIds);
            if (patternAssociations.some(item => !patternAssessmentIdSet.has(item.findingPatternAssessmentId))) {
                throw new Error("CandidatePatternAssociation contains a reference to an assessment outside this FindingBatchResult.");
            }
            for (const [name, rows] of Object.entries({ patternAssociations, categoryAssignments, interventionProposals })) {
                if (rows.some(item => !candidateIdSet.has(item.candidateId))) {
                    throw new Error(`${name} contains a record for a candidate outside this FindingBatchResult.`);
                }
                const idField = {
                    patternAssociations: "candidatePatternAssociationId",
                    categoryAssignments: "candidateCategoryAssignmentId",
                    interventionProposals: "interventionProposalId"
                }[name];
                const recordIds = rows.map(item => item[idField]);
                if (recordIds.some(id => typeof id !== "string" || !id.trim()) || new Set(recordIds).size !== recordIds.length) {
                    throw new Error(`${name} must contain unique, non-empty record identities.`);
                }
            }
            for (const assignment of categoryAssignments) {
                const sourceIds = JSON.parse(assignment.sourcePatternSnapshotIdsJson ?? "[]");
                if (!Array.isArray(sourceIds) || sourceIds.length === 0 || sourceIds.some(id => typeof id !== "string" || !id.trim())) {
                    throw new Error(`Category assignment ${assignment.candidateCategoryAssignmentId} requires exact source pattern snapshots.`);
                }
            }

            const result = await executeQuery(PERSIST_CANDIDATE_RECORDS_CYPHER, {
                findingBatchResultId,
                patternAssessmentRows,
                candidateRows,
                patternAssociations,
                categoryAssignments: assignmentRows,
                interventionProposals
            });
            const record = requireOneRecord(result, "Candidate persistence failed: a source snapshot or validated batch result is missing.");
            const expected = {
                patternAssessmentCount: patternAssessmentRows.length,
                candidateCount: candidates.length,
                patternAssociationCount: patternAssociations.length,
                categoryAssignmentCount: categoryAssignments.length,
                categorySourceSnapshotCount: categoryAssignments.reduce((sum, item) =>
                    sum + JSON.parse(item.sourcePatternSnapshotIdsJson ?? "[]").length, 0),
                interventionProposalCount: interventionProposals.length
            };
            for (const [name, value] of Object.entries(expected)) {
                if (record[name] !== value) {
                    throw new Error(`Candidate persistence coverage mismatch for ${name}: expected ${value}, received ${record[name]}.`);
                }
            }
            return record;
        },

        async persistComparisonScope({ analysisRunId, comparisonScope, candidateIds, pairSelections }) {
            assertText(analysisRunId, "analysisRunId");
            assertObject(comparisonScope, "comparisonScope");
            assertText(comparisonScope.comparisonScopeId, "comparisonScope.comparisonScopeId");
            assertUniqueStrings(candidateIds, "candidateIds");
            if (comparisonScope.analysisRunId !== analysisRunId || comparisonScope.candidateCount !== candidateIds.length) {
                throw new Error("ComparisonScope does not match the supplied AnalysisRun and candidate population.");
            }
            const expectedPairCount = candidateIds.length * (candidateIds.length - 1) / 2;
            if (comparisonScope.possiblePairCount !== expectedPairCount) {
                throw new Error("ComparisonScope possiblePairCount does not match its candidate population.");
            }
            if (!Array.isArray(pairSelections) || pairSelections.length !== expectedPairCount) {
                throw new Error("The initial comparison scope requires one selection decision for every unordered candidate pair.");
            }
            const scopeCandidateIds = comparisonScope.candidateIds ?? JSON.parse(comparisonScope.candidateIdsJson ?? "[]");
            if (JSON.stringify([...scopeCandidateIds].sort()) !== JSON.stringify([...candidateIds].sort())) {
                throw new Error("ComparisonScope candidate IDs do not match the supplied frozen population.");
            }
            const expectedPairKeys = new Set();
            const orderedCandidateIds = [...candidateIds].sort();
            for (let i = 0; i < orderedCandidateIds.length; i++) {
                for (let j = i + 1; j < orderedCandidateIds.length; j++) {
                    expectedPairKeys.add([orderedCandidateIds[i], orderedCandidateIds[j]].join("\n"));
                }
            }
            const actualPairKeys = new Set();
            const pairRows = pairSelections.map(selection => {
                assertObject(selection, "PairSelectionDecision");
                assertObject(selection.subject, "RelationshipSubject");
                const { subject: nestedSubject, ...decision } = selection;
                const { participants, ...subject } = nestedSubject;
                if (!Array.isArray(participants) || participants.length !== 2 || selection.decision !== "SELECTED") {
                    throw new Error("Each exhaustive pair selection requires two participants and SELECTED disposition.");
                }
                const participantIds = participants.map(item => item.candidateId).sort();
                const pairKey = participantIds.join("\n");
                if (participantIds.some(id => !candidateIds.includes(id)) || !expectedPairKeys.has(pairKey) || actualPairKeys.has(pairKey)) {
                    throw new Error("PairSelectionDecision set contains an invalid or duplicate candidate pair.");
                }
                actualPairKeys.add(pairKey);
                return { decision, subject, participants };
            });

            if (actualPairKeys.size !== expectedPairKeys.size) {
                throw new Error("ComparisonScope does not cover every unordered candidate pair.");
            }
            const result = await executeQuery(PERSIST_COMPARISON_SCOPE_CYPHER, {
                analysisRunId,
                comparisonScope: { ...comparisonScope, candidateIdsJson: comparisonScope.candidateIdsJson ?? JSON.stringify(candidateIds) },
                candidateIds,
                pairRows
            });
            const record = requireOneRecord(result, "ComparisonScope persistence failed: an AnalysisRun or Candidate is missing.");
            if (record.includedCandidateCount !== candidateIds.length || record.pairSelectionCount !== pairSelections.length) {
                throw new Error("ComparisonScope persistence did not cover the complete candidate/pair population.");
            }
            return record;
        },

        async persistJudgementLogicVersion({ judgementLogicVersion }) {
            assertObject(judgementLogicVersion, "judgementLogicVersion");
            for (const [name, value] of Object.entries({
                judgementLogicVersionId: judgementLogicVersion.judgementLogicVersionId,
                logicKey: judgementLogicVersion.logicKey,
                contentHash: judgementLogicVersion.contentHash,
                definitionJson: judgementLogicVersion.definitionJson,
                version: judgementLogicVersion.version
            })) assertText(value, `judgementLogicVersion.${name}`);
            const result = await executeQuery(PERSIST_JUDGEMENT_LOGIC_VERSION_CYPHER, { judgementLogicVersion });
            return requireOneRecord(result, "JudgementLogicVersion persistence failed because its identity or immutable content conflicts with an existing record.");
        },

        async persistAssessmentRequest({ campaign, relationshipSubject, evidenceSnapshot, request }) {
            assertObject(campaign, "campaign");
            assertObject(relationshipSubject, "relationshipSubject");
            assertObject(evidenceSnapshot, "evidenceSnapshot");
            assertObject(request, "request");
            for (const [name, value] of Object.entries({
                campaignId: campaign.assessmentCampaignId,
                modelConfigId: campaign.modelConfigId,
                modelProvider: campaign.modelProvider,
                modelTag: campaign.modelTag,
                subjectId: relationshipSubject.relationshipSubjectId,
                evidenceId: evidenceSnapshot.evidenceSnapshotId,
                requestId: request.assessmentRequestId
            })) assertText(value, name);
            if (request.assessmentCampaignId !== campaign.assessmentCampaignId ||
                request.relationshipSubjectId !== relationshipSubject.relationshipSubjectId ||
                request.evidenceSnapshotId !== evidenceSnapshot.evidenceSnapshotId) {
                throw new Error("AssessmentRequest references do not match its campaign, subject and evidence snapshot.");
            }
            const { participants, ...subjectProperties } = relationshipSubject;
            const result = await executeQuery(PERSIST_ASSESSMENT_REQUEST_CYPHER, {
                campaign,
                subject: subjectProperties,
                evidenceSnapshot,
                request
            });
            return requireOneRecord(result, "AssessmentRequest persistence failed: the comparison scope, logic version, model configuration or relationship subject is missing.");
        },

        async persistLLMExecutionAttempt({ assessmentRequestId, attempt }) {
            assertText(assessmentRequestId, "assessmentRequestId");
            assertObject(attempt, "attempt");
            assertText(attempt.llmExecutionAttemptId, "attempt.llmExecutionAttemptId");
            assertText(attempt.startedAt, "attempt.startedAt");
            if (attempt.assessmentRequestId !== assessmentRequestId) {
                throw new Error("LLMExecutionAttempt must reference the supplied AssessmentRequest.");
            }
            const result = await executeQuery(PERSIST_LLM_EXECUTION_ATTEMPT_CYPHER, { assessmentRequestId, attempt });
            return requireOneRecord(result, "LLMExecutionAttempt could not be persisted against its AssessmentRequest.");
        },

        async updateLLMExecutionAttempt({ llmExecutionAttemptId, status, completedAt = new Date().toISOString(), requestStatus = null, errorCategory = null, errorMessage = null, finishReason = null, promptTokens = null, outputTokens = null, durationMs = null, providerDurationMs = null, transportDurationMs = null, durationSource = null, responseJson = null, responseText = null, responseContentHash = null }) {
            assertText(llmExecutionAttemptId, "llmExecutionAttemptId");
            if (!new Set(["SUCCEEDED", "FAILED", "CANCELLED"]).has(status)) {
                throw new Error("LLMExecutionAttempt status must be SUCCEEDED, FAILED or CANCELLED.");
            }
            if (requestStatus !== null && !new Set(["IN_PROGRESS", "RETRY_PENDING", "FAILED", "CANCELLED"]).has(requestStatus)) {
                throw new Error("Unsupported AssessmentRequest status after an execution attempt.");
            }
            const result = await executeQuery(UPDATE_LLM_EXECUTION_ATTEMPT_CYPHER, {
                llmExecutionAttemptId, status, completedAt, requestStatus, errorCategory, errorMessage,
                finishReason, promptTokens, outputTokens, durationMs, providerDurationMs, transportDurationMs, durationSource, responseJson, responseText, responseContentHash
            });
            return requireOneRecord(result, `LLMExecutionAttempt ${llmExecutionAttemptId} was not found.`);
        },

        async updateAssessmentRequestStatus({ assessmentRequestId, status, updatedAt = new Date().toISOString(), errorMessage = null }) {
            assertText(assessmentRequestId, "assessmentRequestId");
            if (status !== "RESULT_PERSISTENCE_PENDING") throw new Error("Unsupported AssessmentRequest persistence status.");
            const result = await executeQuery(UPDATE_ASSESSMENT_REQUEST_STATUS_CYPHER, {
                assessmentRequestId, status, updatedAt, errorMessage
            });
            return requireOneRecord(result, `AssessmentRequest ${assessmentRequestId} was not found in an in-progress state.`);
        },

        async persistRelationshipAssessment({ assessment }) {
            assertObject(assessment, "assessment");
            assertText(assessment.relationshipAssessmentId, "assessment.relationshipAssessmentId");
            assertText(assessment.assessmentRequestId, "assessment.assessmentRequestId");
            assertText(assessment.relationshipSubjectId, "assessment.relationshipSubjectId");
            assertText(assessment.evidenceSnapshotId, "assessment.evidenceSnapshotId");
            if (assessment.status !== "COMPLETED") throw new Error("Only a validated, completed RelationshipAssessment can be persisted.");
            if (!Array.isArray(assessment.llmExecutionAttemptIds) || assessment.llmExecutionAttemptIds.length === 0) {
                throw new Error("RelationshipAssessment requires successful LLMExecutionAttempt IDs.");
            }
            const { participants, ...assessmentProperties } = assessment;
            const result = await executeQuery(PERSIST_RELATIONSHIP_ASSESSMENT_CYPHER, {
                assessment: assessmentProperties,
                llmExecutionAttemptIds: assessment.llmExecutionAttemptIds
            });
            const record = requireOneRecord(result, "RelationshipAssessment persistence failed: its request, evidence or successful execution attempts are missing.");
            if (record.executionAttemptCount !== assessment.llmExecutionAttemptIds.length) {
                throw new Error("RelationshipAssessment persistence did not link every successful execution attempt.");
            }
            return record;
        },

        async persistPatternClassificationRequest({ analysisRunId, request }) {
            assertText(analysisRunId, "analysisRunId");
            assertObject(request, "request");
            for (const [name, value] of Object.entries({
                patternClassificationRequestId: request.patternClassificationRequestId,
                requestKey: request.requestKey,
                findingPatternSnapshotId: request.findingPatternSnapshotId,
                modelConfigId: request.modelConfigId,
                provider: request.provider,
                modelTag: request.modelTag,
                requestJson: request.requestJson,
                createdAt: request.createdAt
            })) assertText(value, `request.${name}`);
            if (request.analysisRunId !== analysisRunId || request.status !== "PENDING") {
                throw new Error("PatternClassificationRequest must be pending and belong to the supplied AnalysisRun.");
            }
            const result = await executeQuery(PERSIST_PATTERN_CLASSIFICATION_REQUEST_CYPHER, { analysisRunId, request });
            return requireOneRecord(result, "PatternClassificationRequest persistence failed: its AnalysisRun, pattern snapshot or model configuration is missing.");
        },

        async persistPatternClassificationAttempt({ patternClassificationRequestId, attempt }) {
            assertText(patternClassificationRequestId, "patternClassificationRequestId");
            assertObject(attempt, "attempt");
            assertText(attempt.llmExecutionAttemptId, "attempt.llmExecutionAttemptId");
            assertText(attempt.startedAt, "attempt.startedAt");
            if (attempt.patternClassificationRequestId !== patternClassificationRequestId) {
                throw new Error("LLMExecutionAttempt must reference the supplied PatternClassificationRequest.");
            }
            const result = await executeQuery(PERSIST_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, { patternClassificationRequestId, attempt });
            return requireOneRecord(result, "LLMExecutionAttempt could not be persisted against its PatternClassificationRequest.");
        },

        async updatePatternClassificationAttempt({ llmExecutionAttemptId, status, requestStatus, completedAt = new Date().toISOString(), errorCategory = null, errorMessage = null, finishReason = null, promptTokens = null, outputTokens = null, durationMs = null, providerDurationMs = null, transportDurationMs = null, durationSource = null, responseJson = null, responseText = null, responseContentHash = null }) {
            assertText(llmExecutionAttemptId, "llmExecutionAttemptId");
            if (!new Set(["SUCCEEDED", "FAILED", "CANCELLED"]).has(status)) throw new Error("LLMExecutionAttempt status must be SUCCEEDED, FAILED or CANCELLED.");
            if (!new Set(["IN_PROGRESS", "RESPONSE_RECEIVED", "VALIDATED", "FAILED", "CANCELLED"]).has(requestStatus)) throw new Error("Unsupported PatternClassificationRequest status.");
            const result = await executeQuery(UPDATE_PATTERN_CLASSIFICATION_ATTEMPT_CYPHER, {
                llmExecutionAttemptId, status, requestStatus, completedAt, errorCategory, errorMessage,
                finishReason, promptTokens, outputTokens, durationMs, providerDurationMs, transportDurationMs, durationSource, responseJson, responseText, responseContentHash
            });
            return requireOneRecord(result, `LLMExecutionAttempt ${llmExecutionAttemptId} was not found on a PatternClassificationRequest.`);
        },

        async updatePatternClassificationRequestStatus({ patternClassificationRequestId, status, updatedAt = new Date().toISOString(), errorMessage = null }) {
            assertText(patternClassificationRequestId, "patternClassificationRequestId");
            if (status !== "RESULT_PERSISTENCE_PENDING") throw new Error("Unsupported PatternClassificationRequest persistence status.");
            const result = await executeQuery(UPDATE_PATTERN_CLASSIFICATION_REQUEST_STATUS_CYPHER, {
                patternClassificationRequestId, status, updatedAt, errorMessage
            });
            return requireOneRecord(result, `PatternClassificationRequest ${patternClassificationRequestId} was not found in a response-received state.`);
        },

        async persistPatternOutcomes({ analysisRunId, outcomes }) {
            assertText(analysisRunId, "analysisRunId");
            if (!Array.isArray(outcomes) || outcomes.length === 0) {
                throw new TypeError("At least one PatternOutcome is required.");
            }
            const seen = new Set();
            for (const outcome of outcomes) {
                assertObject(outcome, "PatternOutcome");
                assertText(outcome.patternOutcomeId, "patternOutcomeId");
                assertText(outcome.findingPatternSnapshotId, "findingPatternSnapshotId");
                assertText(outcome.outcomeKey, "outcomeKey");
                if (outcome.analysisRunId !== analysisRunId) throw new Error("PatternOutcome belongs to a different AnalysisRun.");
                if (seen.has(outcome.findingPatternSnapshotId)) throw new Error("A FindingPatternSnapshot has more than one PatternOutcome in this run.");
                seen.add(outcome.findingPatternSnapshotId);
                if (!Array.isArray(outcome.candidateIds)) throw new TypeError("PatternOutcome candidateIds must be an array.");
            }
            const result = await executeQuery(PERSIST_PATTERN_OUTCOMES_CYPHER, { analysisRunId, outcomes });
            const record = requireOneRecord(result, "PatternOutcome persistence failed: a source pattern snapshot or candidate is missing.");
            if (record.outcomeCount !== outcomes.length) throw new Error("PatternOutcome persistence did not cover the complete snapshot population.");
            const expectedAssociations = outcomes.reduce((sum, item) => sum + item.candidateIds.length, 0);
            if (record.associatedCandidateCount !== expectedAssociations) throw new Error("PatternOutcome persistence did not link every associated candidate.");
            const expectedClassificationRequests = outcomes.filter(item => item.patternClassificationRequestId).length;
            if (record.classificationRequestCount !== expectedClassificationRequests) {
                throw new Error("PatternOutcome persistence did not link every unassigned-pattern classification request.");
            }
            return record;
        },

        async persistGroupingPreview({ analysisRunId, comparisonScopeId, preview }) {
            assertText(analysisRunId, "analysisRunId");
            assertText(comparisonScopeId, "comparisonScopeId");
            assertObject(preview, "preview");
            const result = await executeQuery(PERSIST_GROUPING_PREVIEW_CYPHER, { analysisRunId, comparisonScopeId, preview });
            return requireOneRecord(result, "GroupingPreview persistence failed because its AnalysisRun or ComparisonScope is missing.");
        },

        async persistGroupingResult({ analysisRunId, comparisonScopeId, policy, selection, groupingRun, groupingResult, assessmentIds }) {
            assertText(analysisRunId, "analysisRunId");
            assertText(comparisonScopeId, "comparisonScopeId");
            for (const [name, value] of Object.entries({ policy, selection, groupingRun, groupingResult })) assertObject(value, name);
            if (!Array.isArray(assessmentIds) || assessmentIds.some(id => typeof id !== "string" || !id.trim()) || new Set(assessmentIds).size !== assessmentIds.length) {
                throw new TypeError("assessmentIds must be an array of unique non-empty strings.");
            }
            if (groupingRun.analysisRunId !== analysisRunId || groupingRun.comparisonScopeId !== comparisonScopeId ||
                groupingRun.assessmentSelectionId !== selection.assessmentSelectionId || groupingResult.groupingRunId !== groupingRun.groupingRunId) {
                throw new Error("GroupingRun, GroupingResult and AssessmentSelection identities do not reconcile.");
            }
            const issueGroups = groupingResult.issueGroups ?? [];
            const conflicts = (groupingResult.groupingConflicts ?? []).map(item => {
                const { conflicts: conflictRows, ...properties } = item;
                return {
                    ...properties,
                    candidateIdsJson: JSON.stringify(item.candidateIds),
                    conflictsJson: JSON.stringify(conflictRows ?? [])
                };
            });
            const candidateDispositions = groupingResult.candidateDispositions ?? [];
            const candidateIds = candidateDispositions.map(item => item.candidateId);
            if (new Set(candidateIds).size !== candidateIds.length) throw new Error("GroupingResult contains duplicate candidate dispositions.");
            const groupIds = new Set(issueGroups.map(item => item.issueGroupId));
            const memberships = groupingResult.groupMemberships ?? [];
            if (memberships.some(item => !groupIds.has(item.issueGroupId))) throw new Error("GroupingResult contains membership for an unknown IssueGroup.");
            const expectedCandidateIds = [...candidateIds].sort();
            if (JSON.stringify(expectedCandidateIds) !== JSON.stringify([...(groupingRun.candidateIds ?? expectedCandidateIds)].sort())) {
                throw new Error("GroupingResult candidate dispositions do not cover the frozen candidate population.");
            }
            const result = await executeQuery(PERSIST_GROUPING_RESULT_CYPHER, {
                analysisRunId, comparisonScopeId, policy, selection, groupingRun,
                groupingResult: {
                    groupingResultId: groupingResult.groupingResultId,
                    groupingRunId: groupingResult.groupingRunId,
                    createdAt: groupingResult.createdAt,
                    complete: groupingResult.complete,
                    candidateCount: groupingResult.candidateCount,
                    possiblePairCount: groupingResult.possiblePairCount,
                    completedAssessmentCount: groupingResult.completedAssessmentCount,
                    issueGroupCount: issueGroups.length,
                    groupingConflictCount: conflicts.length
                },
                assessmentIds,
                issueGroups,
                conflicts,
                candidateDispositions,
                memberships
            });
            const record = requireOneRecord(result, "GroupingResult persistence failed: a run, scope, candidate or assessment reference is missing.");
            const expected = {
                selectedAssessmentCount: assessmentIds.length,
                groupCount: issueGroups.length,
                membershipCount: memberships.length,
                conflictCount: conflicts.length,
                dispositionCount: candidateDispositions.length,
                groupAssignmentCount: candidateDispositions.filter(item => item.issueGroupId != null).length
            };
            for (const [name, value] of Object.entries(expected)) {
                if (record[name] !== value) throw new Error(`GroupingResult persistence coverage mismatch for ${name}: expected ${value}, received ${record[name]}.`);
            }
            return record;
        },

        async updateAnalysisRunStatus({ analysisRunId, status, updatedAt = new Date().toISOString(), statusDetail = null }) {
            assertText(analysisRunId, "analysisRunId");
            assertText(status, "status");
            const result = await executeQuery(UPDATE_ANALYSIS_RUN_STATUS_CYPHER, {
                analysisRunId,
                status,
                updatedAt,
                statusDetail
            });
            return requireOneRecord(result, `AnalysisRun ${analysisRunId} was not found.`);
        }
    });
}
