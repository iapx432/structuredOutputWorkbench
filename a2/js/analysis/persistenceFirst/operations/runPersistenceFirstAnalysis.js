/* =========================================
   Persistence-first cross-execution analysis orchestration.

   Application-owned state is committed before dependent LLM calls. The LLM
   proposes candidates and judges one pre-established candidate pair at a time;
   identity, provenance, accounting and grouping remain deterministic here.
========================================= */

import { canonicalJson, sha256Hex } from "../domain/identity.js";
import { createAnalysisModelConfigRecord } from "../domain/modelConfig.js";
import { createAnalysisRunContext } from "../domain/analysisRun.js";
import { buildValidationFailureEventMetadata } from "../domain/validation/validationFailureEvent.js";
import { buildFindingPatternSet } from "../domain/patterns/findingPatterns.js";
import { createCandidatesFromFindingBatchResult } from "../domain/candidates/candidateFactory.js";
import {
    buildExhaustiveCandidateComparisonPairs,
    createComparisonScope
} from "../domain/relationships/relationshipSubjects.js";
import {
    CANDIDATE_COMPARISON_JSON_SCHEMA,
    createAssessmentCampaign,
    createAssessmentRequest,
    createEvidenceSnapshot,
    createJudgementLogicVersion,
    createRelationshipAssessment,
    validateCandidateComparisonJudgement
} from "../domain/assessment/relationshipAssessment.js";
import { buildEquivalenceGrouping } from "../domain/grouping/equivalenceGrouping.js";
import {
    buildCandidateProposalRequest,
    parseCandidateProposalResponse,
    buildCandidateProposalRecoveryRequest,
    buildCandidateReference,
    buildPatternAssociationRequest,
    parsePatternAssociationResponse,
    buildPatternAssociationRecoveryRequest,
    IssueInterventionParseError,
    buildUnassignedPatternClassificationRequest,
    parseUnassignedPatternClassificationResponse
} from "../../issueInterventionAnalysis.js";
import { extractFinalResponseText } from "../../analysisFindings.js";
import { createAnalysisGraphRepository } from "../persistence/analysisGraphRepository.js";

const GRAPH_SCHEMA = Object.freeze({
    databaseName: "neo4j",
    schemaName: "structured-output-analysis",
    schemaVersion: "1.2.0"
});

const FINDING_BATCH_MAX_CHARACTERS = 30000;
const COMPARISON_LOGIC_VERSION = "candidate-comparison-v2";
const GROUPING_POLICY_VERSION = "equivalence-conflict-preserving-v1";

const COMPARISON_SYSTEM_PROMPT = `You are making one bounded semantic comparison between two proposed underlying issues in a structured-output interpretation system.

Determine whether the two candidates describe the same underlying issue, distinct but related issues, unrelated issues, or whether the supplied evidence is insufficient.

Use SAME_UNDERLYING_ISSUE only when the candidates represent the same underlying cause or problem, not merely similar wording, categories, target assets, symptoms, or proposed remedies. It is an equivalence judgement: it must be defensible as symmetric and transitive.

Use RELATED_BUT_DISTINCT when there is a meaningful relationship but the candidates should remain separate. Use UNRELATED when no meaningful underlying relationship is supported. Use INSUFFICIENT_EVIDENCE when the evidence does not justify any of the other outcomes. Do not force a decision.

Assess the candidate descriptions and their source evidence, not just their titles. Each source pattern includes the candidateAssociation that records how the finding-batch analysis related that pattern to this candidate. Interpret those roles carefully: DIRECT_SUPPORT means it was assessed as direct evidence; CONTEXTUAL is relevant context but is not direct support; COUNTER_EVIDENCE challenges, qualifies or contradicts the candidate. These are prior semantic assessments, not unquestionable facts: inspect the quoted excerpt and underlying source finding evidence, and do not treat contextual evidence as support. Weigh counter-evidence explicitly when deciding whether two candidates express the same underlying issue. Do not make a grouping decision across any other candidates. Do not invent evidence, identifiers, or categories. Return one JSON object matching the supplied schema. Include a concise rationale. Use an empty semanticClassifications array when no listed classification is supported.`;

const COMPARISON_LOGIC_DEFINITION = Object.freeze({
    purpose: "Semantic pairwise judgement of two candidate issue propositions",
    systemPrompt: COMPARISON_SYSTEM_PROMPT,
    outcomes: ["SAME_UNDERLYING_ISSUE", "RELATED_BUT_DISTINCT", "UNRELATED", "INSUFFICIENT_EVIDENCE"],
    semanticClassifications: ["interpretive", "structural", "semantic", "relationship", "representation", "ontological", "validation", "property_type", "guidance_gap"],
    rules: [
        "SAME_UNDERLYING_ISSUE must be an equivalence judgement, not a similarity judgement",
        "RELATED_BUT_DISTINCT and UNRELATED prohibit automatic merging",
        "INSUFFICIENT_EVIDENCE neither permits nor prohibits merging",
        "failed calls and invalid responses are not semantic judgements"
    ]
});

const GROUPING_POLICY_DEFINITION = Object.freeze({
    algorithm: "union-find equivalence components over SAME_UNDERLYING_ISSUE assessments",
    conflictRule: "RELATED_BUT_DISTINCT or UNRELATED within a SAME-connected component creates a conflict component",
    incompleteRule: "do not create authoritative groups until every selected pair has a completed assessment",
    confidenceRule: "confidence is not used to resolve conflicting judgements"
});

function assertSuccessfulExecution(execution, description) {
    if (execution?.transport?.success === true && execution?.response?.normalised?.outcome?.httpSuccess === true) return;
    const message = execution?.transport?.error ?? execution?.response?.normalised?.outcome?.error ?? `${description} did not complete successfully.`;
    throw new Error(message);
}

function timingMilliseconds(timing = {}) {
    if (Number.isFinite(timing.nanoseconds)) return Math.round(timing.nanoseconds / 1e6);
    if (Number.isFinite(timing.seconds)) return Math.round(timing.seconds * 1000);
    return null;
}

function getUsage(execution) {
    const normalised = execution?.response?.normalised ?? {};
    const performance = normalised.performance ?? {};
    const tokenUsage = performance.tokenUsage ?? {};
    const timing = performance.timing ?? {};
    const totalServerTiming = timing.totalServer ?? {};

    // Keep the provider's internal timing breakdown separate from the
    // client-side transport duration. Ollama exposes its timings in seconds
    // and nanoseconds under performance.timing.
    const loadMs = timingMilliseconds(timing.load);
    const promptEvalMs = timingMilliseconds(timing.promptEvaluation);
    const generationMs = timingMilliseconds(timing.generation);
    const providerDurationMs = Number.isFinite(performance.totalServerMs)
        ? Math.round(performance.totalServerMs)
        : Number.isFinite(performance.durationMs)
            ? Math.round(performance.durationMs)
            : timingMilliseconds(totalServerTiming);

    const transportDurationMs = Number.isFinite(execution?.transport?.durationSeconds)
        ? Math.round(execution.transport.durationSeconds * 1000)
        : null;

    const promptTokens = tokenUsage.promptTokens ?? tokenUsage.inputTokens ?? null;
    const outputTokens = tokenUsage.outputTokens ?? null;
    const durationSource = providerDurationMs !== null
        ? "provider_reported"
        : transportDurationMs !== null
            ? "client_transport"
            : null;
    const reportedGenerationSpeed = performance.derived?.generationTokensPerSecond;
    const generationTokensPerSecond = Number.isFinite(reportedGenerationSpeed)
        ? Math.round(reportedGenerationSpeed * 10) / 10
        : Number.isFinite(outputTokens) && Number.isFinite(generationMs) && generationMs > 0
            ? Math.round((outputTokens / (generationMs / 1000)) * 10) / 10
            : null;

    return {
        promptTokens,
        cachedInputTokens: tokenUsage.cachedInputTokens ?? null,
        outputTokens,
        totalTokens: Number.isFinite(promptTokens) && Number.isFinite(outputTokens)
            ? promptTokens + outputTokens
            : null,
        loadMs,
        promptEvalMs,
        generationMs,
        generationTokensPerSecond,
        finishReason: normalised.outcome?.finishReason ?? null,
        durationMs: providerDurationMs ?? transportDurationMs,
        providerDurationMs,
        transportDurationMs,
        durationSource
    };
}

function getUsageLogDetails(usage = {}) {
    return Object.fromEntries(Object.entries({
        promptTokens: usage.promptTokens,
        cachedInputTokens: usage.cachedInputTokens,
        outputTokens: usage.outputTokens,
        totalTokens: usage.totalTokens,
        loadMs: usage.loadMs,
        promptEvalMs: usage.promptEvalMs,
        generationMs: usage.generationMs,
        durationMs: usage.durationMs,
        providerDurationMs: usage.providerDurationMs,
        transportDurationMs: usage.transportDurationMs,
        generationTokensPerSecond: usage.generationTokensPerSecond,
        finishReason: usage.finishReason,
        durationSource: usage.durationSource
    }).filter(([, value]) => value !== null && value !== undefined));
}

function getPatternFields(snapshot) {
    let identity = {};
    try { identity = JSON.parse(snapshot.identityContentJson ?? "{}"); } catch { /* snapshot itself remains inspectable */ }
    return {
        patternId: snapshot.findingPatternSnapshotId,
        findingPatternSnapshotId: snapshot.findingPatternSnapshotId,
        findingPatternId: snapshot.findingPatternId,
        category: snapshot.category ?? identity.category ?? "other",
        targetAssetType: snapshot.targetAssetType ?? identity.targetAssetType ?? "unknown",
        disposition: snapshot.disposition ?? identity.disposition ?? "monitor",
        priority: snapshot.priority ?? identity.priority ?? "medium",
        title: snapshot.title ?? identity.recommendationTitle ?? identity.title ?? "Unlabelled finding pattern",
        description: identity.description ?? snapshot.title ?? "",
        recommendation: identity.recommendationText ?? "",
        occurrenceCount: snapshot.occurrenceCount ?? 0,
        executionCount: snapshot.executionCount ?? 0,
        averageConfidence: snapshot.averageConfidence ?? null,
        affectedPropertyPaths: identity.affectedPropertyPaths ?? [],
        relatedOutcomeIds: identity.relatedOutcomeIds ?? [],
        sourceFindingIds: [...(snapshot.sourceFindingIds ?? [])],
        sourceExecutionIds: [...(snapshot.sourceExecutionIds ?? [])]
    };
}

function buildFindingBatches({ snapshots, schema, executionRows, modelConfig }) {
    const patternRows = snapshots.map(getPatternFields);
    const batches = [];
    let current = [];
    const attemptBuild = (patterns, batchIndex, batchCount) => buildCandidateProposalRequest({
        schemaId: schema.schemaId,
        schemaName: schema.name,
        schemaVersion: schema.version,
        executionRows,
        patternCorpus: patterns,
        modelConfig,
        maxCharacters: FINDING_BATCH_MAX_CHARACTERS,
        batchIndex,
        batchCount
    });

    for (const pattern of patternRows) {
        const proposed = [...current, pattern];
        try {
            attemptBuild(proposed, batches.length, Math.max(1, batches.length + 1));
            current = proposed;
        }
        catch (error) {
            if (!/too large/i.test(error.message) || current.length === 0) throw error;
            batches.push(current);
            current = [pattern];
            attemptBuild(current, batches.length, batches.length + 1);
        }
    }
    if (current.length) batches.push(current);

    return batches.map((patterns, batchIndex) => ({
        batchIndex,
        batchCount: batches.length,
        patterns,
        request: attemptBuild(patterns, batchIndex, batches.length)
    }));
}

async function makeFindingBatchRecords({ analysisRunId, batchIndex, batchCount, patterns, request, modelConfigId, createdAt }) {
    const patternSnapshotIds = patterns.map(pattern => pattern.findingPatternSnapshotId).sort();
    const requestJson = canonicalJson({
        provider: request.provider,
        model: request.model,
        mode: request.mode,
        messages: request.messages,
        jsonSchema: request.jsonSchema,
        analysisMetadata: request.analysisMetadata,
        modelConfig: request.modelConfig
    });
    const contentHash = await sha256Hex(requestJson);
    const batchIdentity = `${analysisRunId}:${batchIndex}:${patternSnapshotIds.join("|")}`;
    const batchHash = await sha256Hex(batchIdentity);
    const findingBatchId = `finding_batch_${batchHash}`;

    // Snapshot identity is scoped to this run and batch because its provenance
    // edges point to this run's FindingPatternSnapshots. The content hash still
    // records whether the actual provider payload is byte-for-byte equivalent
    // across separate runs.
    const requestIdentityHash = await sha256Hex(canonicalJson({
        analysisRunId,
        findingBatchId,
        contentHash
    }));

    return {
        patternSnapshotIds,
        batch: {
            findingBatchId,
            batchKey: `finding-batch:${batchHash}`,
            analysisRunId,
            batchIndex,
            batchCount,
            status: "PENDING",
            patternCount: patterns.length,
            patternSnapshotIdsJson: JSON.stringify(patternSnapshotIds),
            createdAt
        },
        inputSnapshot: {
            findingBatchInputSnapshotId: `finding_batch_input_${requestIdentityHash}`,
            inputSnapshotKey: `finding-batch-input:${requestIdentityHash}`,
            contentHash,
            requestJson,
            modelConfigId,
            patternSnapshotIdsJson: JSON.stringify(patternSnapshotIds),
            capturedAt: createdAt
        },
        request: {
            findingBatchRequestId: `finding_batch_request_${requestIdentityHash}`,
            requestKey: `finding-batch-request:${requestIdentityHash}`,
            findingBatchId,
            analysisRunId,
            modelConfigId,
            provider: request.provider,
            modelTag: request.model,
            modelProfileId: request.modelConfig?.id ?? null,
            modelProfileVersion: request.modelConfig?.version ?? null,
            requestJson,
            contentHash,
            status: "PENDING",
            createdAt
        }
    };
}

function makePatternOutcome({ analysisRunId, snapshot, outcome, rationale, candidateIds = [], classificationRequest = null, classificationExecution = null, createdAt }) {
    return sha256Hex(`${analysisRunId}\n${snapshot.findingPatternSnapshotId}`).then(hash => ({
        patternOutcomeId: `pattern_outcome_${hash}`,
        outcomeKey: `pattern-outcome:${analysisRunId}:${snapshot.findingPatternSnapshotId}`,
        analysisRunId,
        findingPatternSnapshotId: snapshot.findingPatternSnapshotId,
        outcome,
        rationale,
        occurrenceCount: snapshot.occurrenceCount,
        executionCount: snapshot.executionCount,
        sourceFindingIdsJson: snapshot.sourceFindingIdsJson,
        sourceExecutionIdsJson: snapshot.sourceExecutionIdsJson,
        candidateIds: [...candidateIds].sort(),
        candidateIdsJson: JSON.stringify([...candidateIds].sort()),
        classificationRequestJson: classificationRequest ? canonicalJson({
            provider: classificationRequest.provider,
            model: classificationRequest.model,
            messages: classificationRequest.messages,
            jsonSchema: classificationRequest.jsonSchema,
            analysisMetadata: classificationRequest.analysisMetadata,
            modelConfig: classificationRequest.modelConfig
        }) : null,
        classificationResponseJson: classificationExecution ? JSON.stringify(classificationExecution.response?.normalised ?? {}) : null,
        classifiedAt: createdAt,
        createdAt
    }));
}

async function makePatternClassificationRequest({ analysisRunId, snapshot, modelConfigRecord, request, createdAt }) {
    const requestJson = canonicalJson({
        provider: request.provider,
        model: request.model,
        mode: request.mode,
        messages: request.messages,
        jsonSchema: request.jsonSchema,
        analysisMetadata: request.analysisMetadata,
        modelConfig: request.modelConfig
    });
    const contentHash = await sha256Hex(requestJson);
    const identity = {
        analysisRunId,
        findingPatternSnapshotId: snapshot.findingPatternSnapshotId,
        contentHash
    };
    const identityHash = await sha256Hex(canonicalJson(identity));
    return {
        patternClassificationRequestId: `pattern_classification_request_${identityHash}`,
        requestKey: `pattern-classification-request:${identityHash}`,
        ...identity,
        modelConfigId: modelConfigRecord.configId,
        provider: request.provider,
        modelTag: request.model,
        modelProfileId: request.modelConfig?.id ?? null,
        modelProfileVersion: Number.isSafeInteger(request.modelConfig?.version) ? request.modelConfig.version : null,
        requestJson,
        contentHash,
        status: "PENDING",
        createdAt
    };
}

function parseEvidenceArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== "string" || !value.trim()) return [];
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}

function candidateEvidence(candidate, patternSnapshotById, interventionsByCandidate, sourceFindingsById,
    associationByCandidateAndSnapshot, assessmentBySnapshot) {
    const sourcePatterns = (candidate.sourcePatternSnapshotIds ?? []).map(snapshotId => {
        const snapshot = patternSnapshotById.get(snapshotId);
        if (!snapshot) return { sourceEvidenceUnavailable: true };
        const association = associationByCandidateAndSnapshot.get(`${candidate.candidateId}|${snapshotId}`);
        const assessment = assessmentBySnapshot.get(snapshotId);
        if (!association || !assessment) {
            throw new Error(`Candidate ${candidate.candidateId} is missing its typed association or pattern assessment for snapshot ${snapshotId}.`);
        }

        let identity = {};
        try { identity = JSON.parse(snapshot.identityContentJson ?? "{}"); }
        catch { /* The original Finding records below remain available. */ }

        const sourceFindings = (snapshot.sourceFindingIds ?? []).map(findingId => {
            const finding = sourceFindingsById.get(findingId);
            if (!finding) return { sourceEvidenceUnavailable: true };
            return {
                category: finding.category ?? null,
                subcategory: finding.subcategory ?? null,
                targetAssetType: finding.targetAssetType ?? null,
                disposition: finding.disposition ?? null,
                priority: finding.priority ?? null,
                title: finding.title ?? "",
                description: finding.description ?? "",
                evidence: finding.evidenceText ?? finding.evidence ?? "",
                recommendationTitle: finding.recommendationTitle ?? "",
                recommendation: finding.recommendationText ?? finding.recommendation ?? "",
                affectedPropertyPaths: parseEvidenceArray(finding.affectedPropertyPathsJson ?? finding.affectedPropertyPaths),
                relatedOutcomeIds: parseEvidenceArray(finding.relatedOutcomeIdsJson ?? finding.relatedOutcomeIds),
                confidence: Number.isFinite(finding.confidence) ? finding.confidence : null
            };
        });

        return {
            category: snapshot.category ?? identity.category ?? "other",
            targetAssetType: snapshot.targetAssetType ?? identity.targetAssetType ?? "unknown",
            disposition: snapshot.disposition ?? identity.disposition ?? "monitor",
            priority: snapshot.priority ?? identity.priority ?? "medium",
            title: snapshot.title ?? identity.recommendationTitle ?? identity.title ?? "Unlabelled finding pattern",
            description: identity.description ?? "",
            recommendationTitle: identity.recommendationTitle ?? "",
            recommendation: identity.recommendationText ?? "",
            affectedPropertyPaths: identity.affectedPropertyPaths ?? [],
            relatedOutcomeIds: identity.relatedOutcomeIds ?? [],
            occurrenceCount: snapshot.occurrenceCount ?? 0,
            executionCount: snapshot.executionCount ?? 0,
            averageConfidence: snapshot.averageConfidence ?? null,
            candidateAssociation: {
                role: association.associationRole,
                rationale: association.rationale,
                evidenceField: association.evidenceField,
                evidenceExcerpt: association.evidenceExcerpt
            },
            patternAssessmentRationale: assessment.assessmentRationale,
            sourceFindings
        };
    });

    // Candidate and pattern identifiers remain on the application-owned graph
    // records. The LLM receives only the evidence needed for semantic judgement.
    return {
        title: candidate.title,
        description: candidate.description,
        categories: candidate.categories ?? [],
        sourcePatterns,
        interventionProposals: interventionsByCandidate.get(candidate.candidateId) ?? []
    };
}

function buildComparisonRequest({ modelConfig, evidencePayload, requestId }) {
    const modelConfigForAnalysis = {
        ...modelConfig,
        providerRequest: { ...(modelConfig.providerRequest ?? {}), think: false },
        parameters: { ...(modelConfig.parameters ?? {}) }
    };
    return {
        provider: modelConfig.model.provider,
        model: modelConfig.model.tag,
        mode: "analysis",
        modelConfig: modelConfigForAnalysis,
        messages: [
            { role: "system", content: COMPARISON_SYSTEM_PROMPT },
            { role: "user", content: JSON.stringify(evidencePayload) }
        ],
        jsonSchema: CANDIDATE_COMPARISON_JSON_SCHEMA,
        analysisMetadata: {
            analysisType: "candidate_comparison",
            judgementLogicVersion: COMPARISON_LOGIC_VERSION,
            stage: "candidate_comparison",
            assessmentRequestId: requestId,
            inputCharacters: JSON.stringify(evidencePayload).length,
            inputCandidateCount: 2
        }
    };
}

function parseComparisonExecution(execution) {
    const responseText = extractFinalResponseText(execution);
    if (!responseText.trim()) throw new Error("Candidate comparison returned no final response content.");
    let payload;
    try { payload = JSON.parse(responseText); }
    catch (error) { throw new Error(`Candidate comparison returned invalid JSON: ${error.message}`); }
    return validateCandidateComparisonJudgement(payload);
}

function isStopError(error) {
    return error?.code === "PERSISTENCE_FIRST_STOPPED";
}

export async function runPersistenceFirstAnalysis({
    executeReadQuery,
    executeQuery,
    executionRows,
    experiment,
    schema,
    scopeCriteria = null,
    modelConfig,
    executeLLMRequest,
    waitForBoundary = async () => true,
    onEvent = () => {},
    onProgress = () => {},
    now = () => new Date().toISOString(),
    applicationVersion = "persistence-first-1.2.0"
}) {
    if (typeof executeReadQuery !== "function" || typeof executeQuery !== "function") throw new TypeError("Neo4j read and write query functions are required.");
    if (!Array.isArray(executionRows) || executionRows.length === 0) throw new TypeError("At least one source execution is required.");
    if (!experiment?.id || !Number.isSafeInteger(Number(experiment.version)) || Number(experiment.version) < 1) {
        throw new TypeError("A valid Current Experiment identity is required for Intervention Analysis.");
    }
    if (!schema?.schemaId) throw new TypeError("A schema descriptor is required for Intervention Analysis.");
    const expectedAssetReferencesJson = canonicalJson(experiment.references ?? {});
    for (const row of executionRows) {
        if (row.experimentId !== experiment.id || Number(row.experimentVersion) !== Number(experiment.version)) {
            throw new Error(`Execution ${row.executionId} is outside the selected Experiment ${experiment.id} v${experiment.version}.`);
        }
        let actualReferences;
        try { actualReferences = JSON.parse(row.assetReferencesJson ?? "null"); }
        catch { actualReferences = null; }
        if (canonicalJson(actualReferences) !== expectedAssetReferencesJson) {
            throw new Error(`Execution ${row.executionId} does not carry the exact frozen asset references for Experiment ${experiment.id} v${experiment.version}.`);
        }
    }
    const unassessedExecutionIds = executionRows
        .filter(row => !(row.analysisRecords ?? []).some(record =>
            typeof record?.assessment?.assessmentId === "string" && record.assessment.assessmentId.trim().length > 0
        ))
        .map(row => row.executionId);
    if (unassessedExecutionIds.length) {
        throw new Error(`Every execution in the frozen analysis scope must have a completed FindingAnalysisAssessment. ${unassessedExecutionIds.length} execution(s) are not assessed: ${unassessedExecutionIds.join(", ")}. A completed assessment with zero findings is valid.`);
    }
    const executionsWithoutFindingsRunProvenance = executionRows.filter(row =>
        !(row.analysisRecords ?? []).some(record =>
            typeof record?.assessment?.findingsAnalysisRunId === "string" && record.assessment.findingsAnalysisRunId.trim()
        )
    ).map(row => row.executionId);
    if (executionsWithoutFindingsRunProvenance.length) {
        throw new Error(
            `Every execution in Intervention Analysis must reference its frozen Findings Analysis run. ` +
            `${executionsWithoutFindingsRunProvenance.length} execution(s) are missing findingsAnalysisRunId: ${executionsWithoutFindingsRunProvenance.join(", ")}.`
        );
    }
    if (typeof executeLLMRequest !== "function") throw new TypeError("An LLM execution function is required.");
    if (!modelConfig?.model?.provider || !modelConfig?.model?.tag || !modelConfig?.id) {
        throw new Error("The analysis model configuration must include provider, model tag and a persisted config ID.");
    }

    const repository = createAnalysisGraphRepository({ executeReadQuery, executeQuery });
    const persistedModelConfigs = new Map();
    const ensureModelConfigPersisted = async effectiveModelConfig => {
        const record = await createAnalysisModelConfigRecord({ modelConfig: effectiveModelConfig, createdAt: now() });
        if (!persistedModelConfigs.has(record.configId)) {
            await repository.persistModelConfig({ modelConfig: record });
            persistedModelConfigs.set(record.configId, record);
            emit("INFO", "Effective ModelConfig committed", {
                configId: record.configId,
                profileId: effectiveModelConfig.id ?? null,
                profileVersion: effectiveModelConfig.version ?? null,
                provider: effectiveModelConfig.model?.provider ?? null,
                modelTag: effectiveModelConfig.model?.tag ?? null,
                contextSize: record.contextSize
            });
        }
        return persistedModelConfigs.get(record.configId);
    };
    let runContext = null;
    let comparisonScopeId = null;
    let analysisRunId = null;
    const outcomes = [];
    const completedAssessments = [];
    const runState = {
        candidateIds: [],
        pairSelections: [],
        pairErrors: [],
        groupingRunId: null
    };

    const emit = (level, event, details = {}) => onEvent({ level, event, details, at: now() });
    const progress = (phase, completed, total, detail) => onProgress({ phase, completed, total: Math.max(total, 1), detail });
    const checkBoundary = async label => {
        const mayContinue = await waitForBoundary(label);
        if (!mayContinue) {
            const error = new Error(`Analysis stopped at a safe checkpoint before ${label}.`);
            error.code = "PERSISTENCE_FIRST_STOPPED";
            throw error;
        }
    };

    // Each logical finding batch now has two separately validated LLM stages.
    // Both stages and any recovery attempts are recorded as physical attempts
    // beneath the parent FindingBatchRequest.
    const runFindingBatchStage = async ({
        requestId,
        batchPlan,
        stageRequest,
        stageName,
        responseParser,
        recoveryBuilder,
        attemptSequence,
        validationContext = null
    }) => {
        let attemptRequest = stageRequest;
        const maximumAttempts = 2;
        let parsed = null;
        let execution = null;
        let responseText = null;
        let usage = null;

        for (let stageAttempt = 1; stageAttempt <= maximumAttempts; stageAttempt++) {
            const attemptNumber = ++attemptSequence.value;
            const attemptId = `llm_attempt_${await sha256Hex(`${requestId}\n${stageName}\n${stageAttempt}`)}`;
            const attemptRequestJson = canonicalJson({
                provider: attemptRequest.provider,
                model: attemptRequest.model,
                mode: attemptRequest.mode,
                messages: attemptRequest.messages,
                jsonSchema: attemptRequest.jsonSchema,
                analysisMetadata: attemptRequest.analysisMetadata,
                modelConfig: attemptRequest.modelConfig
            });
            await repository.persistFindingBatchLLMExecutionAttempt({
                findingBatchRequestId: requestId,
                attempt: {
                    llmExecutionAttemptId: attemptId,
                    findingBatchRequestId: requestId,
                    attemptNumber,
                    stage: stageName,
                    stageAttemptNumber: stageAttempt,
                    recoveryAttempt: stageAttempt > 1,
                    provider: attemptRequest.provider,
                    modelTag: attemptRequest.model,
                    requestJson: attemptRequestJson,
                    status: "RUNNING",
                    startedAt: now()
                }
            });

            execution = null;
            try {
                emit("INFO", "LLM request started", {
                    progress: `${batchPlan.batchIndex + 1}/${batchPlan.batchCount}`,
                    stage: stageName,
                    batch: `${batchPlan.batchIndex + 1}/${batchPlan.batchCount}`,
                    requestId,
                    attempt: `${stageAttempt}/${maximumAttempts}`,
                    attemptNumber,
                    recovery: stageAttempt > 1
                });
                execution = await executeLLMRequest(attemptRequest);
                assertSuccessfulExecution(execution, `${stageName} batch ${batchPlan.batchIndex + 1}`);
                parsed = responseParser(execution);
                responseText = extractFinalResponseText(execution);
                usage = getUsage(execution);
                await repository.updateFindingBatchLLMExecutionAttempt({
                    llmExecutionAttemptId: attemptId,
                    status: "SUCCEEDED",
                    requestStatus: "RESPONSE_RECEIVED",
                    completedAt: now(),
                    finishReason: usage.finishReason,
                    promptTokens: usage.promptTokens,
                    outputTokens: usage.outputTokens,
                    durationMs: usage.durationMs,
                    providerDurationMs: usage.providerDurationMs,
                    transportDurationMs: usage.transportDurationMs,
                    durationSource: usage.durationSource,
                    responseJson: JSON.stringify(execution.response?.normalised ?? {}),
                    responseText
                });
                emit("INFO", "LLM request attempt completed", {
                    stage: stageName,
                    batch: `${batchPlan.batchIndex + 1}/${batchPlan.batchCount}`,
                    requestId,
                    attempt: stageAttempt,
                    attemptNumber,
                    recovery: stageAttempt > 1,
                    status: "SUCCEEDED",
                    ...getUsageLogDetails(usage)
                });
                if (stageAttempt > 1) {
                    emit("INFO", "Finding-batch stage recovery response validated", {
                        stage: stageName,
                        requestId,
                        attempt: stageAttempt,
                        attemptNumber,
                        recoveredFrom: "validation_error"
                    });
                }
                return { parsed, execution, responseText, usage, request: attemptRequest };
            }
            catch (error) {
                const failedUsage = getUsage(execution);
                const completedAt = now();
                const isValidationFailure = error instanceof IssueInterventionParseError;
                const validationFailureMetadata = isValidationFailure
                    ? buildValidationFailureEventMetadata({
                        attemptId,
                        error,
                        stage: stageName,
                        stageAttemptNumber: stageAttempt,
                        recoveryAttempt: stageAttempt > 1,
                        completedAt,
                        analysisRunId,
                        findingBatchRequestId: requestId,
                        patterns: validationContext?.patterns ?? [],
                        candidateIssues: validationContext?.candidateIssues ?? []
                    })
                    : null;
                try {
                    await repository.updateFindingBatchLLMExecutionAttempt({
                        llmExecutionAttemptId: attemptId,
                        status: "FAILED",
                        requestStatus: "FAILED",
                        completedAt,
                        errorCategory: error.code ?? `${stageName.toUpperCase()}_FAILED`,
                        errorMessage: error.message,
                        finishReason: failedUsage.finishReason,
                        promptTokens: failedUsage.promptTokens,
                        outputTokens: failedUsage.outputTokens,
                        durationMs: failedUsage.durationMs,
                        providerDurationMs: failedUsage.providerDurationMs,
                        transportDurationMs: failedUsage.transportDurationMs,
                        durationSource: failedUsage.durationSource,
                        responseJson: execution?.response?.normalised ? JSON.stringify(execution.response.normalised) : null,
                        responseText: execution ? extractFinalResponseText(execution) : null,
                        ...(validationFailureMetadata ?? {})
                    });
                    if (validationFailureMetadata) {
                        const eventDetails = JSON.parse(validationFailureMetadata.validationFailureDetailsJson);
                        emit("WARN", "Validation failure event recorded", {
                            validationFailureEventId: validationFailureMetadata.validationFailureEventId,
                            validationCode: validationFailureMetadata.validationFailureCode,
                            stage: stageName,
                            candidateRefs: eventDetails.candidateRefs,
                            patternRefs: eventDetails.patternRefs,
                            evidenceRefs: eventDetails.evidenceRefs,
                            attempt: `${stageAttempt}/${maximumAttempts}`,
                            recovery: stageAttempt > 1,
                            requestId,
                            analysisRunId,
                            description: error.message
                        });
                    }
                }
                catch (updateError) {
                    emit("ERROR", "Finding-batch attempt status could not be updated", { attemptId, message: updateError.message });
                    if (isValidationFailure) {
                        const persistenceError = new Error(`Validation failure event ${attemptId} could not be persisted: ${updateError.message}`);
                        persistenceError.code = "VALIDATION_FAILURE_EVENT_PERSISTENCE_FAILED";
                        persistenceError.cause = updateError;
                        throw persistenceError;
                    }
                }
                emit(stageAttempt === 1 && error instanceof IssueInterventionParseError ? "WARN" : "ERROR",
                    "LLM request attempt completed", {
                        stage: stageName,
                        batch: `${batchPlan.batchIndex + 1}/${batchPlan.batchCount}`,
                        requestId,
                        attempt: stageAttempt,
                        attemptNumber,
                        recovery: stageAttempt > 1,
                        status: "FAILED",
                        ...getUsageLogDetails(failedUsage),
                        errorCode: error.code ?? `${stageName.toUpperCase()}_FAILED`,
                        error: error.message
                    });

                if (stageAttempt === 1 && error instanceof IssueInterventionParseError) {
                    attemptRequest = recoveryBuilder(stageRequest, error);
                    await ensureModelConfigPersisted(attemptRequest.modelConfig ?? stageRequest.modelConfig);
                    emit("WARN", "Finding-batch stage validation failed; recovery attempt prepared", {
                        stage: stageName,
                        requestId,
                        failedAttempt: stageAttempt,
                        recoveryAttempt: stageAttempt + 1,
                        errorCode: error.code,
                        message: error.message
                    });
                    continue;
                }
                throw error;
            }
        }
        throw new Error(`${stageName} batch ${batchPlan.batchIndex + 1} did not produce a validated response after ${maximumAttempts} attempt(s).`);
    };

    try {
        emit("INFO", "Verifying Neo4j analysis graph schema", { requiredSchemaVersion: GRAPH_SCHEMA.schemaVersion, database: GRAPH_SCHEMA.databaseName });
        const schemaVersion = await repository.verifyGraphSchema(GRAPH_SCHEMA);
        emit("INFO", "Graph schema verified", { schemaName: schemaVersion.schemaName, schemaVersion: schemaVersion.schemaVersion, database: schemaVersion.targetDatabase });

        const createdAt = now();
        const sourceFindingsAnalysisRunIds = [...new Set(executionRows.flatMap(row =>
            (row.analysisRecords ?? [])
                .map(record => record?.assessment?.findingsAnalysisRunId)
                .filter(value => typeof value === "string" && value.trim())
        ))].sort();
        runContext = await createAnalysisRunContext({
            experiment,
            schema: { schemaId: schema.schemaId, name: schema.name, version: String(schema.version), definitionJson: schema.definitionJson },
            executionRows,
            scopeCriteria: {
                ...(scopeCriteria ?? { type: "ALL_SAVED_EXECUTIONS_FOR_EXPERIMENT", experimentId: experiment.id, experimentVersion: experiment.version }),
                sourceFindingsAnalysisRunIds
            },
            createdAt,
            applicationVersion
        });
        runContext.analysisRun.analysisType = "INTERVENTION_ANALYSIS";
        runContext.analysisRun.analysisPurpose = scopeCriteria?.analysisPurpose ?? null;
        runContext.analysisRun.corpusSelectionJson = runContext.analysisScope.criteriaJson;
        analysisRunId = runContext.analysisRun.analysisRunId;
        await repository.createAnalysisRun({
            experimentId: experiment.id,
            experimentVersion: Number(experiment.version),
            schemaId: schema.schemaId,
            executionIds: runContext.executionIds,
            analysisRun: runContext.analysisRun,
            analysisScope: runContext.analysisScope,
            inputSnapshot: runContext.inputSnapshot
        });
        await repository.updateAnalysisRunStatus({ analysisRunId, status: "RUNNING", statusDetail: "Frozen source population persisted" });
        emit("INFO", "Analysis run and frozen input committed", {
            analysisRunId,
            executions: runContext.executionIds.length,
            experimentId: experiment.id,
            experimentVersion: experiment.version,
            experimentHash: runContext.totals.experimentHash,
            schemaId: schema.schemaId
        });

        emit("INFO", "Building logical finding patterns and immutable run snapshots", {
            sourceExecutions: runContext.executionIds.length,
            sourceFindingCount: executionRows.reduce((sum, row) => sum + (row.analysisRecords ?? []).filter(record => record?.finding?.findingId).length, 0)
        });
        progress("Pattern snapshots", 0, 1, "Building persistent logical pattern identities and run snapshots");
        const patternSet = await buildFindingPatternSet({
            analysisRunId,
            schemaId: schema.schemaId,
            executionRows,
            createdAt: now()
        });
        await repository.persistFindingPatternSet({
            analysisRunId,
            patternSet: patternSet.patternSet,
            matchingRule: patternSet.matchingRule,
            patterns: patternSet.patterns,
            snapshots: patternSet.snapshots
        });
        emit("INFO", "FindingPatternSet committed", {
            findingPatternSetId: patternSet.patternSet.findingPatternSetId,
            logicalPatterns: patternSet.totals.patternCount,
            findingOccurrences: patternSet.totals.findingOccurrenceCount
        });
        progress("Pattern snapshots", 1, 1, `${patternSet.totals.patternCount} immutable pattern snapshot(s) persisted`);

        const patternSnapshots = patternSet.snapshots;
        if (patternSnapshots.length === 0) {
            await repository.updateAnalysisRunStatus({ analysisRunId, status: "COMPLETED", statusDetail: "No persisted findings were present in the frozen execution population" });
            emit("INFO", "Analysis completed with an empty pattern set", { executionCount: executionRows.length });
            return { status: "COMPLETED", analysisRunId, totals: { executions: executionRows.length, patterns: 0, candidates: 0, comparisons: 0, groups: 0 } };
        }

        // Candidate proposals are generated only from the exact persisted snapshots.
        progress("Finding batches", 0, patternSnapshots.length, "Partitioning snapshots into bounded LLM requests");
        const batches = buildFindingBatches({ snapshots: patternSnapshots, schema, executionRows, modelConfig });
        emit("INFO", "Finding-batch plan created", {
            batchCount: batches.length,
            patternCount: patternSnapshots.length,
            maxInputCharacters: FINDING_BATCH_MAX_CHARACTERS,
            executionCount: executionRows.length
        });

        const allCandidates = [];
        const allInterventionProposals = [];
        const allPatternAssociations = [];
        const allPatternAssessmentRows = [];
        let processedSnapshots = 0;
        for (const batchPlan of batches) {
            await checkBoundary(`finding batch ${batchPlan.batchIndex + 1}`);
            const batchCreatedAt = now();
            const findingBatchModelConfig = await ensureModelConfigPersisted(batchPlan.request.modelConfig);
            const records = await makeFindingBatchRecords({
                analysisRunId,
                batchIndex: batchPlan.batchIndex,
                batchCount: batchPlan.batchCount,
                patterns: batchPlan.patterns,
                request: batchPlan.request,
                modelConfigId: findingBatchModelConfig.configId,
                createdAt: batchCreatedAt
            });
            await repository.persistFindingBatchRequest({
                analysisRunId,
                patternSnapshotIds: records.patternSnapshotIds,
                batch: records.batch,
                inputSnapshot: records.inputSnapshot,
                request: records.request
            });
            emit("INFO", "FindingBatchRequest committed before execution", {
                findingBatchId: records.batch.findingBatchId,
                findingBatchRequestId: records.request.findingBatchRequestId,
                batch: `${batchPlan.batchIndex + 1}/${batchPlan.batchCount}`,
                snapshots: records.patternSnapshotIds.length
            });

            let parsed = null;
            let execution = null;
            let responseText = null;
            let usage = null;
            let findingBatchResult = null;
            const attemptSequence = { value: 0 };

            // Stage 1: the LLM proposes candidate content only. It returns no
            // pattern associations and no application identifiers.
            const candidateProposalStage = await runFindingBatchStage({
                requestId: records.request.findingBatchRequestId,
                batchPlan,
                stageRequest: batchPlan.request,
                stageName: "candidate_proposal",
                responseParser: parseCandidateProposalResponse,
                recoveryBuilder: buildCandidateProposalRecoveryRequest,
                attemptSequence,
                validationContext: { patterns: batchPlan.patterns }
            });

            // The application assigns both a durable candidateId and a short,
            // request-scoped reference before the model is asked to associate
            // any pattern with any candidate.
            const candidateIssues = await Promise.all(candidateProposalStage.parsed.issues.map(async (proposal, index) => {
                const proposalOrdinal = index + 1;
                const candidateHash = await sha256Hex(`${records.request.findingBatchRequestId}\n${proposalOrdinal}`);
                return {
                    ...proposal,
                    candidateRef: buildCandidateReference(proposalOrdinal),
                    candidateId: `candidate_${candidateHash}`
                };
            }));
            emit("INFO", "Candidate proposals validated and application identities assigned", {
                findingBatchRequestId: records.request.findingBatchRequestId,
                candidateCount: candidateIssues.length,
                candidateRefs: candidateIssues.map(item => item.candidateRef)
            });

            let patternAssessments = [];
            let associationStage = null;
            if (candidateIssues.length > 0) {
                // Stage 2: candidate identity is now fixed by the application.
                // The LLM can only select references and explain relationships.
                const associationRequest = buildPatternAssociationRequest({
                    schemaId: schema.schemaId,
                    schemaName: schema.name,
                    schemaVersion: schema.version,
                    patternCorpus: batchPlan.patterns,
                    candidateIssues,
                    modelConfig: candidateProposalStage.request.modelConfig,
                    batchIndex: batchPlan.batchIndex,
                    batchCount: batchPlan.batchCount
                });
                await ensureModelConfigPersisted(associationRequest.modelConfig);
                associationStage = await runFindingBatchStage({
                    requestId: records.request.findingBatchRequestId,
                    batchPlan,
                    stageRequest: associationRequest,
                    stageName: "pattern_association",
                    responseParser: response => parsePatternAssociationResponse(response, batchPlan.patterns, candidateIssues),
                    recoveryBuilder: buildPatternAssociationRecoveryRequest,
                    attemptSequence,
                    validationContext: {
                        candidateIssues,
                        patterns: batchPlan.patterns
                    }
                });
                patternAssessments = associationStage.parsed.patternAssessments;
                emit("INFO", "Pattern associations validated against application candidate identities", {
                    findingBatchRequestId: records.request.findingBatchRequestId,
                    patternAssessments: patternAssessments.length,
                    patternAssociations: patternAssessments.reduce((sum, item) => sum + item.associations.length, 0),
                    candidateCount: candidateIssues.length
                });
            }
            else {
                // With no candidates there is nothing to associate. The separate
                // one-pattern classifier will account for each snapshot later.
                patternAssessments = batchPlan.patterns.map((pattern, index) => ({
                    patternId: pattern.patternId,
                    patternRef: `PAT${String(index + 1).padStart(3, "0")}`,
                    patternNumber: index + 1,
                    assessmentRationale: "No candidate issues were proposed. This pattern remains unassigned for separate outcome classification.",
                    associations: []
                }));
                emit("INFO", "Pattern association stage skipped because no candidates were proposed", {
                    findingBatchRequestId: records.request.findingBatchRequestId,
                    patternAssessments: patternAssessments.length
                });
            }

            parsed = {
                summary: candidateProposalStage.parsed.summary,
                issues: candidateIssues,
                patternAssessments
            };
            execution = associationStage?.execution ?? candidateProposalStage.execution;
            responseText = associationStage?.responseText ?? candidateProposalStage.responseText;
            usage = associationStage?.usage ?? candidateProposalStage.usage;

            const resultHash = await sha256Hex(canonicalJson({ requestId: records.request.findingBatchRequestId, responseText }));
            findingBatchResult = {
                findingBatchResultId: `finding_batch_result_${resultHash}`,
                findingBatchRequestId: records.request.findingBatchRequestId,
                analysisRunId,
                contentHash: resultHash,
                status: "VALIDATED",
                summary: parsed.summary,
                issueCount: parsed.issues.length,
                payloadJson: canonicalJson(parsed),
                responseText,
                responseJson: JSON.stringify(execution.response?.normalised ?? {}),
                performanceJson: JSON.stringify(execution.response?.normalised?.performance ?? {}),
                finishReason: execution.response?.normalised?.outcome?.finishReason ?? null,
                validatedAt: now(),
                createdAt: now()
            };
            try {
                await repository.persistFindingBatchResult({
                    analysisRunId,
                    findingBatchId: records.batch.findingBatchId,
                    findingBatchRequestId: records.request.findingBatchRequestId,
                    findingBatchResult
                });
            }
            catch (error) {
                try {
                    await repository.updateFindingBatchRequestStatus({
                        findingBatchRequestId: records.request.findingBatchRequestId,
                        status: "RESULT_PERSISTENCE_PENDING",
                        updatedAt: now(),
                        errorMessage: error.message
                    });
                }
                catch (statusError) {
                    emit("ERROR", "FindingBatchRequest persistence status could not be updated", {
                        findingBatchRequestId: records.request.findingBatchRequestId,
                        message: statusError.message
                    });
                }
                throw error;
            }
            emit("INFO", "Validated FindingBatchResult committed", {
                findingBatchResultId: findingBatchResult.findingBatchResultId,
                issueProposals: parsed.issues.length
            });

            // Candidate construction and persistence are downstream of the
            // completed LLM attempt. A failure here must not relabel that call FAILED.
            const created = await createCandidatesFromFindingBatchResult({
                analysisRunId,
                findingBatchResultId: findingBatchResult.findingBatchResultId,
                proposals: parsed.issues,
                patternAssessments: parsed.patternAssessments,
                patternSnapshots,
                createdAt: now()
            });
            await repository.persistCandidates({
                findingBatchResultId: findingBatchResult.findingBatchResultId,
                ...created
            });
            allCandidates.push(...created.candidates);
            allInterventionProposals.push(...created.interventionProposals);
            allPatternAssociations.push(...created.patternAssociations);
            allPatternAssessmentRows.push(...created.patternAssessmentRows);
            processedSnapshots += batchPlan.patterns.length;
            emit("INFO", "Pattern assessments and candidate provenance committed", {
                findingBatchResultId: findingBatchResult.findingBatchResultId,
                patternAssessments: created.patternAssessmentRows.length,
                proposals: created.candidates.length,
                patternAssociations: created.patternAssociations.length,
                interventionProposals: created.interventionProposals.length
            });
            progress("Finding batches", processedSnapshots, patternSnapshots.length, `${created.candidates.length} candidate(s) from batch ${batchPlan.batchIndex + 1}/${batchPlan.batchCount}`);
        }

        // Assign each snapshot to zero or more candidates. Unassigned snapshots
        // are individually classified; no bulk/global reconciliation call exists.
        const candidateIdsBySnapshot = new Map(patternSnapshots.map(snapshot => [snapshot.findingPatternSnapshotId, []]));
        for (const candidate of allCandidates) {
            // Only DIRECT_SUPPORT establishes that a candidate is supported by
            // this pattern. Contextual and counter-evidence links remain visible
            // in the graph but must not be promoted to assigned issue outcomes.
            for (const snapshotId of candidate.directSupportPatternSnapshotIds) {
                const owners = candidateIdsBySnapshot.get(snapshotId);
                if (!owners) throw new Error(`Candidate ${candidate.candidateId} references an unknown FindingPatternSnapshot ${snapshotId}.`);
                owners.push(candidate.candidateId);
            }
        }

        const snapshotById = new Map(patternSnapshots.map(item => [item.findingPatternSnapshotId, item]));
        const associationByCandidateAndSnapshot = new Map(allPatternAssociations.map(item => [
            `${item.candidateId}|${item.findingPatternSnapshotId}`,
            item
        ]));
        const assessmentBySnapshot = new Map(allPatternAssessmentRows.map(item => [item.findingPatternSnapshotId, item]));
        const sourceFindingsById = new Map();
        for (const executionRow of executionRows) {
            for (const record of executionRow.analysisRecords ?? []) {
                const finding = record?.finding;
                if (typeof finding?.findingId === "string" && finding.findingId.trim()) {
                    sourceFindingsById.set(finding.findingId, finding);
                }
            }
        }
        const assignedSnapshots = patternSnapshots.filter(item => candidateIdsBySnapshot.get(item.findingPatternSnapshotId).length > 0);
        const assignedOutcomes = await Promise.all(assignedSnapshots.map(snapshot => makePatternOutcome({
            analysisRunId,
            snapshot,
            outcome: "assigned_to_issue",
            rationale: `Supports candidate(s): ${candidateIdsBySnapshot.get(snapshot.findingPatternSnapshotId).join(", ")}.`,
            candidateIds: candidateIdsBySnapshot.get(snapshot.findingPatternSnapshotId),
            createdAt: now()
        })));
        if (assignedOutcomes.length) {
            await repository.persistPatternOutcomes({ analysisRunId, outcomes: assignedOutcomes });
            outcomes.push(...assignedOutcomes);
        }
        emit("INFO", "Assigned pattern outcomes committed", { patternCount: assignedOutcomes.length, associatedCandidateCount: allCandidates.length });

        const unassignedSnapshots = patternSnapshots.filter(item => candidateIdsBySnapshot.get(item.findingPatternSnapshotId).length === 0);
        emit("INFO", "Unassigned-pattern classification phase", {
            assignedPatterns: assignedSnapshots.length,
            unassignedPatterns: unassignedSnapshots.length,
            classificationRequests: unassignedSnapshots.length
        });
        for (let index = 0; index < unassignedSnapshots.length; index++) {
            await checkBoundary(`unassigned pattern classification ${index + 1}`);
            const snapshot = unassignedSnapshots[index];
            const pattern = getPatternFields(snapshot);
            const request = buildUnassignedPatternClassificationRequest({
                schemaId: schema.schemaId,
                schemaName: schema.name,
                schemaVersion: schema.version,
                pattern,
                modelConfig,
                patternIndex: index,
                patternCount: unassignedSnapshots.length
            });
            const classificationModelConfig = await ensureModelConfigPersisted(request.modelConfig);
            const classificationRequest = await makePatternClassificationRequest({
                analysisRunId,
                snapshot,
                modelConfigRecord: classificationModelConfig,
                request,
                createdAt: now()
            });
            await repository.persistPatternClassificationRequest({ analysisRunId, request: classificationRequest });
            const attemptId = `llm_attempt_${await sha256Hex(`${classificationRequest.patternClassificationRequestId}\n1`)}`;
            await repository.persistPatternClassificationAttempt({
                patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
                attempt: {
                    llmExecutionAttemptId: attemptId,
                    patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
                    attemptNumber: 1,
                    provider: request.provider,
                    modelTag: request.model,
                    requestJson: classificationRequest.requestJson,
                    status: "RUNNING",
                    startedAt: now()
                }
            });
            let execution = null;
            let judgement = null;
            let usage = null;
            try {
                emit("INFO", "LLM request started", {
                    stage: "unassigned_pattern_classification",
                    pattern: snapshot.findingPatternSnapshotId,
                    requestId: classificationRequest.patternClassificationRequestId,
                    progress: `${index + 1}/${unassignedSnapshots.length}`
                });
                execution = await executeLLMRequest(request);
                assertSuccessfulExecution(execution, `Unassigned pattern classification ${index + 1}`);
                judgement = parseUnassignedPatternClassificationResponse(execution);
                usage = getUsage(execution);
                await repository.updatePatternClassificationAttempt({
                    llmExecutionAttemptId: attemptId,
                    status: "SUCCEEDED",
                    requestStatus: "RESPONSE_RECEIVED",
                    completedAt: now(),
                    finishReason: usage.finishReason,
                    promptTokens: usage.promptTokens,
                    outputTokens: usage.outputTokens,
                    durationMs: usage.durationMs,
                    providerDurationMs: usage.providerDurationMs,
                    transportDurationMs: usage.transportDurationMs,
                    durationSource: usage.durationSource,
                    responseJson: JSON.stringify(execution.response?.normalised ?? {}),
                    responseText: extractFinalResponseText(execution)
                });
                emit("INFO", "LLM request attempt completed", {
                    stage: "unassigned_pattern_classification",
                    pattern: snapshot.findingPatternSnapshotId,
                    requestId: classificationRequest.patternClassificationRequestId,
                    attempt: 1,
                    recovery: false,
                    status: "SUCCEEDED",
                    ...getUsageLogDetails(usage)
                });
            }
            catch (error) {
                try {
                    const failedUsage = getUsage(execution);
                    await repository.updatePatternClassificationAttempt({
                        llmExecutionAttemptId: attemptId,
                        status: "FAILED",
                        requestStatus: "FAILED",
                        completedAt: now(),
                        errorCategory: error.code ?? "PATTERN_CLASSIFICATION_FAILED",
                        errorMessage: error.message,
                        finishReason: failedUsage.finishReason,
                        promptTokens: failedUsage.promptTokens,
                        outputTokens: failedUsage.outputTokens,
                        durationMs: failedUsage.durationMs,
                        providerDurationMs: failedUsage.providerDurationMs,
                        transportDurationMs: failedUsage.transportDurationMs,
                        durationSource: failedUsage.durationSource,
                        responseJson: execution?.response?.normalised ? JSON.stringify(execution.response.normalised) : null,
                        responseText: execution ? extractFinalResponseText(execution) : null
                    });
                }
                catch (updateError) {
                    emit("ERROR", "Pattern-classification attempt status could not be updated", { attemptId, message: updateError.message });
                }
                const failedUsage = getUsage(execution);
                emit("ERROR", "LLM request attempt completed", {
                    stage: "unassigned_pattern_classification",
                    pattern: snapshot.findingPatternSnapshotId,
                    requestId: classificationRequest.patternClassificationRequestId,
                    attempt: 1,
                    recovery: false,
                    status: "FAILED",
                    ...getUsageLogDetails(failedUsage),
                    errorCode: error.code ?? "PATTERN_CLASSIFICATION_FAILED",
                    error: error.message
                });
                throw error;
            }

            const outcome = await makePatternOutcome({
                analysisRunId,
                snapshot,
                outcome: judgement.outcome,
                rationale: judgement.rationale,
                candidateIds: [],
                classificationRequest: request,
                classificationExecution: execution,
                createdAt: now()
            });
            outcome.patternClassificationRequestId = classificationRequest.patternClassificationRequestId;
            try {
                await repository.persistPatternOutcomes({ analysisRunId, outcomes: [outcome] });
            }
            catch (error) {
                try {
                    await repository.updatePatternClassificationRequestStatus({
                        patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
                        status: "RESULT_PERSISTENCE_PENDING",
                        updatedAt: now(),
                        errorMessage: error.message
                    });
                }
                catch (statusError) {
                    emit("ERROR", "PatternClassificationRequest persistence status could not be updated", {
                        patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
                        message: statusError.message
                    });
                }
                throw error;
            }
            outcomes.push(outcome);
            emit("INFO", "Unassigned pattern classified and outcome committed", {
                pattern: snapshot.findingPatternSnapshotId,
                patternClassificationRequestId: classificationRequest.patternClassificationRequestId,
                outcome: judgement.outcome,
                progress: `${index + 1}/${unassignedSnapshots.length}`
            });
            progress("Pattern accounting", index + 1, unassignedSnapshots.length, `${judgement.outcome}: ${snapshot.title}`);
        }

        if (outcomes.length !== patternSnapshots.length) {
            throw new Error(`Pattern outcome coverage is incomplete: ${outcomes.length} outcomes for ${patternSnapshots.length} snapshots.`);
        }
        emit("INFO", "Pattern outcome accounting complete", {
            totalPatterns: outcomes.length,
            assignedToCandidate: outcomes.filter(item => item.outcome === "assigned_to_issue").length,
            unassignedClassified: outcomes.filter(item => item.outcome !== "assigned_to_issue").length
        });
        await checkBoundary("candidate comparison scope creation");

        if (allCandidates.length === 0) {
            await repository.updateAnalysisRunStatus({ analysisRunId, status: "COMPLETED", statusDetail: "Pattern outcomes complete; no candidate issue propositions were generated" });
            return {
                status: "COMPLETED",
                analysisRunId,
                totals: { executions: executionRows.length, patterns: patternSnapshots.length, candidates: 0, comparisons: 0, groups: 0 }
            };
        }

        // Freeze the complete unordered pair population before any comparison call.
        emit("INFO", "Building exhaustive candidate comparison scope", { candidateCount: allCandidates.length });
        progress("Comparison scope", 0, 1, "Building exhaustive candidate-pair scope");
        const scopeBuild = await createComparisonScope({ analysisRunId, candidateIds: allCandidates.map(item => item.candidateId), createdAt: now() });
        const pairBuild = await buildExhaustiveCandidateComparisonPairs(
            scopeBuild.candidateIds,
            scopeBuild.comparisonScope.comparisonScopeId,
            now()
        );
        await repository.persistComparisonScope({
            analysisRunId,
            comparisonScope: scopeBuild.comparisonScope,
            candidateIds: scopeBuild.candidateIds,
            pairSelections: pairBuild.pairSelections
        });
        comparisonScopeId = scopeBuild.comparisonScope.comparisonScopeId;
        runState.candidateIds = [...scopeBuild.candidateIds];
        runState.pairSelections = [...pairBuild.pairSelections];
        emit("INFO", "ComparisonScope and all pair decisions committed", {
            candidateCount: allCandidates.length,
            possiblePairCount: scopeBuild.comparisonScope.possiblePairCount,
            selectedPairCount: pairBuild.pairSelections.length,
            policy: scopeBuild.comparisonScope.policyVersion
        });
        progress("Candidate comparisons", 0, pairBuild.pairSelections.length, `${pairBuild.pairSelections.length} pairwise judgement request(s)`);

        let campaign = null;
        let judgementLogicVersion = null;
        let comparisonModelConfig = null;
        if (pairBuild.pairSelections.length > 0) {
            comparisonModelConfig = await ensureModelConfigPersisted({
                ...modelConfig,
                providerRequest: { ...(modelConfig.providerRequest ?? {}), think: false },
                parameters: { ...(modelConfig.parameters ?? {}) }
            });
            judgementLogicVersion = await createJudgementLogicVersion({
                judgementType: "CANDIDATE_COMPARISON",
                version: COMPARISON_LOGIC_VERSION,
                definition: COMPARISON_LOGIC_DEFINITION,
                outputContractVersion: "candidate-comparison-json-v2",
                createdAt: now()
            });
            await repository.persistJudgementLogicVersion({ judgementLogicVersion });
            campaign = await createAssessmentCampaign({
                analysisRunId,
                comparisonScopeId,
                judgementLogicVersionId: judgementLogicVersion.judgementLogicVersionId,
                modelConfigId: comparisonModelConfig.configId,
                modelProvider: modelConfig.model.provider,
                modelTag: modelConfig.model.tag,
                modelProfileId: modelConfig.id,
                modelProfileVersion: Number.isSafeInteger(modelConfig.version) ? modelConfig.version : null,
                expectedOutputContractVersion: "candidate-comparison-json-v2",
                createdAt: now()
            });
        }

        const candidateById = new Map(allCandidates.map(item => [item.candidateId, item]));
        const interventionsByCandidate = new Map();
        for (const intervention of allInterventionProposals) {
            const list = interventionsByCandidate.get(intervention.candidateId) ?? [];
            list.push({
                title: intervention.title,
                description: intervention.description,
                targetAssetType: intervention.targetAssetType,
                disposition: intervention.disposition,
                priority: intervention.priority,
                confidence: intervention.confidence
            });
            interventionsByCandidate.set(intervention.candidateId, list);
        }
        const pairErrors = runState.pairErrors;
        for (let index = 0; index < pairBuild.pairSelections.length; index++) {
            await checkBoundary(`candidate comparison ${index + 1}/${pairBuild.pairSelections.length}`);
            const selection = pairBuild.pairSelections[index];
            const [leftId, rightId] = selection.subject.participants.map(item => item.candidateId);
            const leftCandidate = candidateById.get(leftId);
            const rightCandidate = candidateById.get(rightId);
            if (!leftCandidate || !rightCandidate) throw new Error(`Comparison pair refers to missing candidate(s): ${leftId}, ${rightId}.`);

            const evidencePayload = {
                scope: { schemaName: schema.name, schemaVersion: schema.version },
                comparison: {
                    left: candidateEvidence(leftCandidate, snapshotById, interventionsByCandidate, sourceFindingsById,
                        associationByCandidateAndSnapshot, assessmentBySnapshot),
                    right: candidateEvidence(rightCandidate, snapshotById, interventionsByCandidate, sourceFindingsById,
                        associationByCandidateAndSnapshot, assessmentBySnapshot)
                }
            };
            const evidenceSnapshot = await createEvidenceSnapshot({
                relationshipSubjectId: selection.subject.relationshipSubjectId,
                evidenceType: "CANDIDATE_COMPARISON_EVIDENCE",
                evidencePayload,
                capturedAt: now()
            });
            const assessmentRequest = await createAssessmentRequest({
                assessmentCampaignId: campaign.assessmentCampaignId,
                relationshipSubjectId: selection.subject.relationshipSubjectId,
                evidenceSnapshotId: evidenceSnapshot.evidenceSnapshotId,
                judgementLogicVersionId: judgementLogicVersion.judgementLogicVersionId,
                modelConfigId: comparisonModelConfig.configId,
                expectedOutputContractVersion: "candidate-comparison-json-v2",
                createdAt: now()
            });
            await repository.persistAssessmentRequest({
                campaign,
                relationshipSubject: selection.subject,
                evidenceSnapshot,
                request: assessmentRequest
            });
            const composedRequest = buildComparisonRequest({ modelConfig, evidencePayload, requestId: assessmentRequest.assessmentRequestId });
            const requestJson = canonicalJson({
                provider: composedRequest.provider,
                model: composedRequest.model,
                mode: composedRequest.mode,
                messages: composedRequest.messages,
                jsonSchema: composedRequest.jsonSchema,
                analysisMetadata: composedRequest.analysisMetadata,
                modelConfig: composedRequest.modelConfig
            });
            const startedAt = now();
            const attemptId = `llm_attempt_${await sha256Hex(`${assessmentRequest.assessmentRequestId}\n1`)}`;
            await repository.persistLLMExecutionAttempt({
                assessmentRequestId: assessmentRequest.assessmentRequestId,
                attempt: {
                    llmExecutionAttemptId: attemptId,
                    assessmentRequestId: assessmentRequest.assessmentRequestId,
                    attemptNumber: 1,
                    provider: composedRequest.provider,
                    modelTag: composedRequest.model,
                    requestJson,
                    status: "RUNNING",
                    startedAt
                }
            });

            let execution = null;
            let judgement = null;
            let usage = null;
            try {
                emit("INFO", "LLM request started", {
                    progress: `${index + 1}/${pairBuild.pairSelections.length}`,
                    stage: "candidate_comparison",
                    pair: `${leftId} / ${rightId}`,
                    requestId: assessmentRequest.assessmentRequestId
                });
                execution = await executeLLMRequest(composedRequest);
                assertSuccessfulExecution(execution, `Candidate comparison ${index + 1}`);
                judgement = parseComparisonExecution(execution);
                usage = getUsage(execution);
                await repository.updateLLMExecutionAttempt({
                    llmExecutionAttemptId: attemptId,
                    status: "SUCCEEDED",
                    completedAt: now(),
                    finishReason: usage.finishReason,
                    promptTokens: usage.promptTokens,
                    outputTokens: usage.outputTokens,
                    durationMs: usage.durationMs,
                    providerDurationMs: usage.providerDurationMs,
                    transportDurationMs: usage.transportDurationMs,
                    durationSource: usage.durationSource,
                    responseJson: JSON.stringify(execution.response?.normalised ?? {}),
                    responseText: extractFinalResponseText(execution)
                });
                emit("INFO", "LLM request attempt completed", {
                    stage: "candidate_comparison",
                    pair: `${leftId} / ${rightId}`,
                    requestId: assessmentRequest.assessmentRequestId,
                    attempt: 1,
                    recovery: false,
                    status: "SUCCEEDED",
                    ...getUsageLogDetails(usage)
                });
            }
            catch (error) {
                pairErrors.push({ selection, message: error.message, code: error.code ?? "ASSESSMENT_EXECUTION_FAILED" });
                const failedUsage = getUsage(execution);
                try {
                    await repository.updateLLMExecutionAttempt({
                        llmExecutionAttemptId: attemptId,
                        status: "FAILED",
                        requestStatus: "FAILED",
                        completedAt: now(),
                        errorCategory: error.code ?? "ASSESSMENT_EXECUTION_FAILED",
                        errorMessage: error.message,
                        finishReason: failedUsage.finishReason,
                        promptTokens: failedUsage.promptTokens,
                        outputTokens: failedUsage.outputTokens,
                        durationMs: failedUsage.durationMs,
                        providerDurationMs: failedUsage.providerDurationMs,
                        transportDurationMs: failedUsage.transportDurationMs,
                        durationSource: failedUsage.durationSource,
                        responseJson: execution?.response?.normalised ? JSON.stringify(execution.response.normalised) : null,
                        responseText: execution ? extractFinalResponseText(execution) : null
                    });
                }
                catch (updateError) {
                    emit("ERROR", "Failed attempt status could not be updated", { attemptId, message: updateError.message });
                }
                emit("ERROR", "LLM request attempt completed", {
                    stage: "candidate_comparison",
                    pair: `${leftId} / ${rightId}`,
                    requestId: assessmentRequest.assessmentRequestId,
                    attempt: 1,
                    recovery: false,
                    status: "FAILED",
                    ...getUsageLogDetails(failedUsage),
                    errorCode: error.code ?? "ASSESSMENT_EXECUTION_FAILED",
                    error: error.message
                });
                emit("ERROR", "Candidate-pair assessment did not produce a semantic judgement", {
                    pair: `${leftId} / ${rightId}`,
                    assessmentRequestId: assessmentRequest.assessmentRequestId,
                    error: error.message
                });
                progress("Candidate comparisons", index + 1, pairBuild.pairSelections.length,
                    `${completedAssessments.length} completed · ${pairErrors.length} failed`);
                continue;
            }

            try {
                const assessment = await createRelationshipAssessment({
                    assessmentRequest,
                    relationshipSubject: selection.subject,
                    judgement,
                    llmExecutionAttemptIds: [attemptId],
                    assessedAt: now()
                });
                await repository.persistRelationshipAssessment({ assessment });
                completedAssessments.push(assessment);
                emit("INFO", "Candidate-pair assessment committed", {
                    pair: `${leftId} / ${rightId}`,
                    outcome: judgement.outcome,
                    confidence: judgement.confidence,
                    semanticClassifications: judgement.semanticClassifications
                });
            }
            catch (error) {
                pairErrors.push({ selection, message: error.message, code: "ASSESSMENT_PERSISTENCE_FAILED" });
                try {
                    await repository.updateAssessmentRequestStatus({
                        assessmentRequestId: assessmentRequest.assessmentRequestId,
                        status: "RESULT_PERSISTENCE_PENDING",
                        updatedAt: now(),
                        errorMessage: error.message
                    });
                }
                catch (statusError) {
                    emit("ERROR", "AssessmentRequest persistence status could not be updated", {
                        assessmentRequestId: assessmentRequest.assessmentRequestId,
                        message: statusError.message
                    });
                }
                emit("ERROR", "Validated candidate-pair judgement could not be committed as an assessment", {
                    pair: `${leftId} / ${rightId}`,
                    assessmentRequestId: assessmentRequest.assessmentRequestId,
                    llmExecutionAttemptId: attemptId,
                    error: error.message
                });
            }
            progress("Candidate comparisons", index + 1, pairBuild.pairSelections.length,
                `${completedAssessments.length} completed · ${pairErrors.length} failed`);
        }

        await checkBoundary("deterministic grouping");
        emit("INFO", "Applying deterministic issue grouping", {
            candidateCount: scopeBuild.candidateIds.length,
            completedComparisons: completedAssessments.length,
            possibleComparisons: pairBuild.pairSelections.length,
            policyVersion: GROUPING_POLICY_VERSION
        });
        const groupingRunHash = await sha256Hex(canonicalJson({ analysisRunId, comparisonScopeId, policy: GROUPING_POLICY_VERSION }));
        const prospectiveGroupingRunId = `grouping_run_${groupingRunHash}`;
        runState.groupingRunId = prospectiveGroupingRunId;
        const grouping = await buildEquivalenceGrouping({
            groupingRunId: prospectiveGroupingRunId,
            candidateIds: scopeBuild.candidateIds,
            pairSelections: pairBuild.pairSelections,
            pairAssessments: completedAssessments,
            createdAt: now()
        });

        if (grouping.kind === "GroupingPreview" || pairErrors.length > 0) {
            const preview = grouping.preview ?? {
                groupingRunId: prospectiveGroupingRunId,
                complete: false,
                candidateCount: allCandidates.length,
                possiblePairCount: pairBuild.pairSelections.length,
                selectedPairCount: pairBuild.pairSelections.length,
                completedAssessmentCount: completedAssessments.length,
                outstandingPairCount: pairBuild.pairSelections.length - completedAssessments.length,
                missingAssessments: pairErrors.map(item => item.selection.relationshipSubjectId)
            };
            const previewHash = await sha256Hex(canonicalJson({ analysisRunId, comparisonScopeId, completed: completedAssessments.map(item => item.relationshipAssessmentId).sort() }));
            await repository.persistGroupingPreview({
                analysisRunId,
                comparisonScopeId,
                preview: {
                    ...preview,
                    groupingPreviewId: `grouping_preview_${previewHash}`,
                    previewKey: `grouping-preview:${previewHash}`,
                    analysisRunId,
                    comparisonScopeId,
                    createdAt: now(),
                    failureCount: pairErrors.length,
                    failuresJson: JSON.stringify(pairErrors.map(item => ({ relationshipSubjectId: item.selection.relationshipSubjectId, code: item.code, message: item.message })))
                }
            });
            await repository.updateAnalysisRunStatus({ analysisRunId, status: "INCOMPLETE_ASSESSMENTS", statusDetail: `${completedAssessments.length} of ${pairBuild.pairSelections.length} candidate comparisons completed` });
            emit("WARN", "Grouping remains a non-authoritative preview", {
                completedAssessments: completedAssessments.length,
                outstandingAssessments: pairBuild.pairSelections.length - completedAssessments.length,
                failures: pairErrors.length
            });
            return {
                status: "INCOMPLETE_ASSESSMENTS",
                analysisRunId,
                comparisonScopeId,
                totals: { executions: executionRows.length, patterns: patternSnapshots.length, candidates: allCandidates.length, comparisons: completedAssessments.length, outstandingComparisons: pairBuild.pairSelections.length - completedAssessments.length, groups: 0 }
            };
        }

        const assessmentIds = completedAssessments.map(item => item.relationshipAssessmentId).sort();
        const selectionHash = await sha256Hex(canonicalJson({ campaignId: campaign?.assessmentCampaignId ?? null, assessmentIds }));
        const assessmentSelection = {
            assessmentSelectionId: `assessment_selection_${selectionHash}`,
            selectionKey: `assessment-selection:${selectionHash}`,
            assessmentCampaignId: campaign?.assessmentCampaignId ?? null,
            comparisonScopeId,
            assessmentIdsJson: JSON.stringify(assessmentIds),
            assessmentCount: assessmentIds.length,
            selectionPolicy: "ALL_COMPLETED_ASSESSMENTS_FROM_CAMPAIGN",
            selectedAt: now()
        };
        const groupingPolicy = {
            groupingPolicyVersionId: GROUPING_POLICY_VERSION,
            version: "1.0.0",
            definitionJson: canonicalJson(GROUPING_POLICY_DEFINITION),
            createdAt: now()
        };
        const groupingRun = {
            groupingRunId: prospectiveGroupingRunId,
            analysisRunId,
            comparisonScopeId,
            assessmentSelectionId: assessmentSelection.assessmentSelectionId,
            groupingPolicyVersionId: groupingPolicy.groupingPolicyVersionId,
            candidateIds: scopeBuild.candidateIds,
            status: "COMPLETED",
            createdAt: now()
        };
        const groupingResult = grouping.groupingResult;
        const persistedGroupingResult = {
            groupingResultId: groupingResult.groupingResultId,
            groupingRunId: groupingResult.groupingRunId,
            createdAt: groupingResult.createdAt,
            complete: groupingResult.complete,
            candidateCount: groupingResult.candidateCount,
            possiblePairCount: groupingResult.possiblePairCount,
            completedAssessmentCount: groupingResult.completedAssessmentCount,
            issueGroups: groupingResult.issueGroups,
            groupingConflicts: groupingResult.groupingConflicts,
            groupMemberships: groupingResult.groupMemberships,
            candidateDispositions: groupingResult.candidateDispositions
        };
        await repository.persistGroupingResult({
            analysisRunId,
            comparisonScopeId,
            policy: groupingPolicy,
            selection: assessmentSelection,
            groupingRun,
            groupingResult: persistedGroupingResult,
            assessmentIds
        });
        await repository.updateAnalysisRunStatus({ analysisRunId, status: "COMPLETED", statusDetail: "All pattern outcomes and candidate comparisons persisted; deterministic grouping complete" });
        emit("INFO", "Deterministic grouping result committed", {
            candidateCount: groupingResult.candidateCount,
            issueGroups: groupingResult.issueGroups.length,
            groupingConflicts: groupingResult.groupingConflicts.length,
            memberships: groupingResult.groupMemberships.length,
            dispositions: groupingResult.candidateDispositions.length
        });
        progress("Complete", 1, 1, `${groupingResult.issueGroups.length} group(s), ${groupingResult.groupingConflicts.length} conflict component(s)`);

        return {
            status: "COMPLETED",
            analysisRunId,
            comparisonScopeId,
            groupingRunId: prospectiveGroupingRunId,
            totals: {
                executions: executionRows.length,
                patterns: patternSnapshots.length,
                candidates: allCandidates.length,
                comparisons: completedAssessments.length,
                groups: groupingResult.issueGroups.length,
                groupingConflicts: groupingResult.groupingConflicts.length
            }
        };
    }
    catch (error) {
        const stopped = isStopError(error);
        if (stopped && analysisRunId && comparisonScopeId && runState.pairSelections.length > 0 && runState.candidateIds.length > 0) {
            try {
                const groupingRunId = runState.groupingRunId ?? `grouping_run_${await sha256Hex(canonicalJson({ analysisRunId, comparisonScopeId, policy: GROUPING_POLICY_VERSION }))}`;
                const groupingPreview = await buildEquivalenceGrouping({
                    groupingRunId,
                    candidateIds: runState.candidateIds,
                    pairSelections: runState.pairSelections,
                    pairAssessments: completedAssessments,
                    createdAt: now()
                });
                const preview = groupingPreview.preview ?? {
                    groupingRunId,
                    complete: false,
                    candidateCount: runState.candidateIds.length,
                    possiblePairCount: runState.pairSelections.length,
                    selectedPairCount: runState.pairSelections.length,
                    completedAssessmentCount: completedAssessments.length,
                    outstandingPairCount: runState.pairSelections.length - completedAssessments.length,
                    missingSelections: [],
                    missingAssessments: []
                };
                const previewHash = await sha256Hex(canonicalJson({
                    analysisRunId,
                    comparisonScopeId,
                    completed: completedAssessments.map(item => item.relationshipAssessmentId).sort(),
                    stopped: true
                }));
                await repository.persistGroupingPreview({
                    analysisRunId,
                    comparisonScopeId,
                    preview: {
                        ...preview,
                        complete: false,
                        groupingPreviewId: `grouping_preview_${previewHash}`,
                        previewKey: `grouping-preview:${previewHash}`,
                        analysisRunId,
                        comparisonScopeId,
                        stopRequested: true,
                        createdAt: now(),
                        failureCount: runState.pairErrors.length,
                        failuresJson: JSON.stringify(runState.pairErrors.map(item => ({
                            relationshipSubjectId: item.selection.relationshipSubjectId,
                            code: item.code,
                            message: item.message
                        })))
                    }
                });
                emit("INFO", "Stopped-run GroupingPreview committed", {
                    candidateCount: runState.candidateIds.length,
                    completedAssessments: completedAssessments.length,
                    outstandingAssessments: Math.max(0, runState.pairSelections.length - completedAssessments.length)
                });
            }
            catch (previewError) {
                emit("ERROR", "Stopped-run GroupingPreview could not be committed", { analysisRunId, message: previewError.message });
            }
        }
        if (analysisRunId) {
            try {
                await repository.updateAnalysisRunStatus({
                    analysisRunId,
                    status: stopped ? "STOPPED_INCOMPLETE" : "FAILED_INCOMPLETE",
                    statusDetail: error.message
                });
            }
            catch (statusError) {
                emit("ERROR", "AnalysisRun status update failed", { analysisRunId, message: statusError.message });
            }
        }
        if (stopped) {
            emit("WARN", "Analysis stopped at a safe persistence checkpoint", { analysisRunId, detail: error.message });
            return {
                status: "STOPPED_INCOMPLETE",
                analysisRunId,
                comparisonScopeId,
                totals: {
                    patterns: outcomes.length,
                    candidates: runState.candidateIds.length,
                    comparisons: completedAssessments.length,
                    outstandingComparisons: Math.max(0, runState.pairSelections.length - completedAssessments.length),
                    groups: 0
                }
            };
        }
        emit("ERROR", "Persistence-first analysis failed", { analysisRunId, message: error.message, code: error.code ?? null });
        error.analysisRunId = analysisRunId;
        throw error;
    }
}
