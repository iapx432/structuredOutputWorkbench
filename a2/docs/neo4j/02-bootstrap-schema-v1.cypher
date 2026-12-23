// Structured Output Analysis graph schema v1.2.0
// Target: Neo4j Enterprise 2026.07.1, Cypher 5.
// Run AFTER 01-reset-neo4j.cypher on database `neo4j`.
// Node key constraints enforce both property presence and uniqueness.
// Constraint creation is idempotent. Existing Neo4j lookup indexes are retained.

// ------------------------------------------------------------------
// Source experiment and execution records
// ------------------------------------------------------------------
CREATE CONSTRAINT app_testcase_key IF NOT EXISTS FOR (n:TestCase) REQUIRE n.testCaseId IS NODE KEY;
CREATE CONSTRAINT app_testbatch_key IF NOT EXISTS FOR (n:TestBatch) REQUIRE n.batchId IS NODE KEY;
CREATE CONSTRAINT app_execution_key IF NOT EXISTS FOR (n:Execution) REQUIRE n.executionId IS NODE KEY;
CREATE CONSTRAINT app_model_key IF NOT EXISTS FOR (n:Model) REQUIRE (n.provider, n.modelTag) IS NODE KEY;
CREATE CONSTRAINT app_modelconfig_key IF NOT EXISTS FOR (n:ModelConfig) REQUIRE n.configId IS NODE KEY;
CREATE CONSTRAINT app_schema_key IF NOT EXISTS FOR (n:Schema) REQUIRE n.schemaId IS NODE KEY;
CREATE CONSTRAINT app_staticguidance_key IF NOT EXISTS FOR (n:StaticGuidance) REQUIRE n.staticGuidanceId IS NODE KEY;
CREATE CONSTRAINT app_referencecontext_key IF NOT EXISTS FOR (n:ReferenceContext) REQUIRE n.referenceContextId IS NODE KEY;
CREATE CONSTRAINT app_effectivesystemmessage_key IF NOT EXISTS FOR (n:EffectiveSystemMessage) REQUIRE n.effectiveSystemMessageId IS NODE KEY;
CREATE CONSTRAINT app_request_key IF NOT EXISTS FOR (n:Request) REQUIRE n.requestId IS NODE KEY;
CREATE CONSTRAINT app_response_key IF NOT EXISTS FOR (n:Response) REQUIRE n.responseId IS NODE KEY;
CREATE CONSTRAINT app_validationassessment_key IF NOT EXISTS FOR (n:ValidationAssessment) REQUIRE n.assessmentId IS NODE KEY;
CREATE CONSTRAINT app_validationfinding_key IF NOT EXISTS FOR (n:ValidationFinding) REQUIRE n.findingId IS NODE KEY;
CREATE CONSTRAINT app_findinganalysisassessment_key IF NOT EXISTS FOR (n:FindingAnalysisAssessment) REQUIRE n.assessmentId IS NODE KEY;
CREATE CONSTRAINT app_finding_key IF NOT EXISTS FOR (n:Finding) REQUIRE n.findingId IS NODE KEY;

// ------------------------------------------------------------------
// Persistence-first analysis records
// ------------------------------------------------------------------
CREATE CONSTRAINT app_graphschemaversion_key IF NOT EXISTS FOR (n:GraphSchemaVersion) REQUIRE n.schemaVersion IS NODE KEY;
CREATE CONSTRAINT app_analysisrun_key IF NOT EXISTS FOR (n:AnalysisRun) REQUIRE n.analysisRunId IS NODE KEY;
CREATE CONSTRAINT app_analysisscope_key IF NOT EXISTS FOR (n:AnalysisScope) REQUIRE n.analysisScopeId IS NODE KEY;
CREATE CONSTRAINT app_inputsnapshot_key IF NOT EXISTS FOR (n:InputSnapshot) REQUIRE n.inputSnapshotId IS NODE KEY;
CREATE CONSTRAINT app_patternmatchingruleversion_key IF NOT EXISTS FOR (n:PatternMatchingRuleVersion) REQUIRE n.patternMatchingRuleVersionId IS NODE KEY;
CREATE CONSTRAINT app_findingpattern_key IF NOT EXISTS FOR (n:FindingPattern) REQUIRE n.findingPatternId IS NODE KEY;
CREATE CONSTRAINT app_findingpatternset_key IF NOT EXISTS FOR (n:FindingPatternSet) REQUIRE n.findingPatternSetId IS NODE KEY;
CREATE CONSTRAINT app_findingpatternsnapshot_key IF NOT EXISTS FOR (n:FindingPatternSnapshot) REQUIRE n.findingPatternSnapshotId IS NODE KEY;
CREATE CONSTRAINT app_findingbatch_key IF NOT EXISTS FOR (n:FindingBatch) REQUIRE n.findingBatchId IS NODE KEY;
CREATE CONSTRAINT app_findingbatchinputsnapshot_key IF NOT EXISTS FOR (n:FindingBatchInputSnapshot) REQUIRE n.findingBatchInputSnapshotId IS NODE KEY;
CREATE CONSTRAINT app_findingbatchrequest_key IF NOT EXISTS FOR (n:FindingBatchRequest) REQUIRE n.findingBatchRequestId IS NODE KEY;
CREATE CONSTRAINT app_findingbatchresult_key IF NOT EXISTS FOR (n:FindingBatchResult) REQUIRE n.findingBatchResultId IS NODE KEY;
CREATE CONSTRAINT app_findingpatternassessment_key IF NOT EXISTS FOR (n:FindingPatternAssessment) REQUIRE n.findingPatternAssessmentId IS NODE KEY;
CREATE CONSTRAINT app_candidate_key IF NOT EXISTS FOR (n:Candidate) REQUIRE n.candidateId IS NODE KEY;
CREATE CONSTRAINT app_candidategroupingdisposition_key IF NOT EXISTS FOR (n:CandidateGroupingDisposition) REQUIRE n.candidateGroupingDispositionId IS NODE KEY;
CREATE CONSTRAINT app_candidatecategoryassignment_key IF NOT EXISTS FOR (n:CandidateCategoryAssignment) REQUIRE n.candidateCategoryAssignmentId IS NODE KEY;
CREATE CONSTRAINT app_candidatepatternassociation_key IF NOT EXISTS FOR (n:CandidatePatternAssociation) REQUIRE n.candidatePatternAssociationId IS NODE KEY;
CREATE CONSTRAINT app_interventionproposal_key IF NOT EXISTS FOR (n:InterventionProposal) REQUIRE n.interventionProposalId IS NODE KEY;
CREATE CONSTRAINT app_patternoutcome_key IF NOT EXISTS FOR (n:PatternOutcome) REQUIRE n.patternOutcomeId IS NODE KEY;
CREATE CONSTRAINT app_patternclassificationrequest_key IF NOT EXISTS FOR (n:PatternClassificationRequest) REQUIRE n.patternClassificationRequestId IS NODE KEY;
CREATE CONSTRAINT app_comparisonscope_key IF NOT EXISTS FOR (n:ComparisonScope) REQUIRE n.comparisonScopeId IS NODE KEY;
CREATE CONSTRAINT app_pairselectiondecision_key IF NOT EXISTS FOR (n:PairSelectionDecision) REQUIRE n.pairSelectionDecisionId IS NODE KEY;
CREATE CONSTRAINT app_relationshipsubject_key IF NOT EXISTS FOR (n:RelationshipSubject) REQUIRE n.relationshipSubjectId IS NODE KEY;
CREATE CONSTRAINT app_judgementlogicversion_key IF NOT EXISTS FOR (n:JudgementLogicVersion) REQUIRE n.judgementLogicVersionId IS NODE KEY;
CREATE CONSTRAINT app_assessmentcampaign_key IF NOT EXISTS FOR (n:AssessmentCampaign) REQUIRE n.assessmentCampaignId IS NODE KEY;
CREATE CONSTRAINT app_assessmentselection_key IF NOT EXISTS FOR (n:AssessmentSelection) REQUIRE n.assessmentSelectionId IS NODE KEY;
CREATE CONSTRAINT app_assessmentrequest_key IF NOT EXISTS FOR (n:AssessmentRequest) REQUIRE n.assessmentRequestId IS NODE KEY;
CREATE CONSTRAINT app_evidencesnapshot_key IF NOT EXISTS FOR (n:EvidenceSnapshot) REQUIRE n.evidenceSnapshotId IS NODE KEY;
CREATE CONSTRAINT app_llmexecutionattempt_key IF NOT EXISTS FOR (n:LLMExecutionAttempt) REQUIRE n.llmExecutionAttemptId IS NODE KEY;
CREATE CONSTRAINT app_relationshipassessment_key IF NOT EXISTS FOR (n:RelationshipAssessment) REQUIRE n.relationshipAssessmentId IS NODE KEY;
CREATE CONSTRAINT app_assessmentcomparison_key IF NOT EXISTS FOR (n:AssessmentComparison) REQUIRE n.assessmentComparisonId IS NODE KEY;
CREATE CONSTRAINT app_groupingpolicyversion_key IF NOT EXISTS FOR (n:GroupingPolicyVersion) REQUIRE n.groupingPolicyVersionId IS NODE KEY;
CREATE CONSTRAINT app_groupingrun_key IF NOT EXISTS FOR (n:GroupingRun) REQUIRE n.groupingRunId IS NODE KEY;
CREATE CONSTRAINT app_groupingpreview_key IF NOT EXISTS FOR (n:GroupingPreview) REQUIRE n.groupingPreviewId IS NODE KEY;
CREATE CONSTRAINT app_groupingresult_key IF NOT EXISTS FOR (n:GroupingResult) REQUIRE n.groupingResultId IS NODE KEY;
CREATE CONSTRAINT app_groupingconflict_key IF NOT EXISTS FOR (n:GroupingConflict) REQUIRE n.groupingConflictId IS NODE KEY;
CREATE CONSTRAINT app_issuegroup_key IF NOT EXISTS FOR (n:IssueGroup) REQUIRE n.issueGroupId IS NODE KEY;
CREATE CONSTRAINT app_groupmembership_key IF NOT EXISTS FOR (n:GroupMembership) REQUIRE n.groupMembershipId IS NODE KEY;
CREATE CONSTRAINT app_groupdescriptioninputsnapshot_key IF NOT EXISTS FOR (n:GroupDescriptionInputSnapshot) REQUIRE n.groupDescriptionInputSnapshotId IS NODE KEY;
CREATE CONSTRAINT app_descriptiongenerationrequest_key IF NOT EXISTS FOR (n:DescriptionGenerationRequest) REQUIRE n.descriptionGenerationRequestId IS NODE KEY;
CREATE CONSTRAINT app_issuegroupdescription_key IF NOT EXISTS FOR (n:IssueGroupDescription) REQUIRE n.issueGroupDescriptionId IS NODE KEY;
CREATE CONSTRAINT app_issuegroupcategoryassignment_key IF NOT EXISTS FOR (n:IssueGroupCategoryAssignment) REQUIRE n.issueGroupCategoryAssignmentId IS NODE KEY;
CREATE CONSTRAINT app_relationshiptypedefinition_key IF NOT EXISTS FOR (n:RelationshipTypeDefinition) REQUIRE n.relationshipTypeDefinitionId IS NODE KEY;
CREATE CONSTRAINT app_semanticclassificationdefinition_key IF NOT EXISTS FOR (n:SemanticClassificationDefinition) REQUIRE n.semanticClassificationDefinitionId IS NODE KEY;

// ------------------------------------------------------------------
// Natural/idempotency keys for important analytical invariants
// ------------------------------------------------------------------
CREATE CONSTRAINT app_finding_pattern_identity IF NOT EXISTS FOR (n:FindingPattern) REQUIRE n.patternIdentityKey IS UNIQUE;
CREATE CONSTRAINT app_finding_pattern_set_identity IF NOT EXISTS FOR (n:FindingPatternSet) REQUIRE n.patternSetKey IS UNIQUE;
CREATE CONSTRAINT app_finding_pattern_snapshot_identity IF NOT EXISTS FOR (n:FindingPatternSnapshot) REQUIRE n.snapshotKey IS UNIQUE;
CREATE CONSTRAINT app_finding_batch_identity IF NOT EXISTS FOR (n:FindingBatch) REQUIRE n.batchKey IS UNIQUE;
CREATE CONSTRAINT app_finding_batch_result_request IF NOT EXISTS FOR (n:FindingBatchResult) REQUIRE n.findingBatchRequestId IS UNIQUE;
CREATE CONSTRAINT app_candidate_proposal_identity IF NOT EXISTS FOR (n:Candidate) REQUIRE n.proposalKey IS UNIQUE;
CREATE CONSTRAINT app_candidate_pattern_association_identity IF NOT EXISTS FOR (n:CandidatePatternAssociation) REQUIRE n.associationKey IS UNIQUE;
CREATE CONSTRAINT app_intervention_proposal_identity IF NOT EXISTS FOR (n:InterventionProposal) REQUIRE n.proposalKey IS UNIQUE;
CREATE CONSTRAINT app_pattern_outcome_identity IF NOT EXISTS FOR (n:PatternOutcome) REQUIRE n.outcomeKey IS UNIQUE;
CREATE CONSTRAINT app_pattern_outcome_once IF NOT EXISTS FOR (n:PatternOutcome) REQUIRE (n.analysisRunId, n.findingPatternSnapshotId) IS NODE KEY;
CREATE CONSTRAINT app_pair_selection_identity IF NOT EXISTS FOR (n:PairSelectionDecision) REQUIRE n.pairKey IS UNIQUE;
CREATE CONSTRAINT app_relationship_subject_identity IF NOT EXISTS FOR (n:RelationshipSubject) REQUIRE n.subjectKey IS UNIQUE;
CREATE CONSTRAINT app_assessment_campaign_identity IF NOT EXISTS FOR (n:AssessmentCampaign) REQUIRE n.campaignKey IS UNIQUE;
CREATE CONSTRAINT app_assessment_selection_identity IF NOT EXISTS FOR (n:AssessmentSelection) REQUIRE n.selectionKey IS UNIQUE;
CREATE CONSTRAINT app_assessment_request_identity IF NOT EXISTS FOR (n:AssessmentRequest) REQUIRE n.requestKey IS UNIQUE;
CREATE CONSTRAINT app_assessment_request_subject_once IF NOT EXISTS FOR (n:AssessmentRequest) REQUIRE (n.assessmentCampaignId, n.relationshipSubjectId, n.evidenceSnapshotId) IS NODE KEY;
CREATE CONSTRAINT app_assessment_request_result IF NOT EXISTS FOR (n:RelationshipAssessment) REQUIRE n.assessmentRequestId IS UNIQUE;
CREATE CONSTRAINT app_group_membership_identity IF NOT EXISTS FOR (n:GroupMembership) REQUIRE n.membershipKey IS UNIQUE;
CREATE CONSTRAINT app_grouping_result_per_run IF NOT EXISTS FOR (n:GroupingResult) REQUIRE n.groupingRunId IS UNIQUE;
CREATE CONSTRAINT app_description_generation_identity IF NOT EXISTS FOR (n:DescriptionGenerationRequest) REQUIRE n.generationKey IS UNIQUE;
CREATE CONSTRAINT app_issue_group_description_request IF NOT EXISTS FOR (n:IssueGroupDescription) REQUIRE n.descriptionRequestId IS UNIQUE;
CREATE CONSTRAINT app_issue_group_identity IF NOT EXISTS FOR (n:IssueGroup) REQUIRE (n.groupingRunId, n.groupKey) IS NODE KEY;
CREATE CONSTRAINT app_group_membership_once IF NOT EXISTS FOR (n:GroupMembership) REQUIRE (n.groupingRunId, n.candidateId) IS NODE KEY;
CREATE CONSTRAINT app_candidate_grouping_disposition_once IF NOT EXISTS FOR (n:CandidateGroupingDisposition) REQUIRE (n.groupingRunId, n.candidateId) IS NODE KEY;
CREATE CONSTRAINT app_candidate_batch_proposal_once IF NOT EXISTS FOR (n:Candidate) REQUIRE (n.findingBatchResultId, n.proposalOrdinal) IS NODE KEY;
CREATE CONSTRAINT app_pattern_snapshot_per_run IF NOT EXISTS FOR (n:FindingPatternSnapshot) REQUIRE (n.findingPatternId, n.analysisRunId) IS NODE KEY;

// ------------------------------------------------------------------
// Operational/query indexes (key constraints already create their own indexes)
// ------------------------------------------------------------------
CREATE INDEX app_analysis_run_status IF NOT EXISTS FOR (n:AnalysisRun) ON (n.status);
CREATE INDEX app_finding_batch_run_status IF NOT EXISTS FOR (n:FindingBatch) ON (n.analysisRunId, n.status);
CREATE INDEX app_pattern_classification_request_status IF NOT EXISTS FOR (n:PatternClassificationRequest) ON (n.status);
CREATE INDEX app_candidate_analysis_run IF NOT EXISTS FOR (n:Candidate) ON (n.analysisRunId);
CREATE INDEX app_relationship_subject_kind IF NOT EXISTS FOR (n:RelationshipSubject) ON (n.subjectKind);
CREATE INDEX app_assessment_campaign_status IF NOT EXISTS FOR (n:AssessmentCampaign) ON (n.status);
CREATE INDEX app_assessment_request_status IF NOT EXISTS FOR (n:AssessmentRequest) ON (n.status);
CREATE INDEX app_relationship_assessment_outcome IF NOT EXISTS FOR (n:RelationshipAssessment) ON (n.outcome);
CREATE INDEX app_grouping_run_status IF NOT EXISTS FOR (n:GroupingRun) ON (n.status);
CREATE INDEX app_issue_group_run IF NOT EXISTS FOR (n:IssueGroup) ON (n.groupingRunId);
CREATE INDEX app_execution_started_at IF NOT EXISTS FOR (n:Execution) ON (n.startedAt);
CREATE INDEX app_finding_category IF NOT EXISTS FOR (n:Finding) ON (n.category);

// ------------------------------------------------------------------
// Graph schema marker
// ------------------------------------------------------------------
MERGE (v:GraphSchemaVersion { schemaVersion: '1.2.0' })
ON CREATE SET v.schemaName = 'structured-output-analysis',
              v.description = 'Persistence-first finding, typed pattern evidence assessment, relationship assessment and grouping graph',
              v.installedAt = datetime(),
              v.targetDatabase = 'neo4j'
RETURN v.schemaName AS schemaName, v.schemaVersion AS schemaVersion, v.installedAt AS installedAt;
