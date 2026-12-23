/* =========================================
   Validation failure event metadata

   A failed LLMExecutionAttempt is the durable event record. Its attempt ID is
   reused as the event ID, avoiding a duplicate graph node while retaining a
   stable identity and the existing AnalysisRun / FindingBatchRequest links.
========================================= */

function uniqueSortedStrings(values) {
    return [...new Set(values.filter(value => typeof value === "string" && value.trim()).map(value => value.trim()))].sort();
}

function patternReference(index) {
    return `PAT${String(index + 1).padStart(3, "0")}`;
}

/**
 * Build queryable metadata for a validator-rejected LLM response.
 * This function does not decide whether a failure is a validation failure;
 * callers must invoke it only for the application's typed validation errors.
 */
export function buildValidationFailureEventMetadata({
    attemptId,
    error,
    stage,
    stageAttemptNumber,
    recoveryAttempt,
    completedAt,
    analysisRunId,
    findingBatchRequestId,
    patterns = [],
    candidateIssues = []
}) {
    if (typeof attemptId !== "string" || !attemptId.trim()) throw new TypeError("A validation failure event requires its LLMExecutionAttempt ID.");
    if (typeof error?.code !== "string" || !error.code.trim()) throw new TypeError("A validation failure event requires a validation code.");
    if (typeof error?.message !== "string" || !error.message.trim()) throw new TypeError("A validation failure event requires a validation message.");
    if (typeof stage !== "string" || !stage.trim()) throw new TypeError("A validation failure event requires its pipeline stage.");
    if (typeof completedAt !== "string" || !completedAt.trim()) throw new TypeError("A validation failure event requires a completion timestamp.");

    const details = error.details && typeof error.details === "object" && !Array.isArray(error.details)
        ? error.details
        : {};
    const candidateRefs = uniqueSortedStrings([
        details.candidateRef,
        ...(Array.isArray(details.candidateRefs) ? details.candidateRefs : []),
        ...(Array.isArray(details.unsupportedCandidateRefs) ? details.unsupportedCandidateRefs : [])
    ]);

    const explicitPatternRefs = uniqueSortedStrings([
        details.patternRef,
        ...(Array.isArray(details.patternRefs) ? details.patternRefs : [])
    ]);
    // An unsupported-candidate failure means the candidate had no direct
    // support anywhere in the supplied pattern scope. Retain that full scope.
    const patternRefs = explicitPatternRefs.length > 0
        ? explicitPatternRefs
        : error.code === "CANDIDATE_WITHOUT_DIRECT_SUPPORT"
            ? patterns.map((_, index) => patternReference(index))
            : [];

    const evidenceRefs = uniqueSortedStrings([
        details.evidenceRef,
        ...(Array.isArray(details.evidenceRefs) ? details.evidenceRefs : []),
        ...(Array.isArray(details.allowedEvidenceRefs) ? details.allowedEvidenceRefs : [])
    ]);
    const candidateIds = uniqueSortedStrings(candidateIssues
        .filter(candidate => candidateRefs.includes(candidate?.candidateRef))
        .map(candidate => candidate.candidateId));
    const patternSnapshotIds = uniqueSortedStrings(patterns
        .filter((pattern, index) => patternRefs.includes(patternReference(index)))
        .map(pattern => pattern.findingPatternSnapshotId));

    const detailsJson = JSON.stringify({
        code: error.code,
        message: error.message,
        stage,
        stageAttemptNumber,
        recoveryAttempt: Boolean(recoveryAttempt),
        completedAt,
        analysisRunId,
        findingBatchRequestId,
        candidateRefs,
        candidateIds,
        patternRefs,
        patternSnapshotIds,
        evidenceRefs,
        validationDetails: details
    });

    return {
        isValidationFailure: true,
        validationFailureEventId: attemptId,
        validationFailureCode: error.code,
        validationFailureSummary: error.message,
        validationFailureDetailsJson: detailsJson,
        validationFailureAt: completedAt,
        affectedCandidateRefsJson: JSON.stringify(candidateRefs),
        affectedCandidateIdsJson: JSON.stringify(candidateIds),
        affectedPatternRefsJson: JSON.stringify(patternRefs),
        affectedPatternSnapshotIdsJson: JSON.stringify(patternSnapshotIds),
        affectedEvidenceRefsJson: JSON.stringify(evidenceRefs)
    };
}
