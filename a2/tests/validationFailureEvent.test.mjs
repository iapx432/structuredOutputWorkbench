import assert from "node:assert/strict";
import { buildValidationFailureEventMetadata } from "../js/analysis/persistenceFirst/domain/validation/validationFailureEvent.js";

const invalidEvidence = buildValidationFailureEventMetadata({
    attemptId: "llm_attempt_invalid-evidence",
    error: {
        code: "INVALID_EVIDENCE_REFERENCE",
        message: "Pattern PAT001 association 1 references an unknown or out-of-scope evidenceRef.",
        details: {
            patternRef: "PAT001",
            candidateRef: "CAND001",
            evidenceRef: "recommendation",
            allowedEvidenceRefs: ["EV_P001_TITLE", "EV_P001_DESCRIPTION", "EV_P001_RECOMMENDATION"]
        }
    },
    stage: "pattern_association",
    stageAttemptNumber: 1,
    recoveryAttempt: false,
    completedAt: "2026-12-10T02:09:59.737Z",
    analysisRunId: "analysis-run-1",
    findingBatchRequestId: "finding-batch-request-1",
    patterns: [{ findingPatternSnapshotId: "pattern-snapshot-1" }],
    candidateIssues: [
        { candidateRef: "CAND001", candidateId: "candidate-1" },
        { candidateRef: "CAND003", candidateId: "candidate-3" }
    ]
});

assert.equal(invalidEvidence.isValidationFailure, true);
assert.equal(invalidEvidence.validationFailureEventId, "llm_attempt_invalid-evidence");
assert.equal(invalidEvidence.validationFailureCode, "INVALID_EVIDENCE_REFERENCE");
assert.deepEqual(JSON.parse(invalidEvidence.affectedCandidateRefsJson), ["CAND001"]);
assert.deepEqual(JSON.parse(invalidEvidence.affectedCandidateIdsJson), ["candidate-1"]);
assert.deepEqual(JSON.parse(invalidEvidence.affectedPatternRefsJson), ["PAT001"]);
assert.deepEqual(JSON.parse(invalidEvidence.affectedPatternSnapshotIdsJson), ["pattern-snapshot-1"]);
assert.deepEqual(JSON.parse(invalidEvidence.affectedEvidenceRefsJson), [
    "EV_P001_DESCRIPTION", "EV_P001_RECOMMENDATION", "EV_P001_TITLE", "recommendation"
]);
const invalidEvidenceDetails = JSON.parse(invalidEvidence.validationFailureDetailsJson);
assert.deepEqual(invalidEvidenceDetails.validationDetails.allowedEvidenceRefs, [
    "EV_P001_TITLE", "EV_P001_DESCRIPTION", "EV_P001_RECOMMENDATION"
]);
assert.equal(invalidEvidenceDetails.recoveryAttempt, false);

const unsupportedCandidate = buildValidationFailureEventMetadata({
    attemptId: "llm_attempt_unsupported-candidate",
    error: {
        code: "CANDIDATE_WITHOUT_DIRECT_SUPPORT",
        message: "Every candidate must have at least one DIRECT_SUPPORT association before it can be persisted.",
        details: {
            unsupportedCandidateRefs: ["CAND003"],
            allowedCandidateRefs: ["CAND001", "CAND002", "CAND003"]
        }
    },
    stage: "pattern_association",
    stageAttemptNumber: 2,
    recoveryAttempt: true,
    completedAt: "2026-12-10T02:10:08.558Z",
    analysisRunId: "analysis-run-2",
    findingBatchRequestId: "finding-batch-request-2",
    patterns: [
        { findingPatternSnapshotId: "pattern-snapshot-1" },
        { findingPatternSnapshotId: "pattern-snapshot-2" }
    ],
    candidateIssues: [
        { candidateRef: "CAND001", candidateId: "candidate-1" },
        { candidateRef: "CAND002", candidateId: "candidate-2" },
        { candidateRef: "CAND003", candidateId: "candidate-3" }
    ]
});

assert.equal(unsupportedCandidate.validationFailureCode, "CANDIDATE_WITHOUT_DIRECT_SUPPORT");
assert.deepEqual(JSON.parse(unsupportedCandidate.affectedCandidateRefsJson), ["CAND003"]);
assert.deepEqual(JSON.parse(unsupportedCandidate.affectedCandidateIdsJson), ["candidate-3"]);
assert.deepEqual(JSON.parse(unsupportedCandidate.affectedPatternRefsJson), ["PAT001", "PAT002"]);
assert.deepEqual(JSON.parse(unsupportedCandidate.affectedPatternSnapshotIdsJson), [
    "pattern-snapshot-1", "pattern-snapshot-2"
]);
assert.equal(JSON.parse(unsupportedCandidate.validationFailureDetailsJson).recoveryAttempt, true);

assert.throws(() => buildValidationFailureEventMetadata({
    attemptId: "",
    error: { code: "INVALID_EVIDENCE_REFERENCE", message: "invalid" },
    stage: "pattern_association",
    completedAt: "2026-12-10T00:00:00.000Z"
}), /requires its LLMExecutionAttempt ID/);

console.log("PASS: validation failure events retain stable attempt identity, exact failure details, and affected candidate/pattern/evidence references.");
