// Inspect the most recently created persistence-first AnalysisRun.
// Run in Neo4j Browser with database `neo4j` selected, after the first UI run.
// This is read-only and reports counts by lifecycle stage.

MATCH (run:AnalysisRun)
WITH run
ORDER BY run.createdAt DESC
LIMIT 1

CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_SCOPE]->(:AnalysisScope)-[:INCLUDES_EXECUTION]->(execution:Execution)
    RETURN count(DISTINCT execution) AS frozenExecutionCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_PATTERN_SET]->(patternSet:FindingPatternSet)
    OPTIONAL MATCH (patternSet)-[:CONTAINS_PATTERN_SNAPSHOT]->(snapshot:FindingPatternSnapshot)
    RETURN count(DISTINCT patternSet) AS patternSetCount,
           count(DISTINCT snapshot) AS patternSnapshotCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_FINDING_BATCH]->(batch:FindingBatch)
    OPTIONAL MATCH (batch)-[:HAS_REQUEST]->(request:FindingBatchRequest)
    OPTIONAL MATCH (batch)-[:HAS_INPUT_SNAPSHOT]->(inputSnapshot:FindingBatchInputSnapshot)
    OPTIONAL MATCH (request)-[:HAS_VALIDATED_RESULT]->(batchResult:FindingBatchResult)
    OPTIONAL MATCH (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt:LLMExecutionAttempt)
    RETURN count(DISTINCT batch) AS findingBatchCount,
           count(DISTINCT request) AS findingBatchRequestCount,
           count(DISTINCT inputSnapshot) AS findingBatchInputSnapshotCount,
           count(DISTINCT batchResult) AS findingBatchResultCount,
           count(DISTINCT attempt) AS findingBatchAttemptCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_FINDING_BATCH]->(:FindingBatch)-[:HAS_RESULT]->
                  (:FindingBatchResult)-[:PROPOSED_CANDIDATE]->(candidate:Candidate)
    OPTIONAL MATCH (candidate)-[:HAS_PATTERN_ASSOCIATION]->(association:CandidatePatternAssociation)
    OPTIONAL MATCH (candidate)-[:HAS_CATEGORY_ASSIGNMENT]->(categoryAssignment:CandidateCategoryAssignment)
    OPTIONAL MATCH (candidate)-[:PROPOSES_INTERVENTION]->(intervention:InterventionProposal)
    OPTIONAL MATCH (run)-[:HAS_PATTERN_OUTCOME]->(outcome:PatternOutcome)
    RETURN count(DISTINCT candidate) AS candidateCount,
           count(DISTINCT association) AS candidatePatternAssociationCount,
           count(DISTINCT categoryAssignment) AS candidateCategoryAssignmentCount,
           count(DISTINCT intervention) AS interventionProposalCount,
           count(DISTINCT outcome) AS patternOutcomeCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_PATTERN_CLASSIFICATION_REQUEST]->(request:PatternClassificationRequest)
    OPTIONAL MATCH (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt:LLMExecutionAttempt)
    RETURN count(DISTINCT request) AS patternClassificationRequestCount,
           count(DISTINCT attempt) AS patternClassificationAttemptCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_COMPARISON_SCOPE]->(scope:ComparisonScope)
    OPTIONAL MATCH (scope)-[:HAS_PAIR_SELECTION]->(decision:PairSelectionDecision)
    OPTIONAL MATCH (decision)-[:SELECTS_SUBJECT]->(subject:RelationshipSubject)
    RETURN count(DISTINCT scope) AS comparisonScopeCount,
           count(DISTINCT decision) AS pairSelectionCount,
           count(DISTINCT subject) AS relationshipSubjectCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_COMPARISON_SCOPE]->(scope:ComparisonScope)
    OPTIONAL MATCH (campaign:AssessmentCampaign)-[:ASSESSES_SCOPE]->(scope)
    OPTIONAL MATCH (campaign)-[:HAS_ASSESSMENT_REQUEST]->(request:AssessmentRequest)
    OPTIONAL MATCH (request)-[:HAS_EXECUTION_ATTEMPT]->(attempt:LLMExecutionAttempt)
    OPTIONAL MATCH (request)-[:HAS_ASSESSMENT]->(assessment:RelationshipAssessment)
    RETURN count(DISTINCT campaign) AS assessmentCampaignCount,
           count(DISTINCT request) AS assessmentRequestCount,
           count(DISTINCT attempt) AS comparisonAttemptCount,
           count(DISTINCT assessment) AS relationshipAssessmentCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_GROUPING_RUN]->(groupingRun:GroupingRun)
    OPTIONAL MATCH (groupingRun)-[:PRODUCES_GROUPING_RESULT]->(groupingResult:GroupingResult)
    OPTIONAL MATCH (groupingResult)-[:CONTAINS_ISSUE_GROUP]->(group:IssueGroup)
    OPTIONAL MATCH (group)-[:HAS_MEMBERSHIP]->(membership:GroupMembership)
    OPTIONAL MATCH (groupingResult)-[:CONTAINS_GROUPING_CONFLICT]->(conflict:GroupingConflict)
    OPTIONAL MATCH (groupingResult)-[:DISPOSES_CANDIDATE]->(disposition:CandidateGroupingDisposition)
    RETURN count(DISTINCT groupingRun) AS groupingRunCount,
           count(DISTINCT groupingResult) AS groupingResultCount,
           count(DISTINCT group) AS issueGroupCount,
           count(DISTINCT membership) AS groupMembershipCount,
           count(DISTINCT conflict) AS groupingConflictCount,
           count(DISTINCT disposition) AS candidateDispositionCount
}
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_GROUPING_PREVIEW]->(preview:GroupingPreview)
    RETURN count(DISTINCT preview) AS groupingPreviewCount
}
RETURN
    run.analysisRunId AS analysisRunId,
    run.status AS status,
    run.statusDetail AS statusDetail,
    run.createdAt AS createdAt,
    frozenExecutionCount,
    patternSetCount,
    patternSnapshotCount,
    findingBatchCount,
    findingBatchRequestCount,
    findingBatchInputSnapshotCount,
    findingBatchResultCount,
    findingBatchAttemptCount,
    candidateCount,
    candidatePatternAssociationCount,
    candidateCategoryAssignmentCount,
    interventionProposalCount,
    patternOutcomeCount,
    patternClassificationRequestCount,
    patternClassificationAttemptCount,
    comparisonScopeCount,
    pairSelectionCount,
    relationshipSubjectCount,
    assessmentCampaignCount,
    assessmentRequestCount,
    comparisonAttemptCount,
    relationshipAssessmentCount,
    groupingRunCount,
    groupingResultCount,
    issueGroupCount,
    groupMembershipCount,
    groupingConflictCount,
    candidateDispositionCount,
    groupingPreviewCount;
