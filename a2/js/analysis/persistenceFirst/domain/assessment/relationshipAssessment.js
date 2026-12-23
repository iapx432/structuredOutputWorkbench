/* =========================================
   Immutable assessment request/result domain.

   Failed provider calls are execution attempts, not semantic assessments.
   A RelationshipAssessment can only be created from a validated judgement.
========================================= */

import { canonicalJson, sha256Hex } from "../identity.js";

export const CANDIDATE_COMPARISON_OUTCOMES = Object.freeze([
    "SAME_UNDERLYING_ISSUE",
    "RELATED_BUT_DISTINCT",
    "UNRELATED",
    "INSUFFICIENT_EVIDENCE"
]);

export const SEMANTIC_CLASSIFICATION_ORDER = Object.freeze([
    "interpretive",
    "structural",
    "semantic",
    "relationship",
    "representation",
    "ontological",
    "validation",
    "property_type",
    "guidance_gap"
]);

export async function createJudgementLogicVersion({
    judgementType,
    version,
    definition,
    outputContractVersion,
    createdAt = new Date().toISOString()
}) {
    requireText(judgementType, "judgementType");
    requireText(version, "version");
    requireText(outputContractVersion, "outputContractVersion");
    if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
        throw new TypeError("Judgement logic definition must be an object.");
    }
    const definitionJson = canonicalJson(definition);
    const contentHash = await sha256Hex(definitionJson);
    const identityHash = await sha256Hex(canonicalJson({ judgementType, version, contentHash, outputContractVersion }));
    return {
        judgementLogicVersionId: `judgement_logic_${identityHash}`,
        logicKey: `judgement-logic:${identityHash}`,
        judgementType,
        version,
        definitionJson,
        contentHash,
        outputContractVersion,
        createdAt
    };
}

export const CANDIDATE_COMPARISON_JSON_SCHEMA = Object.freeze({
    type: "object",
    properties: {
        outcome: { type: "string", enum: CANDIDATE_COMPARISON_OUTCOMES },
        confidence: { type: "number", minimum: 0, maximum: 1 },
        rationale: { type: "string", minLength: 1 },
        semanticClassifications: {
            type: "array",
            uniqueItems: true,
            items: { type: "string", enum: SEMANTIC_CLASSIFICATION_ORDER }
        }
    },
    required: ["outcome", "confidence", "rationale", "semanticClassifications"],
    additionalProperties: false
});

function requireText(value, name) {
    if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} is required.`);
    return value.trim();
}

export async function createEvidenceSnapshot({
    relationshipSubjectId,
    evidenceType,
    evidencePayload,
    capturedAt = new Date().toISOString()
}) {
    requireText(relationshipSubjectId, "relationshipSubjectId");
    requireText(evidenceType, "evidenceType");
    if (!evidencePayload || typeof evidencePayload !== "object" || Array.isArray(evidencePayload)) {
        throw new TypeError("Evidence payload must be an object.");
    }
    const payloadJson = canonicalJson(evidencePayload);
    const snapshotContentJson = canonicalJson({ relationshipSubjectId, evidenceType, evidencePayload });
    const contentHash = await sha256Hex(snapshotContentJson);
    return {
        evidenceSnapshotId: `evidence_snapshot_${contentHash}`,
        contentHash,
        relationshipSubjectId,
        evidenceType,
        payloadJson,
        snapshotContentJson,
        capturedAt
    };
}


export async function createAssessmentCampaign({
    analysisRunId,
    comparisonScopeId,
    judgementLogicVersionId,
    modelConfigId,
    modelProvider = null,
    modelTag = null,
    modelProfileId = null,
    modelProfileVersion = null,
    expectedOutputContractVersion,
    createdAt = new Date().toISOString()
}) {
    for (const [name, value] of Object.entries({
        analysisRunId,
        comparisonScopeId,
        judgementLogicVersionId,
        modelConfigId,
        modelProvider,
        modelTag,
        modelProvider,
        modelTag,
        expectedOutputContractVersion
    })) requireText(value, name);

    const identity = {
        analysisRunId,
        comparisonScopeId,
        judgementLogicVersionId,
        modelConfigId,
        modelProvider,
        modelTag,
        expectedOutputContractVersion
    };
    const hash = await sha256Hex(canonicalJson(identity));
    return {
        assessmentCampaignId: `assessment_campaign_${hash}`,
        campaignKey: `assessment-campaign:${hash}`,
        ...identity,
        modelProvider,
        modelTag,
        modelProfileId,
        modelProfileVersion,
        status: "PENDING",
        createdAt
    };
}

export async function createAssessmentRequest({
    assessmentCampaignId,
    relationshipSubjectId,
    evidenceSnapshotId,
    judgementLogicVersionId,
    modelConfigId,
    expectedOutputContractVersion,
    createdAt = new Date().toISOString()
}) {
    for (const [name, value] of Object.entries({
        assessmentCampaignId,
        relationshipSubjectId,
        evidenceSnapshotId,
        judgementLogicVersionId,
        modelConfigId,
        expectedOutputContractVersion
    })) requireText(value, name);

    const requestIdentity = {
        assessmentCampaignId,
        relationshipSubjectId,
        evidenceSnapshotId
    };
    const hash = await sha256Hex(canonicalJson(requestIdentity));
    return {
        assessmentRequestId: `assessment_request_${hash}`,
        requestKey: `assessment-request:${hash}`,
        ...requestIdentity,
        judgementLogicVersionId,
        modelConfigId,
        expectedOutputContractVersion,
        status: "PENDING",
        createdAt
    };
}

export function validateCandidateComparisonJudgement(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new TypeError("A candidate-comparison judgement object is required.");
    }
    if (!CANDIDATE_COMPARISON_OUTCOMES.includes(payload.outcome)) {
        throw new Error(`Unsupported candidate-comparison outcome: ${payload.outcome ?? "<missing>"}.`);
    }
    if (!Number.isFinite(payload.confidence) || payload.confidence < 0 || payload.confidence > 1) {
        throw new Error("Candidate-comparison confidence must be between 0 and 1.");
    }
    if (typeof payload.rationale !== "string" || !payload.rationale.trim()) {
        throw new Error("Candidate-comparison rationale is required.");
    }
    if (!Array.isArray(payload.semanticClassifications)) {
        throw new Error("semanticClassifications must be an array; use an empty array when none is supported.");
    }
    const invalid = payload.semanticClassifications.filter(item => !SEMANTIC_CLASSIFICATION_ORDER.includes(item));
    if (invalid.length) throw new Error(`Unsupported semantic classification(s): ${invalid.join(", ")}.`);
    const semanticClassifications = SEMANTIC_CLASSIFICATION_ORDER.filter(item => payload.semanticClassifications.includes(item));
    return {
        outcome: payload.outcome,
        confidence: payload.confidence,
        rationale: payload.rationale.trim(),
        semanticClassifications,
        semanticClassificationStatus: semanticClassifications.length ? "CLASSIFIED" : "UNCLASSIFIED",
        semanticClassificationCombinationKey: semanticClassifications.length
            ? semanticClassifications.join("+")
            : null
    };
}

export async function createRelationshipAssessment({
    assessmentRequest,
    relationshipSubject,
    judgement,
    llmExecutionAttemptIds,
    assessedAt = new Date().toISOString()
}) {
    if (!assessmentRequest?.assessmentRequestId) throw new TypeError("A persisted AssessmentRequest identity is required.");
    const validated = validateCandidateComparisonJudgement(judgement);
    if (!Array.isArray(llmExecutionAttemptIds) || llmExecutionAttemptIds.length === 0 ||
        llmExecutionAttemptIds.some(id => typeof id !== "string" || !id.trim()) ||
        new Set(llmExecutionAttemptIds).size !== llmExecutionAttemptIds.length) {
        throw new Error("A completed RelationshipAssessment requires at least one successful LLM execution attempt.");
    }
    const assessmentVersion = 1;
    const identity = {
        assessmentRequestId: assessmentRequest.assessmentRequestId
    };
    const participants = relationshipSubject?.participants;
    if (!Array.isArray(participants) || participants.length !== 2 ||
        participants.some(item => typeof item?.candidateId !== "string" || !item.candidateId.trim())) {
        throw new Error("A candidate-comparison assessment requires the two RelationshipSubject participants.");
    }
    const hash = await sha256Hex(canonicalJson(identity));
    return {
        relationshipAssessmentId: `relationship_assessment_${hash}`,
        assessmentRequestId: assessmentRequest.assessmentRequestId,
        assessmentCampaignId: assessmentRequest.assessmentCampaignId,
        relationshipSubjectId: assessmentRequest.relationshipSubjectId,
        participants: participants.map(item => ({
            candidateId: item.candidateId,
            participantRole: item.participantRole
        })),
        evidenceSnapshotId: assessmentRequest.evidenceSnapshotId,
        judgementLogicVersionId: assessmentRequest.judgementLogicVersionId,
        modelConfigId: assessmentRequest.modelConfigId,
        assessmentVersion,
        outcome: validated.outcome,
        confidence: validated.confidence,
        rationale: validated.rationale,
        semanticClassifications: validated.semanticClassifications,
        semanticClassificationsJson: JSON.stringify(validated.semanticClassifications),
        semanticClassificationStatus: validated.semanticClassificationStatus,
        semanticClassificationCombinationKey: validated.semanticClassificationCombinationKey,
        llmExecutionAttemptIds,
        llmExecutionAttemptIdsJson: JSON.stringify(llmExecutionAttemptIds),
        status: "COMPLETED",
        assessedAt
    };
}
