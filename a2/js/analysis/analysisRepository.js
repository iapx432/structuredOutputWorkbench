/* =========================================
   Analysis data repository

   Read-only Neo4j queries used by the Analysis workspace.
   Aggregation into the displayed view model remains in
   analysisModel.js, not in these Cypher statements.
========================================= */

import { canonicalJson, sha256Hex } from "./persistenceFirst/domain/identity.js";

export const LIST_ANALYSIS_SCHEMAS_CYPHER = `
MATCH (execution:Execution)
WHERE execution.experimentId = $experimentId
  AND toInteger(execution.experimentVersion) = $experimentVersion
MATCH (schema:Schema)<-[:USES_SCHEMA]-(execution)
WHERE schema.hash = $schemaHash
RETURN
    schema.schemaId AS schemaId,
    schema.name AS name,
    toFloat(schema.version) AS version,
    schema.hash AS hash,
    count(DISTINCT execution) AS executionCount
ORDER BY version DESC, name ASC, schemaId ASC
`;


export const LOAD_SCHEMA_EXECUTIONS_CYPHER = `
MATCH (execution:Execution)
WHERE execution.experimentId = $experimentId
  AND toInteger(execution.experimentVersion) = $experimentVersion
MATCH (schema:Schema)<-[:USES_SCHEMA]-(execution)
WHERE schema.hash = $schemaHash
OPTIONAL MATCH (testCase:TestCase)-[:HAS_EXECUTION]->(execution)
OPTIONAL MATCH (execution)-[:RECEIVED]->(response:Response)
OPTIONAL MATCH (execution)-[:USES_EFFECTIVE_SYSTEM_MESSAGE { role: "system" }]->(systemMessage:EffectiveSystemMessage)
OPTIONAL MATCH (execution)-[:USES_STATIC_GUIDANCE]->(staticGuidance:StaticGuidance)
OPTIONAL MATCH (execution)-[:USES_MODEL]->(executionModel:Model)
OPTIONAL MATCH (execution)-[:USES_CONFIG]->(executionModelConfig:ModelConfig)
CALL {
    WITH execution
    OPTIONAL MATCH (execution)-[:HAS_VALIDATION]->(:ValidationAssessment)-[:HAS_FINDING]->(validationFinding:ValidationFinding)
    RETURN collect(DISTINCT CASE
        WHEN validationFinding IS NULL THEN null
        ELSE {
            findingId: validationFinding.findingId,
            propertyPath: validationFinding.propertyPath,
            rule: validationFinding.rule,
            severity: validationFinding.severity,
            message: validationFinding.message
        }
    END) AS validationFindings
}
CALL {
    WITH execution
    OPTIONAL MATCH (execution)-[:HAS_ASSESSMENT]->(assessment:FindingAnalysisAssessment)
    OPTIONAL MATCH (assessmentRun:AnalysisRun)-[:HAS_FINDINGS_ASSESSMENT]->(assessment)
    OPTIONAL MATCH (assessmentRun)-[:HAS_SCOPE]->(assessmentScope:AnalysisScope)
    OPTIONAL MATCH (assessment)-[identifies:IDENTIFIES]->(finding:Finding)
    RETURN collect(DISTINCT CASE
        WHEN assessment IS NULL THEN null
        ELSE {
            assessment: {
                assessmentId: assessment.assessmentId,
                findingsAnalysisRunId: assessmentRun.analysisRunId,
                assessmentVersion: toFloat(assessment.assessmentVersion),
                analysisVersion: toFloat(assessment.analysisVersion),
                promptVersion: toFloat(assessment.promptVersion),
                analysisModelProvider: assessment.analysisModelProvider,
                analysisModelTag: assessment.analysisModelTag,
                analysisModelConfigId: assessment.analysisModelConfigId,
                analysisModelConfigVersion: toFloat(assessment.analysisModelConfigVersion),
                analysisThinkingMode: assessment.analysisThinkingMode,
                overallJudgement: assessment.overallJudgement,
                rationale: assessment.rationale,
                assessedAt: assessment.assessedAt,
                findingCount: toFloat(assessment.findingCount),
                analysisRequestText: assessment.analysisRequestText,
                analysisResponseText: assessment.analysisResponseText,
                analysisThinkingContent: assessment.analysisThinkingContent,
                analysisMetricsJson: assessment.analysisMetricsJson,
                responseRecoveryAttempt: assessment.responseRecoveryAttempt,
                responseRecoveryReason: assessment.responseRecoveryReason
            },
            findingsAnalysisRun: CASE WHEN assessmentRun IS NULL THEN null ELSE {
                analysisRunId: assessmentRun.analysisRunId,
                schemaId: assessmentRun.schemaId,
                analysisType: assessmentRun.analysisType,
                experimentId: assessmentRun.experimentId,
                experimentVersion: toFloat(assessmentRun.experimentVersion),
                experimentHash: assessmentRun.experimentHash,
                assetReferencesJson: assessmentRun.assetReferencesJson
            } END,
            findingsAnalysisScope: CASE WHEN assessmentScope IS NULL THEN null ELSE {
                analysisScopeId: assessmentScope.analysisScopeId,
                schemaId: assessmentScope.schemaId,
                executionIdsJson: assessmentScope.executionIdsJson,
                scopeHash: assessmentScope.scopeHash,
                experimentId: assessmentScope.experimentId,
                experimentVersion: toFloat(assessmentScope.experimentVersion),
                experimentHash: assessmentScope.experimentHash,
                assetReferencesJson: assessmentScope.assetReferencesJson
            } END,
            finding: CASE WHEN finding IS NULL THEN null ELSE {
                findingId: finding.findingId,
                category: finding.category,
                subcategory: finding.subcategory,
                targetAssetType: finding.targetAssetType,
                title: finding.title,
                description: finding.description,
                evidenceText: finding.evidenceText,
                recommendationTitle: finding.recommendationTitle,
                recommendationText: finding.recommendationText,
                affectedPropertyPathsJson: finding.affectedPropertyPathsJson,
                relatedOutcomeIdsJson: finding.relatedOutcomeIdsJson,
                disposition: finding.disposition,
                priority: finding.priority,
                confidence: identifies.confidence
            } END
        }
    END) AS analysisRecords
}
RETURN
    execution.experimentId AS experimentId,
    toFloat(execution.experimentVersion) AS experimentVersion,
    schema.schemaId AS schemaId,
    schema.name AS schemaName,
    toFloat(schema.version) AS schemaVersion,
    schema.definitionJson AS definitionJson,
    execution.executionId AS executionId,
    testCase.testCaseId AS testCaseId,
    execution.corpusClass AS corpusClass,
    execution.questionSource AS questionSource,
    execution.questionId AS questionId,
    execution.questionSetId AS questionSetId,
    execution.questionSetVersion AS questionSetVersion,
    execution.startedAt AS startedAt,
    execution.assetReferencesJson AS assetReferencesJson,
    testCase.question AS question,
    staticGuidance.mode AS mode,
    staticGuidance.sourceAssetsJson AS staticSourceAssetsJson,
    executionModel.provider AS executionModelProvider,
    executionModel.modelTag AS executionModelTag,
    executionModel.resolvedName AS executionModelResolvedName,
    executionModel.digest AS executionModelDigest,
    executionModel.modelVersion AS executionModelVersion,
    executionModelConfig.configId AS executionModelConfigId,
    executionModelConfig.parametersJson AS executionModelParametersJson,
    executionModelConfig.optionsJson AS executionModelOptionsJson,
    executionModelConfig.contextSize AS executionModelContextSize,
    systemMessage.content AS systemMessageContent,
    response.normalisedResultJson AS normalisedResultJson,
    response.finalContent AS finalContent,
    response.thinkingContent AS thinkingContent,
    response.metricsJson AS metricsJson,
    validationFindings,
    analysisRecords
ORDER BY startedAt ASC, executionId ASC
`;


export async function loadAvailableSchemas(executeReadQuery, experiment) {
    if (typeof executeReadQuery !== "function") throw new TypeError("A read-query function is required.");
    const experimentId = experiment?.id ?? experiment?.experimentId;
    const experimentVersion = Number(experiment?.version ?? experiment?.experimentVersion);
    const schema = experiment?.assets?.schema;
    if (typeof experimentId !== "string" || !experimentId.trim() || !Number.isSafeInteger(experimentVersion) || experimentVersion < 1 || !schema || typeof schema !== "object") {
        throw new TypeError("A valid experiment identity and resolved schema asset are required to load Analysis schemas.");
    }
    const schemaHash = await sha256Hex(canonicalJson(schema));
    const result = await executeReadQuery(LIST_ANALYSIS_SCHEMAS_CYPHER, { experimentId, experimentVersion, schemaHash });
    return result.records ?? [];
}


export async function loadSchemaExecutions(executeReadQuery, experiment) {
    if (typeof executeReadQuery !== "function") throw new TypeError("A read-query function is required.");
    const experimentId = experiment?.id ?? experiment?.experimentId;
    const experimentVersion = Number(experiment?.version ?? experiment?.experimentVersion);
    const schema = experiment?.assets?.schema;
    if (typeof experimentId !== "string" || !experimentId.trim() || !Number.isSafeInteger(experimentVersion) || experimentVersion < 1 || !schema || typeof schema !== "object") {
        throw new TypeError("A valid experiment identity and resolved schema asset are required to load executions.");
    }
    const schemaHash = await sha256Hex(canonicalJson(schema));
    const result = await executeReadQuery(LOAD_SCHEMA_EXECUTIONS_CYPHER, {
        experimentId,
        experimentVersion,
        schemaHash
    });
    return result.records ?? [];
}


export const LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER = `
MATCH (schema:Schema { schemaId: $schemaId })-[:HAS_CURRENT_ISSUE_SYNTHESIS]->(synthesis:IssueSynthesis)
OPTIONAL MATCH (synthesis)-[:CLASSIFIES_PATTERN]->(patternOutcome:SynthesisPatternOutcome)
WITH synthesis, collect(DISTINCT properties(patternOutcome)) AS patternOutcomes
OPTIONAL MATCH (synthesis)-[:IDENTIFIES_ISSUE]->(underlyingIssue:UnderlyingIssue)
OPTIONAL MATCH (underlyingIssue)-[:HAS_INTERVENTION]->(intervention:Intervention)
OPTIONAL MATCH (underlyingIssue)-[:SUPPORTED_BY]->(sourceFinding:Issue)
RETURN
    properties(synthesis) AS synthesis,
    properties(underlyingIssue) AS underlyingIssue,
    properties(intervention) AS intervention,
    collect(DISTINCT sourceFinding.issueId) AS sourceFindingIds,
    patternOutcomes AS patternOutcomes
ORDER BY underlyingIssue.title ASC, intervention.title ASC
`;


export async function loadCurrentIssueSynthesis(executeReadQuery, schemaId) {
    if (typeof executeReadQuery !== "function") {
        throw new TypeError("A read-query function is required.");
    }
    if (typeof schemaId !== "string" || !schemaId.trim()) {
        throw new TypeError("A schemaId is required.");
    }
    const result = await executeReadQuery(
        LOAD_CURRENT_ISSUE_SYNTHESIS_CYPHER,
        { schemaId }
    );
    return result.records ?? [];
}

const PERSISTENCE_FIRST_GROUPS_PROJECTION_CYPHER = `
OPTIONAL MATCH (run)-[:HAS_GROUPING_RUN]->(groupingRun:GroupingRun { status: "COMPLETED" })
    -[:PRODUCES_GROUPING_RESULT]->(groupingResult:GroupingResult { complete: true })
WITH run, groupingRun, groupingResult
ORDER BY run.createdAt DESC, groupingRun.createdAt DESC
LIMIT 1
CALL {
    WITH run
    OPTIONAL MATCH (run)-[:HAS_PATTERN_OUTCOME]->(patternOutcome:PatternOutcome)
    OPTIONAL MATCH (patternOutcome)-[:CLASSIFIES_PATTERN]->(patternSnapshot:FindingPatternSnapshot)
    OPTIONAL MATCH (patternOutcome)-[:ASSOCIATED_WITH_CANDIDATE]->(outcomeCandidate:Candidate)
    WITH patternOutcome, patternSnapshot, collect(DISTINCT outcomeCandidate.candidateId) AS candidateIds
    RETURN collect(CASE WHEN patternOutcome IS NULL THEN null ELSE {
        outcome: properties(patternOutcome),
        snapshot: properties(patternSnapshot),
        candidateIds: candidateIds
    } END) AS patternOutcomes
}
CALL {
    WITH groupingRun
    OPTIONAL MATCH (groupingRun)-[:HAS_ISSUE_GROUP]->(group:IssueGroup)
    OPTIONAL MATCH (group)-[:HAS_MEMBERSHIP]->(membership:GroupMembership)-[:INCLUDES_CANDIDATE]->(candidate:Candidate)
    OPTIONAL MATCH (candidate)-[:HAS_CATEGORY_ASSIGNMENT]->(categoryAssignment:CandidateCategoryAssignment)
    OPTIONAL MATCH (candidate)-[:PROPOSES_INTERVENTION]->(intervention:InterventionProposal)
    OPTIONAL MATCH (candidate)-[:HAS_PATTERN_ASSOCIATION]->(association:CandidatePatternAssociation)
    OPTIONAL MATCH (association)-[:ASSOCIATES_PATTERN_SNAPSHOT]->(associatedSnapshot:FindingPatternSnapshot)
    OPTIONAL MATCH (patternAssessment:FindingPatternAssessment)-[:HAS_CANDIDATE_ASSOCIATION]->(association)
    OPTIONAL MATCH (candidate)-[:DERIVED_FROM]->(snapshot:FindingPatternSnapshot)
        -[sourceRel:INCLUDES_FINDING]->(sourceFinding:Finding)
    WITH group, membership, candidate,
        collect(DISTINCT properties(categoryAssignment)) AS categoryAssignments,
        collect(DISTINCT properties(intervention)) AS interventionProposals,
        collect(DISTINCT CASE WHEN association IS NULL THEN null ELSE {
            association: properties(association),
            patternSnapshot: properties(associatedSnapshot),
            patternAssessment: properties(patternAssessment)
        } END) AS candidatePatternAssociations,
        collect(DISTINCT CASE WHEN sourceFinding IS NULL THEN null ELSE {
            findingId: sourceFinding.findingId,
            executionId: sourceRel.sourceExecutionId
        } END) AS sourceOccurrences
    WITH group, collect(CASE WHEN candidate IS NULL THEN null ELSE {
        membership: properties(membership),
        candidate: properties(candidate),
        categoryAssignments: categoryAssignments,
        interventionProposals: interventionProposals,
        candidatePatternAssociations: candidatePatternAssociations,
        sourceOccurrences: sourceOccurrences
    } END) AS members
    RETURN collect(CASE WHEN group IS NULL THEN null ELSE {
        issueGroup: properties(group),
        members: members
    } END) AS issueGroups
}
CALL {
    WITH groupingRun
    OPTIONAL MATCH (groupingRun)-[:HAS_GROUPING_CONFLICT]->(conflict:GroupingConflict)
    RETURN collect(properties(conflict)) AS groupingConflicts
}
CALL {
    WITH groupingRun
    OPTIONAL MATCH (groupingRun)-[:HAS_CANDIDATE_DISPOSITION]->(disposition:CandidateGroupingDisposition)
    RETURN collect(properties(disposition)) AS candidateDispositions
}
CALL {
    // Validation failures are read only from FindingBatchRequests owned by
    // this exact AnalysisRun. A recovered failure remains visible even when
    // a later attempt in the same request succeeds.
    WITH run
    OPTIONAL MATCH (run)-[:HAS_FINDING_BATCH]->(batch:FindingBatch)
        -[:HAS_REQUEST]->(request:FindingBatchRequest)
        -[:HAS_EXECUTION_ATTEMPT]->(attempt:LLMExecutionAttempt)
    WHERE attempt.isValidationFailure = true
    CALL {
        WITH batch
        OPTIONAL MATCH (batch)-[:HAS_INPUT_SNAPSHOT]->(:FindingBatchInputSnapshot)
            -[:INCLUDES_PATTERN_SNAPSHOT]->(snapshot:FindingPatternSnapshot)
        WITH snapshot
        OPTIONAL MATCH (snapshot)-[:INCLUDES_FINDING]->(sourceFinding:Finding)
        WITH snapshot, collect(DISTINCT CASE WHEN sourceFinding IS NULL THEN null ELSE {
            findingId: sourceFinding.findingId,
            category: sourceFinding.category,
            subcategory: sourceFinding.subcategory,
            title: sourceFinding.title,
            description: sourceFinding.description,
            evidenceText: sourceFinding.evidenceText,
            recommendationTitle: sourceFinding.recommendationTitle,
            recommendationText: sourceFinding.recommendationText,
            targetAssetType: sourceFinding.targetAssetType,
            disposition: sourceFinding.disposition,
            priority: sourceFinding.priority
        } END) AS sourceFindings
        RETURN collect(CASE WHEN snapshot IS NULL THEN null ELSE {
            snapshot: properties(snapshot),
            sourceFindings: sourceFindings
        } END) AS patternSnapshots
    }
    CALL {
        WITH request
        OPTIONAL MATCH (request)-[:HAS_EXECUTION_ATTEMPT]->(requestAttempt:LLMExecutionAttempt)
        RETURN collect(CASE WHEN requestAttempt IS NULL THEN null ELSE properties(requestAttempt) END) AS requestAttempts
    }
    RETURN collect(CASE WHEN attempt IS NULL THEN null ELSE {
        event: properties(attempt),
        request: properties(request),
        batch: properties(batch),
        patternSnapshots: patternSnapshots,
        requestAttempts: requestAttempts
    } END) AS validationFailureEvents
}
CALL {
    WITH run
    OPTIONAL MATCH (candidate:Candidate { analysisRunId: run.analysisRunId })
    RETURN collect(CASE WHEN candidate IS NULL THEN null ELSE properties(candidate) END) AS runCandidates
}
RETURN
    properties(run) AS analysisRun,
    properties(groupingRun) AS groupingRun,
    properties(groupingResult) AS groupingResult,
    issueGroups,
    patternOutcomes,
    groupingConflicts,
    candidateDispositions,
    validationFailureEvents,
    runCandidates
`;

export const LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER = `
MATCH (run:AnalysisRun { experimentId: $experimentId, experimentVersion: $experimentVersion })
MATCH (run)-[:HAS_SCOPE]->(scope:AnalysisScope)
WHERE run.analysisType = "INTERVENTION_ANALYSIS"
  AND scope.experimentId = run.experimentId
  AND toInteger(scope.experimentVersion) = toInteger(run.experimentVersion)
  AND ($executionIdsJson IS NULL OR scope.executionIdsJson = $executionIdsJson)
${PERSISTENCE_FIRST_GROUPS_PROJECTION_CYPHER}
`;

export const LOAD_PERSISTENCE_FIRST_GROUPS_FOR_ANALYSIS_RUN_CYPHER = `
MATCH (run:AnalysisRun { analysisRunId: $analysisRunId })
MATCH (run)-[:HAS_SCOPE]->(scope:AnalysisScope)
WHERE run.analysisType = "INTERVENTION_ANALYSIS"
  AND scope.experimentId = run.experimentId
  AND toInteger(scope.experimentVersion) = toInteger(run.experimentVersion)
${PERSISTENCE_FIRST_GROUPS_PROJECTION_CYPHER}
`;



export async function loadLatestPersistenceFirstGroupRows(executeReadQuery, experiment, executionRows = null) {
    if (typeof executeReadQuery !== "function") throw new TypeError("A read-query function is required.");
    const experimentId = experiment?.id ?? experiment?.experimentId;
    const experimentVersion = Number(experiment?.version ?? experiment?.experimentVersion);
    if (typeof experimentId !== "string" || !experimentId.trim() || !Number.isSafeInteger(experimentVersion) || experimentVersion < 1) {
        throw new TypeError("A valid experiment identity is required to load Intervention Analysis results.");
    }
    const executionIdsJson = Array.isArray(executionRows)
        ? JSON.stringify(executionRows.map(row => row.executionId).filter(Boolean).sort())
        : null;
    const result = await executeReadQuery(LOAD_LATEST_PERSISTENCE_FIRST_GROUPS_CYPHER, {
        experimentId,
        experimentVersion,
        executionIdsJson
    });
    return result.records ?? [];
}


/** Load one explicitly selected historical Intervention Analysis run. */
export async function loadPersistenceFirstGroupRowsForAnalysisRun(executeReadQuery, analysisRunId) {
    if (typeof executeReadQuery !== "function") throw new TypeError("A read-query function is required.");
    if (typeof analysisRunId !== "string" || !analysisRunId.trim()) {
        throw new TypeError("An analysisRunId is required to load an explicit Intervention Analysis run.");
    }
    const result = await executeReadQuery(LOAD_PERSISTENCE_FIRST_GROUPS_FOR_ANALYSIS_RUN_CYPHER, {
        analysisRunId: analysisRunId.trim()
    });
    return result.records ?? [];
}


export const VALIDATION_FAILURE_COMPARISON_READ_MODEL = Object.freeze({
    id: "validation-failure.comparison",
    version: 1,
    subject: "LLMExecutionAttempt",
    purpose: "Compare persisted validation failure attempts across explicitly selected Experiment versions.",
    scope: ["selectedExperimentVersions"],
    resultGrain: [
        "experimentId",
        "experimentVersion",
        "analysisRunId",
        "stage",
        "validationCode",
        "provider",
        "modelTag",
        "modelConfigId"
    ],
    dimensions: [
        "experimentId",
        "experimentVersion",
        "analysisRunId",
        "analysisRunCreatedAt",
        "analysisPurpose",
        "executionCount",
        "stage",
        "validationCode",
        "provider",
        "modelTag",
        "modelConfigId",
        "modelConfigParametersJson",
        "modelConfigOptionsJson",
        "modelConfigContextSize"
    ],
    measures: Object.freeze({
        failedAttemptCount: Object.freeze({
            counts: "LLMExecutionAttempt",
            identity: "llmExecutionAttemptId",
            aggregation: "count-distinct",
            additive: true
        }),
        requestCount: Object.freeze({
            counts: "FindingBatchRequest",
            identity: "findingBatchRequestId",
            aggregation: "count-distinct-within-result-row",
            additive: false
        }),
        initialAttemptFailureCount: Object.freeze({
            counts: "LLMExecutionAttempt",
            identity: "llmExecutionAttemptId",
            aggregation: "count-distinct-where-recoveryAttempt-false",
            additive: true
        }),
        recoveryAttemptFailureCount: Object.freeze({
            counts: "LLMExecutionAttempt",
            identity: "llmExecutionAttemptId",
            aggregation: "count-distinct-where-recoveryAttempt-true",
            additive: true
        }),
        recoveredFailureCount: Object.freeze({
            counts: "LLMExecutionAttempt",
            identity: "llmExecutionAttemptId",
            aggregation: "count-distinct-with-later-succeeded-attempt-in-same-stage-and-request",
            additive: true
        }),
        unrecoveredFailureCount: Object.freeze({
            counts: "LLMExecutionAttempt",
            identity: "llmExecutionAttemptId",
            aggregation: "count-distinct-without-later-succeeded-attempt-in-same-stage-and-request",
            additive: true
        })
    }),
    filters: ["stage", "validationCode", "provider", "modelTag"],
    defaultLimit: 100,
    maximumLimit: 250
});


export const LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER = `
UNWIND $experimentScopes AS selected
MATCH (run:AnalysisRun {
    experimentId: selected.id,
    experimentVersion: selected.version
})-[:HAS_SCOPE]->(scope:AnalysisScope)
MATCH (run)-[:HAS_FINDING_BATCH]->(batch:FindingBatch)
    -[:HAS_REQUEST]->(request:FindingBatchRequest)
    -[:HAS_EXECUTION_ATTEMPT]->(attempt:LLMExecutionAttempt)
WHERE run.analysisType = "INTERVENTION_ANALYSIS"
  AND attempt.isValidationFailure = true
  AND scope.experimentId = run.experimentId
  AND toInteger(scope.experimentVersion) = toInteger(run.experimentVersion)
OPTIONAL MATCH (request)-[:USES_MODEL]->(model:Model)
OPTIONAL MATCH (request)-[:USES_MODEL_CONFIG]->(modelConfig:ModelConfig)
CALL {
    WITH request, attempt
    OPTIONAL MATCH (request)-[:HAS_EXECUTION_ATTEMPT]->(laterAttempt:LLMExecutionAttempt)
    WHERE laterAttempt.stage = attempt.stage
      AND toInteger(laterAttempt.attemptNumber) > toInteger(attempt.attemptNumber)
      AND laterAttempt.status = "SUCCEEDED"
    RETURN count(laterAttempt) > 0 AS recovered
}
WITH run, scope, request, attempt, model, modelConfig, recovered,
    coalesce(attempt.provider, model.provider, "unknown") AS provider,
    coalesce(attempt.modelTag, model.modelTag, "unknown") AS modelTag,
    coalesce(modelConfig.configId, request.modelConfigId, "unknown") AS modelConfigId
WHERE ($stage IS NULL OR attempt.stage = $stage)
  AND ($validationCode IS NULL OR attempt.validationFailureCode = $validationCode)
  AND ($providerFilter IS NULL OR provider = $providerFilter)
  AND ($modelTagFilter IS NULL OR modelTag = $modelTagFilter)
RETURN
    run.experimentId AS experimentId,
    toInteger(run.experimentVersion) AS experimentVersion,
    run.experimentHash AS experimentHash,
    run.analysisRunId AS analysisRunId,
    run.createdAt AS analysisRunCreatedAt,
    run.analysisPurpose AS analysisPurpose,
    run.schemaId AS schemaId,
    scope.scopeHash AS scopeHash,
    toInteger(scope.executionCount) AS executionCount,
    attempt.stage AS stage,
    attempt.validationFailureCode AS validationCode,
    provider,
    modelTag,
    modelConfigId,
    modelConfig.parametersJson AS modelConfigParametersJson,
    modelConfig.optionsJson AS modelConfigOptionsJson,
    modelConfig.contextSize AS modelConfigContextSize,
    count(DISTINCT attempt.llmExecutionAttemptId) AS failedAttemptCount,
    count(DISTINCT request.findingBatchRequestId) AS requestCount,
    count(DISTINCT CASE WHEN coalesce(attempt.recoveryAttempt, false) = false
        THEN attempt.llmExecutionAttemptId END) AS initialAttemptFailureCount,
    count(DISTINCT CASE WHEN coalesce(attempt.recoveryAttempt, false) = true
        THEN attempt.llmExecutionAttemptId END) AS recoveryAttemptFailureCount,
    count(DISTINCT CASE WHEN recovered THEN attempt.llmExecutionAttemptId END) AS recoveredFailureCount,
    count(DISTINCT CASE WHEN NOT recovered THEN attempt.llmExecutionAttemptId END) AS unrecoveredFailureCount,
    min(coalesce(attempt.validationFailureAt, attempt.completedAt)) AS firstFailureAt,
    max(coalesce(attempt.validationFailureAt, attempt.completedAt)) AS lastFailureAt
ORDER BY analysisRunCreatedAt DESC, experimentId ASC, experimentVersion ASC,
    analysisRunId ASC, stage ASC, validationCode ASC, provider ASC, modelTag ASC, modelConfigId ASC
// The Neo4j JavaScript driver sends ordinary JS numbers as FLOAT values. SKIP
// and LIMIT require INTEGER expressions, so coerce the validated paging values
// at the Cypher boundary rather than leaking driver numeric representation here.
SKIP toInteger($skip)
LIMIT toInteger($limitPlusOne)
`;


function normaliseComparisonExperimentScopes(experimentScopes) {
    if (!Array.isArray(experimentScopes) || experimentScopes.length === 0) {
        throw new TypeError("Select at least one Experiment version for validation-failure comparison.");
    }
    if (experimentScopes.length > 50) throw new RangeError("A validation-failure comparison can include at most 50 Experiment versions.");
    const seen = new Set();
    return experimentScopes.map((item, index) => {
        const id = item?.id ?? item?.experimentId;
        const version = Number(item?.version ?? item?.experimentVersion);
        if (typeof id !== "string" || !id.trim() || !Number.isSafeInteger(version) || version < 1) {
            throw new TypeError(`Experiment comparison scope ${index + 1} requires a valid id and positive integer version.`);
        }
        const key = `${id.trim()}@${version}`;
        if (seen.has(key)) throw new Error(`Duplicate Experiment comparison scope: ${key}`);
        seen.add(key);
        return { id: id.trim(), version };
    }).sort((a, b) => a.id.localeCompare(b.id) || a.version - b.version);
}

function normaliseComparisonFilter(value, name) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value !== "string" || value.trim().length > 128) {
        throw new TypeError(`${name} must be a string of 128 characters or fewer.`);
    }
    return value.trim() || null;
}


/**
 * Load a governed, aggregated comparison projection. The selected Experiment
 * versions are explicit; each AnalysisRun remains a separate result dimension.
 */
export async function loadValidationFailureComparisonRows(executeReadQuery, experimentScopes, filters = {}, paging = {}) {
    if (typeof executeReadQuery !== "function") throw new TypeError("A read-query function is required.");
    const selectedScopes = normaliseComparisonExperimentScopes(experimentScopes);
    const skip = paging.skip ?? 0;
    const limit = paging.limit ?? VALIDATION_FAILURE_COMPARISON_READ_MODEL.defaultLimit;
    if (!Number.isSafeInteger(skip) || skip < 0) throw new RangeError("Comparison paging skip must be a non-negative integer.");
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > VALIDATION_FAILURE_COMPARISON_READ_MODEL.maximumLimit) {
        throw new RangeError(`Comparison page size must be between 1 and ${VALIDATION_FAILURE_COMPARISON_READ_MODEL.maximumLimit}.`);
    }
    const parameters = {
        experimentScopes: selectedScopes,
        stage: normaliseComparisonFilter(filters.stage, "stage filter"),
        validationCode: normaliseComparisonFilter(filters.validationCode, "validation-code filter"),
        providerFilter: normaliseComparisonFilter(filters.provider, "provider filter"),
        modelTagFilter: normaliseComparisonFilter(filters.modelTag, "model-tag filter"),
        skip,
        limitPlusOne: limit + 1
    };
    const result = await executeReadQuery(LOAD_VALIDATION_FAILURE_COMPARISON_CYPHER, parameters);
    const returnedRows = result.records ?? [];
    return {
        readModel: {
            id: VALIDATION_FAILURE_COMPARISON_READ_MODEL.id,
            version: VALIDATION_FAILURE_COMPARISON_READ_MODEL.version,
            resultGrain: VALIDATION_FAILURE_COMPARISON_READ_MODEL.resultGrain
        },
        records: returnedRows.slice(0, limit),
        paging: { skip, limit, hasMore: returnedRows.length > limit }
    };
}

