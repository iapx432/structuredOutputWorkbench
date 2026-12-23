/* =========================================
   Stable relationship proposition identities.

   Candidate comparison is symmetric. Participants are canonically ordered so
   A-vs-B and B-vs-A resolve to exactly the same RelationshipSubject.
========================================= */

import { canonicalJson, sha256Hex } from "../identity.js";

export const CANDIDATE_COMPARISON_SUBJECT_KIND = "CANDIDATE_COMPARISON";


export async function createComparisonScope({
    analysisRunId,
    candidateIds,
    policyVersion = "exhaustive-unordered-pairs-v1",
    createdAt = new Date().toISOString()
}) {
    if (typeof analysisRunId !== "string" || !analysisRunId.trim()) {
        throw new TypeError("analysisRunId is required.");
    }
    if (!Array.isArray(candidateIds) || candidateIds.length === 0 ||
        candidateIds.some(id => typeof id !== "string" || !id.trim()) ||
        new Set(candidateIds).size !== candidateIds.length) {
        throw new TypeError("Comparison scope requires unique, non-empty candidate IDs.");
    }
    if (typeof policyVersion !== "string" || !policyVersion.trim()) {
        throw new TypeError("A comparison policy version is required.");
    }

    const orderedCandidateIds = [...candidateIds].sort();
    const possiblePairCount = orderedCandidateIds.length * (orderedCandidateIds.length - 1) / 2;
    const scopeHash = await sha256Hex(canonicalJson({
        analysisRunId,
        candidateIds: orderedCandidateIds,
        policyVersion
    }));
    return {
        comparisonScope: {
            comparisonScopeId: `comparison_scope_${scopeHash}`,
            analysisRunId,
            policyVersion,
            candidateIds: orderedCandidateIds,
            candidateIdsJson: JSON.stringify(orderedCandidateIds),
            candidateCount: orderedCandidateIds.length,
            possiblePairCount,
            createdAt,
            scopeHash
        },
        candidateIds: orderedCandidateIds,
        totals: {
            candidateCount: orderedCandidateIds.length,
            possiblePairCount,
            selectedPairCount: possiblePairCount,
            excludedPairCount: 0,
            deferredPairCount: 0
        }
    };
}

export async function createCandidateComparisonSubject(candidateIdA, candidateIdB) {
    for (const [name, value] of [["candidateIdA", candidateIdA], ["candidateIdB", candidateIdB]]) {
        if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} is required.`);
    }
    if (candidateIdA === candidateIdB) {
        throw new Error("A candidate cannot be compared with itself.");
    }

    const [leftCandidateId, rightCandidateId] = [candidateIdA, candidateIdB].sort();
    const subjectKey = `relationship-subject:candidate-comparison:${leftCandidateId}:${rightCandidateId}`;
    const hash = await sha256Hex(subjectKey);

    return {
        relationshipSubjectId: `relationship_subject_${hash}`,
        subjectKey,
        subjectKind: CANDIDATE_COMPARISON_SUBJECT_KIND,
        propositionType: "SAME_UNDERLYING_ISSUE",
        symmetric: true,
        participants: [
            { candidateId: leftCandidateId, participantRole: "LEFT" },
            { candidateId: rightCandidateId, participantRole: "RIGHT" }
        ]
    };
}

export async function buildExhaustiveCandidateComparisonPairs(
    candidateIds,
    comparisonScopeId,
    createdAt = new Date().toISOString()
) {
    if (!Array.isArray(candidateIds)) throw new TypeError("candidateIds must be an array.");
    if (typeof comparisonScopeId !== "string" || !comparisonScopeId.trim()) {
        throw new TypeError("comparisonScopeId is required.");
    }
    const uniqueIds = [...new Set(candidateIds)];
    if (uniqueIds.length !== candidateIds.length || uniqueIds.some(id => typeof id !== "string" || !id.trim())) {
        throw new Error("Candidate IDs must be unique, non-empty strings.");
    }
    uniqueIds.sort();

    const pairSelections = [];
    for (let leftIndex = 0; leftIndex < uniqueIds.length; leftIndex++) {
        for (let rightIndex = leftIndex + 1; rightIndex < uniqueIds.length; rightIndex++) {
            const subject = await createCandidateComparisonSubject(uniqueIds[leftIndex], uniqueIds[rightIndex]);
            const pairKey = `${comparisonScopeId}:${subject.subjectKey}`;
            const decisionHash = await sha256Hex(pairKey);
            pairSelections.push({
                pairSelectionDecisionId: `pair_selection_${decisionHash}`,
                pairKey: `pair-selection:${decisionHash}`,
                comparisonScopeId,
                relationshipSubjectId: subject.relationshipSubjectId,
                subject,
                decision: "SELECTED",
                reason: "EXHAUSTIVE_UNORDERED_CANDIDATE_PAIR",
                createdAt
            });
        }
    }

    return {
        pairSelections,
        totals: {
            candidateCount: uniqueIds.length,
            possiblePairCount: uniqueIds.length * (uniqueIds.length - 1) / 2,
            selectedPairCount: pairSelections.length,
            excludedPairCount: 0,
            deferredPairCount: 0
        }
    };
}
