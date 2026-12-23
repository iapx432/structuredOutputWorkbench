/* =========================================
   Deterministic grouping from explicit pairwise assessments.

   SAME_UNDERLYING_ISSUE is treated as an equivalence relation. RELATED_BUT_DISTINCT
   and UNRELATED edges inside a SAME-connected component are explicit conflicts.
   No confidence/latest-result heuristic is used to resolve contradictions.
========================================= */

import { canonicalJson, sha256Hex } from "../identity.js";

const SAME = "SAME_UNDERLYING_ISSUE";
const CONFLICTING_OUTCOMES = new Set(["RELATED_BUT_DISTINCT", "UNRELATED"]);

class UnionFind {
    constructor(items) {
        this.parent = new Map(items.map(item => [item, item]));
        this.rank = new Map(items.map(item => [item, 0]));
    }
    find(item) {
        const parent = this.parent.get(item);
        if (parent === undefined) throw new Error(`Unknown candidate in equivalence relation: ${item}`);
        if (parent !== item) this.parent.set(item, this.find(parent));
        return this.parent.get(item);
    }
    union(left, right) {
        let a = this.find(left);
        let b = this.find(right);
        if (a === b) return;
        const rankA = this.rank.get(a);
        const rankB = this.rank.get(b);
        if (rankA < rankB) [a, b] = [b, a];
        this.parent.set(b, a);
        if (rankA === rankB) this.rank.set(a, rankA + 1);
    }
    components() {
        const grouped = new Map();
        for (const item of this.parent.keys()) {
            const root = this.find(item);
            const members = grouped.get(root) ?? [];
            members.push(item);
            grouped.set(root, members);
        }
        return [...grouped.values()].map(items => items.sort()).sort((a, b) => a[0].localeCompare(b[0]));
    }
}

function pairKey(left, right) {
    return [left, right].sort().join("\n");
}

/**
 * Produce a final GroupingResult or a non-authoritative preview.
 * pairAssessments must contain one selected assessment per required unordered pair.
 */
export async function buildEquivalenceGrouping({
    groupingRunId,
    candidateIds,
    pairSelections,
    pairAssessments,
    createdAt = new Date().toISOString()
}) {
    if (typeof groupingRunId !== "string" || !groupingRunId.trim()) throw new TypeError("groupingRunId is required.");
    if (!Array.isArray(candidateIds) || candidateIds.length === 0) {
        throw new TypeError("At least one candidateId is required for grouping.");
    }
    if (!Array.isArray(pairSelections) || !Array.isArray(pairAssessments)) {
        throw new TypeError("pairSelections and pairAssessments must be arrays.");
    }
    const candidates = [...new Set(candidateIds)].sort();
    if (candidates.length !== candidateIds.length || candidates.some(id => typeof id !== "string" || !id.trim())) {
        throw new Error("candidateIds must contain unique non-empty strings.");
    }

    const requiredPairCount = candidates.length * (candidates.length - 1) / 2;
    const selectedKeys = new Set();
    for (const selection of pairSelections) {
        const members = selection?.subject?.participants?.map(item => item.candidateId) ?? [];
        if (members.length !== 2 || members.some(id => !candidates.includes(id)) || members[0] === members[1]) {
            throw new Error("A pair-selection decision has invalid candidate participants.");
        }
        const key = pairKey(...members);
        if (selectedKeys.has(key)) throw new Error(`Duplicate pair-selection decision supplied for ${key.replace("\n", " / ")}.`);
        if (selection.decision === "SELECTED") selectedKeys.add(key);
    }

    const assessmentByPair = new Map();
    for (const assessment of pairAssessments) {
        if (assessment?.status !== "COMPLETED") continue;
        const participants = assessment.participants ?? assessment.subject?.participants ?? [];
        const members = participants.map(item => item.candidateId).filter(Boolean);
        if (members.length !== 2 || members[0] === members[1]) continue;
        const key = pairKey(...members);
        if (members.some(id => !candidates.includes(id))) continue;
        if (!new Set(["SAME_UNDERLYING_ISSUE", "RELATED_BUT_DISTINCT", "UNRELATED", "INSUFFICIENT_EVIDENCE"]).has(assessment.outcome)) {
            throw new Error(`Unsupported completed pair-assessment outcome: ${assessment.outcome ?? "<missing>"}.`);
        }
        if (assessmentByPair.has(key)) {
            throw new Error(`More than one selected assessment was supplied for candidate pair ${key.replace("\n", " / ")}.`);
        }
        assessmentByPair.set(key, assessment);
    }

    const missingSelections = [];
    const missingAssessments = [];
    for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
            const key = pairKey(candidates[i], candidates[j]);
            if (!selectedKeys.has(key)) missingSelections.push(key);
            if (!assessmentByPair.has(key)) missingAssessments.push(key);
        }
    }

    const complete = pairSelections.length === requiredPairCount &&
        selectedKeys.size === requiredPairCount &&
        assessmentByPair.size === requiredPairCount &&
        missingSelections.length === 0 && missingAssessments.length === 0;

    const preview = {
        groupingRunId,
        complete,
        candidateCount: candidates.length,
        possiblePairCount: requiredPairCount,
        selectedPairCount: selectedKeys.size,
        completedAssessmentCount: assessmentByPair.size,
        outstandingPairCount: requiredPairCount - assessmentByPair.size,
        missingSelections,
        missingAssessments
    };

    if (!complete) return { kind: "GroupingPreview", preview };

    const unionFind = new UnionFind(candidates);
    for (const assessment of assessmentByPair.values()) {
        if (assessment.outcome === SAME) {
            const participants = assessment.participants ?? assessment.subject?.participants ?? [];
            unionFind.union(participants[0].candidateId, participants[1].candidateId);
        }
    }

    const components = unionFind.components();
    const componentByCandidate = new Map();
    components.forEach((members, componentIndex) => {
        for (const candidateId of members) componentByCandidate.set(candidateId, componentIndex);
    });

    const conflicts = [];
    for (const [key, assessment] of assessmentByPair) {
        if (!CONFLICTING_OUTCOMES.has(assessment.outcome)) continue;
        const [left, right] = key.split("\n");
        if (componentByCandidate.get(left) !== componentByCandidate.get(right)) continue;
        conflicts.push({
            candidateIds: [left, right],
            outcome: assessment.outcome,
            relationshipAssessmentId: assessment.relationshipAssessmentId ?? null,
            rationale: assessment.rationale ?? ""
        });
    }

    const conflictComponentIndices = new Set();
    for (const conflict of conflicts) {
        conflictComponentIndices.add(componentByCandidate.get(conflict.candidateIds[0]));
    }

    const issueGroups = [];
    const groupingConflicts = [];
    const groupMemberships = [];
    const candidateDispositions = [];

    for (const [componentIndex, members] of components.entries()) {
        const supportingSameAssessments = [...assessmentByPair.entries()]
            .filter(([key, assessment]) => assessment.outcome === SAME &&
                key.split("\n").every(candidateId => members.includes(candidateId)))
            .map(([, assessment]) => assessment.relationshipAssessmentId)
            .filter(Boolean)
            .sort();
        if (conflictComponentIndices.has(componentIndex)) {
            const conflictIdHash = await sha256Hex(canonicalJson({ groupingRunId, members, conflicts: conflicts.filter(item => item.candidateIds.every(id => members.includes(id))) }));
            groupingConflicts.push({
                groupingConflictId: `grouping_conflict_${conflictIdHash}`,
                groupingRunId,
                candidateIds: members,
                conflicts: conflicts.filter(item => item.candidateIds.every(id => members.includes(id)))
            });
            for (const candidateId of members) {
                const dispositionHash = await sha256Hex(canonicalJson({ groupingRunId, candidateId }));
                candidateDispositions.push({
                    candidateGroupingDispositionId: `candidate_grouping_disposition_${dispositionHash}`,
                    groupingRunId,
                    candidateId,
                    disposition: "GROUPING_CONFLICT",
                    issueGroupId: null,
                    basisAssessmentIdsJson: "[]"
                });
            }
            continue;
        }

        const groupKey = `group:${members.join("|")}`;
        const groupHash = await sha256Hex(canonicalJson({ groupingRunId, members }));
        const issueGroup = {
            issueGroupId: `issue_group_${groupHash}`,
            groupKey,
            groupingRunId,
            candidateIds: members,
            membershipCount: members.length
        };
        issueGroups.push(issueGroup);
        for (const candidateId of members) {
            const membershipHash = await sha256Hex(canonicalJson({ groupingRunId, candidateId }));
            groupMemberships.push({
                groupMembershipId: `group_membership_${membershipHash}`,
                membershipKey: `group-membership:${membershipHash}`,
                groupingRunId,
                issueGroupId: issueGroup.issueGroupId,
                candidateId,
                membershipRole: members.length > 1 ? "MEMBER" : "SINGLETON",
                basisAssessmentIdsJson: JSON.stringify(supportingSameAssessments),
                createdAt
            });
            candidateDispositions.push({
                candidateGroupingDispositionId: `candidate_grouping_disposition_${membershipHash}`,
                groupingRunId,
                candidateId,
                disposition: members.length > 1 ? "GROUPED" : "SINGLETON",
                issueGroupId: issueGroup.issueGroupId,
                basisAssessmentIdsJson: JSON.stringify(supportingSameAssessments)
            });
        }
    }

    candidateDispositions.sort((a, b) => a.candidateId.localeCompare(b.candidateId));
    return {
        kind: "GroupingResult",
        groupingResult: {
            groupingResultId: `grouping_result_${await sha256Hex(groupingRunId)}`,
            groupingRunId,
            createdAt,
            complete: true,
            candidateCount: candidates.length,
            possiblePairCount: requiredPairCount,
            completedAssessmentCount: assessmentByPair.size,
            issueGroups,
            groupingConflicts,
            groupMemberships,
            candidateDispositions
        }
    };
}
