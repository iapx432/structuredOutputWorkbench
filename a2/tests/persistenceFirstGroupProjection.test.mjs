import assert from "node:assert/strict";
import { buildPersistenceFirstGroupLayerModel } from "../js/analysis/persistenceFirst/projections/buildIssueGroupLayerModel.js";

const rows = [{
    analysisRun: { analysisRunId: "run-1", schemaId: "schema-1", status: "COMPLETED" },
    groupingRun: { groupingRunId: "grouping-run-1", status: "COMPLETED" },
    groupingResult: { groupingResultId: "grouping-result-1", complete: true, candidateCount: 1, completedAssessmentCount: 0 },
    issueGroups: [{
        issueGroup: { issueGroupId: "issue-group-1", groupingRunId: "grouping-run-1", membershipCount: 1 },
        members: [{
            membership: { groupMembershipId: "membership-1", membershipRole: "SINGLETON", candidateId: "candidate-1" },
            candidate: {
                candidateId: "candidate-1", title: "Origin property is ambiguous", description: "Origin and destination are not separated.",
                categoriesJson: '["structural","semantic"]', proposalOrdinal: 1
            },
            categoryAssignments: [
                { candidateCategoryAssignmentId: "category-1", category: "structural" },
                { candidateCategoryAssignmentId: "category-2", category: "semantic" }
            ],
            interventionProposals: [{
                interventionProposalId: "proposal-1", candidateId: "candidate-1", title: "Add an origin member",
                description: "Represent the origin independently.", targetAssetType: "schema", disposition: "change", priority: "high", confidence: 0.9
            }],
            sourceOccurrences: [
                { findingId: "source-finding-1", executionId: "execution-1" },
                { findingId: "source-finding-2", executionId: "execution-2" }
            ]
        }]
    }],
    patternOutcomes: [{
        outcome: { patternOutcomeId: "pattern-outcome-1", outcome: "assigned_to_issue", rationale: "Supports one candidate.", occurrenceCount: 2 },
        snapshot: { findingPatternSnapshotId: "pattern-snapshot-1", title: "Origin ambiguity", category: "structural", sourceFindingIdsJson: '["source-finding-1","source-finding-2"]' },
        candidateIds: ["candidate-1"]
    }],
    groupingConflicts: [],
    candidateDispositions: [{ candidateId: "candidate-1", disposition: "SINGLETON", issueGroupId: "issue-group-1" }]
}];

const findingsModel = {
    findings: [{
        id: "finding:origin-ambiguity", label: "Origin interpretation ambiguity", category: "structural", count: 2,
        instances: [
            { findingId: "source-finding-1", executionId: "execution-1" },
            { findingId: "source-finding-2", executionId: "execution-2" }
        ]
    }]
};

const model = buildPersistenceFirstGroupLayerModel(rows, findingsModel);
assert.equal(model.hasCompletedGroupingRun, true);
assert.equal(model.analysisRun.analysisRunId, "run-1");
assert.equal(model.groupingRun.groupingRunId, "grouping-run-1");
assert.equal(model.issueGroups.length, 1);
assert.equal(model.issueGroups[0].id, "issue-group-1");
assert.equal(model.issueGroups[0].entityType, "issueGroup");
assert.equal(model.issueGroups[0].candidateCount, 1);
assert.equal(model.issueGroups[0].findingCount, 2);
assert.equal(model.issueGroups[0].executionCount, 2);
assert.deepEqual(model.issueGroups[0].categories, ["semantic", "structural"]);
assert.equal(model.issueGroups[0].interventions[0].id, "proposal-1");
assert.equal(model.issueGroups[0].interventions[0].entityType, "interventionProposal");
assert.equal(model.issueLinks.length, 1);
assert.equal(model.issueLinks[0].sourceId, "finding:origin-ambiguity");
assert.equal(model.issueLinks[0].targetId, "issue-group-1");
assert.equal(model.issueLinks[0].count, 2);
assert.equal(model.issueInterventionLinks[0].targetId, "proposal-1");
assert.equal(model.patternOutcomeGroups[0].patternCount, 1);
assert.equal(model.patternOutcomeGroups[0].findingCount, 2);
assert.equal(model.patternOutcomeLinks[0].sourceId, "finding:origin-ambiguity");
assert.deepEqual(model.totals, {
    underlyingIssueCount: 1,
    interventionCount: 1,
    supportedFindingCount: 2,
    classifiedPatternCount: 1,
    classifiedFindingCount: 2,
    groupingConflictCount: 0,
    ungroupedCandidateCount: 0,
    validationFailureEventCount: 0,
    candidateCount: 1,
    comparisonCount: 0,
    patternOutcomeCounts: { assigned_to_issue: { patternCount: 1, findingCount: 2 } }
});


const eventProjection = buildPersistenceFirstGroupLayerModel([{
    ...rows[0],
    runCandidates: [{
        candidateId: "candidate-1",
        candidateRef: "CAND001",
        title: "Origin property is ambiguous",
        description: "Origin and destination are not separated.",
        findingBatchResultId: "batch-result-1"
    }],
    validationFailureEvents: [{
        event: {
            llmExecutionAttemptId: "attempt-validation-1",
            validationFailureEventId: "attempt-validation-1",
            isValidationFailure: true,
            validationFailureCode: "INVALID_EVIDENCE_REFERENCE",
            validationFailureSummary: "Pattern PAT001 referenced unknown evidenceRef 'title'.",
            validationFailureAt: "2026-12-10T07:24:01.886Z",
            validationFailureDetailsJson: JSON.stringify({
                code: "INVALID_EVIDENCE_REFERENCE",
                message: "Pattern PAT001 referenced unknown evidenceRef 'title'.",
                analysisRunId: "run-1",
                candidateRefs: ["CAND001"],
                candidateIds: ["candidate-1"],
                patternRefs: ["PAT001"],
                patternSnapshotIds: ["pattern-snapshot-1"],
                evidenceRefs: ["title", "EV_P001_TITLE"]
            }),
            affectedCandidateIdsJson: '["candidate-1"]',
            affectedCandidateRefsJson: '["CAND001"]',
            affectedPatternRefsJson: '["PAT001"]',
            affectedPatternSnapshotIdsJson: '["pattern-snapshot-1"]',
            affectedEvidenceRefsJson: '["title","EV_P001_TITLE"]',
            stage: "pattern_association",
            attemptNumber: 2,
            stageAttemptNumber: 1,
            recoveryAttempt: false,
            status: "FAILED",
            requestJson: '{"messages":[{"role":"user","content":"exact prompt"}]}',
            responseText: '{"patternAssessments":[]}'
        },
        request: { findingBatchRequestId: "request-1" },
        batch: { findingBatchId: "batch-1" },
        patternSnapshots: [{
            snapshot: {
                findingPatternSnapshotId: "pattern-snapshot-1",
                title: "Origin ambiguity",
                category: "structural",
                occurrenceCount: 2
            },
            sourceFindings: [{ findingId: "source-finding-1", evidenceText: "The current schema has one location member." }]
        }],
        requestAttempts: [
            { llmExecutionAttemptId: "attempt-candidate", stage: "candidate_proposal", attemptNumber: 1, status: "SUCCEEDED" },
            { llmExecutionAttemptId: "attempt-validation-1", stage: "pattern_association", attemptNumber: 2, status: "FAILED" },
            { llmExecutionAttemptId: "attempt-recovery", stage: "pattern_association", attemptNumber: 3, status: "SUCCEEDED", recoveryAttempt: true }
        ]
    }]
}], findingsModel);
assert.equal(eventProjection.validationFailureEvents.length, 1);
assert.equal(eventProjection.totals.validationFailureEventCount, 1);
assert.equal(eventProjection.validationFailureEvents[0].id, "attempt-validation-1");
assert.equal(eventProjection.validationFailureEvents[0].candidates[0].title, "Origin property is ambiguous");
assert.equal(eventProjection.validationFailureEvents[0].patternSnapshots[0].sourceFindings[0].evidenceText, "The current schema has one location member.");
assert.equal(eventProjection.validationFailureEvents[0].evidenceRefs.includes("title"), true);
assert.equal(eventProjection.validationFailureEvents[0].successfulRecoveryAttempt.llmExecutionAttemptId, "attempt-recovery");
assert.equal(eventProjection.validationFailureEvents[0].requestAttempts.length, 3);
console.log("PASS: validation failure projection retains exact event, candidate, source pattern evidence, failed request/response and successful recovery linkage.");

const failedRunProjection = buildPersistenceFirstGroupLayerModel([{
    analysisRun: { analysisRunId: "run-with-terminal-validation-failure", status: "FAILED", analysisType: "INTERVENTION_ANALYSIS" },
    groupingRun: null,
    groupingResult: null,
    issueGroups: [],
    patternOutcomes: [],
    groupingConflicts: [],
    candidateDispositions: [],
    runCandidates: [],
    validationFailureEvents: [{
        event: {
            llmExecutionAttemptId: "attempt-terminal-failure",
            validationFailureEventId: "attempt-terminal-failure",
            isValidationFailure: true,
            validationFailureCode: "CANDIDATE_WITHOUT_DIRECT_SUPPORT",
            validationFailureSummary: "Candidate CAND003 has no DIRECT_SUPPORT association.",
            validationFailureDetailsJson: JSON.stringify({ candidateRefs: ["CAND003"], patternRefs: ["PAT001"] }),
            affectedCandidateRefsJson: '["CAND003"]',
            affectedCandidateIdsJson: "[]",
            affectedPatternRefsJson: '["PAT001"]',
            affectedPatternSnapshotIdsJson: "[]",
            affectedEvidenceRefsJson: "[]",
            stage: "pattern_association",
            status: "FAILED"
        },
        patternSnapshots: [],
        requestAttempts: []
    }]
}], findingsModel);
assert.equal(failedRunProjection.hasCompletedGroupingRun, false);
assert.equal(failedRunProjection.issueGroups.length, 0);
assert.equal(failedRunProjection.validationFailureEvents.length, 1);
assert.equal(failedRunProjection.totals.validationFailureEventCount, 1);
console.log("PASS: terminal validation failures remain projectable even when an AnalysisRun has no completed grouping result.");

const empty = buildPersistenceFirstGroupLayerModel([], findingsModel);
assert.equal(empty.hasCompletedGroupingRun, false);
assert.equal(empty.issueGroups.length, 0);

const conflictOnly = buildPersistenceFirstGroupLayerModel([{
    ...rows[0],
    issueGroups: [],
    groupingConflicts: [{ groupingConflictId: "conflict-1" }],
    candidateDispositions: [{ candidateId: "candidate-1", disposition: "GROUPING_CONFLICT", issueGroupId: null }]
}], findingsModel);
assert.equal(conflictOnly.hasCompletedGroupingRun, true);
assert.equal(conflictOnly.totals.underlyingIssueCount, 0);
assert.equal(conflictOnly.totals.groupingConflictCount, 1);
assert.equal(conflictOnly.totals.ungroupedCandidateCount, 1);
console.log("PASS: persistence-first IssueGroups, member proposals, source finding links and PatternOutcomes project into the current analysis model.");
