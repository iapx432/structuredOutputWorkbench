import assert from "node:assert/strict";

import { createAnalysisRunContext } from "../js/analysis/persistenceFirst/domain/analysisRun.js";
import { buildFindingPatternSet } from "../js/analysis/persistenceFirst/domain/patterns/findingPatterns.js";
import { createCandidatesFromFindingBatchResult } from "../js/analysis/persistenceFirst/domain/candidates/candidateFactory.js";
import { buildExhaustiveCandidateComparisonPairs } from "../js/analysis/persistenceFirst/domain/relationships/relationshipSubjects.js";
import {
    createAssessmentRequest,
    createAssessmentCampaign,
    createEvidenceSnapshot,
    createJudgementLogicVersion,
    createRelationshipAssessment,
    validateCandidateComparisonJudgement
} from "../js/analysis/persistenceFirst/domain/assessment/relationshipAssessment.js";
import { buildEquivalenceGrouping } from "../js/analysis/persistenceFirst/domain/grouping/equivalenceGrouping.js";
import { createAnalysisModelConfigRecord } from "../js/analysis/persistenceFirst/domain/modelConfig.js";
import { canonicalJson, sha256Hex } from "../js/analysis/persistenceFirst/domain/identity.js";

const experiment = { id: "journey-baseline", version: 4, references: {
    schema: { id: "journey-interpreter", version: 2 },
    guidance: { id: "journey-interpreter", version: 1 }
} };
const schema = {
    schemaId: "schema-v2",
    name: "Journey Interpreter",
    version: 2,
    definitionJson: JSON.stringify({ type: "object", properties: { origin: { type: "string" } } })
};

const executionRows = [
    {
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: "schema-v2",
        executionId: "exec-1",
        analysisRecords: [
            { finding: {
                findingId: "finding-1",
                category: "structural",
                targetAssetType: "schema",
                disposition: "change",
                priority: "high",
                title: "Origin and destination are combined",
                description: "Two distinct places are represented by one location member.",
                recommendationTitle: "Separate origin and destination",
                recommendationText: "Represent the two location roles independently.",
                affectedPropertyPathsJson: '["location.value"]',
                relatedOutcomeIdsJson: '["outcome:ambiguous"]',
                confidence: 0.92
            } }
        ]
    },
    {
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: "schema-v2",
        executionId: "exec-2",
        analysisRecords: [
            { finding: {
                findingId: "finding-2",
                category: "structural",
                targetAssetType: "schema",
                disposition: "change",
                priority: "high",
                title: "Origin and destination are combined",
                description: "Two distinct places are represented by one location member.",
                recommendationTitle: "Separate origin and destination",
                recommendationText: "Represent the two location roles independently.",
                affectedPropertyPathsJson: '["location.value"]',
                relatedOutcomeIdsJson: '["outcome:ambiguous"]',
                confidence: 0.84
            } }
        ]
    },
    {
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references),
        schemaId: "schema-v2",
        executionId: "exec-3",
        analysisRecords: [
            { finding: {
                findingId: "finding-3",
                category: "semantic",
                targetAssetType: "semantics",
                disposition: "change",
                priority: "medium",
                title: "Clarify location roles",
                description: "The meaning of origin and destination is not explicit.",
                recommendationTitle: "Define location roles",
                recommendationText: "Specify origin and destination semantics.",
                affectedPropertyPathsJson: '["location.value"]',
                relatedOutcomeIdsJson: '[]',
                confidence: 0.75
            } }
        ]
    }
];

const runContext = await createAnalysisRunContext({ experiment, schema, executionRows, createdAt: "2026-12-05T19:00:00.000Z" });
assert.equal(runContext.executionIds.length, 3);
assert.equal(runContext.analysisRun.schemaId, schema.schemaId);
assert.equal(runContext.analysisRun.experimentId, experiment.id);
assert.equal(runContext.analysisRun.experimentVersion, experiment.version);
assert.equal(runContext.analysisScope.experimentHash, runContext.totals.experimentHash);
assert.equal(runContext.inputSnapshot.assetReferencesJson, canonicalJson(experiment.references));
assert.equal(runContext.analysisScope.executionCount, 3);
assert.equal(runContext.inputSnapshot.executionCount, 3);
assert.equal(runContext.analysisScope.executionIdsJson, '["exec-1","exec-2","exec-3"]');
assert.notEqual(runContext.analysisRun.analysisRunId, "");
await assert.rejects(() => createAnalysisRunContext({ experiment, schema, executionRows: [executionRows[0], executionRows[0]] }), /duplicate execution IDs/);
await assert.rejects(() => createAnalysisRunContext({ experiment, schema, executionRows: [{ ...executionRows[0], schemaId: "schema-other" }] }), /belongs to schema/);
await assert.rejects(() => createAnalysisRunContext({ experiment, schema, executionRows: [{ ...executionRows[0], experimentVersion: 3 }] }), /belongs to experiment/);
await assert.rejects(() => createAnalysisRunContext({ experiment, schema, executionRows: [{ ...executionRows[0], assetReferencesJson: "{}" }] }), /exact frozen asset references/);
const experimentB = {
    id: "journey-baseline",
    version: 5,
    references: {
        schema: { id: "journey-interpreter", version: 2 },
        guidance: { id: "journey-interpreter", version: 2 }
    }
};
const experimentBRows = executionRows.map(row => ({
    ...row,
    experimentId: experimentB.id,
    experimentVersion: experimentB.version,
    assetReferencesJson: JSON.stringify(experimentB.references)
}));
const experimentBRun = await createAnalysisRunContext({ experiment: experimentB, schema, executionRows: experimentBRows });
assert.notEqual(experimentBRun.analysisScope.scopeHash, runContext.analysisScope.scopeHash,
    "Same-schema populations from different Experiment versions must have different frozen scope identities.");
assert.notEqual(experimentBRun.inputSnapshot.contentHash, runContext.inputSnapshot.contentHash,
    "Asset-reference changes must change the frozen input identity even when the schema is unchanged.");
console.log("PASS: AnalysisRun context freezes exact Experiment identity, asset references, schema and unique execution population; same-schema Experiments receive distinct frozen identities.");

const patternSet = await buildFindingPatternSet({
    analysisRunId: runContext.analysisRun.analysisRunId,
    schemaId: schema.schemaId,
    executionRows
});
assert.equal(patternSet.patterns.length, 2, "exact duplicate findings from separate executions should form one logical pattern");
assert.equal(patternSet.snapshots.length, 2);
const repeatedPattern = patternSet.snapshots.find(snapshot => snapshot.occurrenceCount === 2);
assert.ok(repeatedPattern);
assert.equal(repeatedPattern.executionCount, 2);
assert.equal(repeatedPattern.sourceOccurrences.length, 2);
assert.deepEqual(repeatedPattern.sourceFindingIds, ["finding-1", "finding-2"]);
assert.equal(patternSet.totals.findingOccurrenceCount, 3);
console.log("PASS: FindingPattern identity is shared while per-run snapshots preserve exact occurrences.");

const noFindingPatternSet = await buildFindingPatternSet({
    analysisRunId: runContext.analysisRun.analysisRunId,
    schemaId: schema.schemaId,
    executionRows: executionRows.map(row => ({ ...row, analysisRecords: [] }))
});
assert.equal(noFindingPatternSet.patterns.length, 0);
assert.equal(noFindingPatternSet.snapshots.length, 0);
assert.equal(noFindingPatternSet.patternSet.patternCount, 0);
console.log("PASS: a valid run with no findings still produces an empty, explicit FindingPatternSet.");

const candidateResult = await createCandidatesFromFindingBatchResult({
    analysisRunId: runContext.analysisRun.analysisRunId,
    findingBatchResultId: "batch-result-1",
    proposals: [
        {
            candidateId: "candidate_domain_1",
            candidateRef: "CAND001",
            title: "Location roles are not distinguished",
            description: "The schema and semantics do not clearly distinguish origin from destination.",
            interventions: [{
                title: "Split location roles",
                description: "Introduce explicit origin and destination members.",
                targetAssetType: "schema",
                disposition: "change",
                priority: "high",
                confidence: 0.88
            }]
        },
        {
            candidateId: "candidate_domain_2",
            candidateRef: "CAND002",
            title: "Location roles are not distinguished",
            description: "The same wording intentionally appears as a separate proposal.",
            interventions: []
        }
    ],
    patternAssessments: patternSet.snapshots.map((snapshot, index) => {
        const evidence = JSON.parse(snapshot.identityContentJson);
        return {
            patternId: snapshot.findingPatternSnapshotId,
            patternNumber: index + 1,
            assessmentRationale: `Pattern ${index + 1} was assessed independently against both proposals.`,
            associations: [
                {
                    candidateId: "candidate_domain_1",
                    candidateRef: "CAND001",
                    role: "DIRECT_SUPPORT",
                    rationale: "The finding description identifies the missing distinction between journey endpoint roles.",
                    evidenceField: "description",
                    evidenceExcerpt: evidence.description
                },
                ...(index === 0 ? [{
                    candidateId: "candidate_domain_2",
                    candidateRef: "CAND002",
                    role: "DIRECT_SUPPORT",
                    rationale: "The same finding also directly supports the intentionally separate second candidate in this factory test.",
                    evidenceField: "description",
                    evidenceExcerpt: evidence.description
                }] : [])
            ]
        };
    }),
    patternSnapshots: patternSet.snapshots
});
assert.equal(candidateResult.candidates.length, 2, "similar candidate text must not be content-deduplicated");
assert.notEqual(candidateResult.candidates[0].candidateId, candidateResult.candidates[1].candidateId);
assert.equal(candidateResult.patternAssociations.length, 3);
assert.equal(candidateResult.patternAssessmentRows.length, 2);
assert.ok(candidateResult.patternAssociations.every(item => item.associationRole === "DIRECT_SUPPORT" && item.rationale && item.evidenceExcerpt));
assert.equal(candidateResult.categoryAssignments.length, 3);
assert.equal(candidateResult.interventionProposals.length, 1);

const mixedRoleSnapshots = patternSet.snapshots.map(snapshot => {
    const identity = JSON.parse(snapshot.identityContentJson);
    identity.description = ` ${identity.description} `;
    return { ...snapshot, identityContentJson: JSON.stringify(identity) };
});
const mixedRoleCandidateResult = await createCandidatesFromFindingBatchResult({
    analysisRunId: runContext.analysisRun.analysisRunId,
    findingBatchResultId: "batch-result-mixed-roles",
    proposals: [{
        candidateId: "candidate_domain_mixed",
        candidateRef: "CAND001",
        title: "Journey endpoint roles are not explicit",
        description: "The schema does not distinguish origin from destination.",
        interventions: []
    }],
    patternAssessments: mixedRoleSnapshots.map((snapshot, index) => {
        const evidence = JSON.parse(snapshot.identityContentJson);
        const evidenceField = evidence.description ? "description" : "title";
        return {
            patternId: snapshot.findingPatternSnapshotId,
            patternNumber: index + 1,
            assessmentRationale: `Pattern ${index + 1} was considered independently.`,
            associations: [{
                candidateId: "candidate_domain_mixed",
                candidateRef: "CAND001",
                role: index === 0 ? "DIRECT_SUPPORT" : "CONTEXTUAL",
                rationale: index === 0
                    ? "This observation directly states the missing endpoint distinction."
                    : "This observation provides context but does not independently establish the same issue.",
                evidenceField,
                evidenceExcerpt: evidence[evidenceField]
            }]
        };
    }),
    patternSnapshots: mixedRoleSnapshots
});
const mixedCandidate = mixedRoleCandidateResult.candidates[0];
assert.equal(mixedCandidate.sourcePatternSnapshotIds.length, 2,
    "All evidence relationships remain available on the candidate.");
assert.equal(mixedCandidate.directSupportPatternSnapshotIds.length, 1,
    "Only DIRECT_SUPPORT contributes to the candidate's direct evidence set.");
assert.equal(mixedRoleCandidateResult.patternAssociations.find(item => item.associationRole === "CONTEXTUAL").rationale.length > 0, true);
assert.ok(mixedRoleCandidateResult.patternAssociations.every(item => item.evidenceExcerpt.startsWith(" ") && item.evidenceExcerpt.endsWith(" ")),
    "The application must preserve a validated verbatim excerpt without trimming its source whitespace.");
assert.equal(mixedRoleCandidateResult.categoryAssignments.reduce((sum, item) => sum + JSON.parse(item.sourcePatternSnapshotIdsJson).length, 0), 1,
    "Category provenance is derived only from direct-support snapshots.");
console.log("PASS: candidate creation preserves contextual evidence links without counting them as direct support.");
console.log("PASS: validated proposals become application-owned candidates with explicit provenance and independent intervention proposals.");

const candidateIds = ["candidate-a", "candidate-b", "candidate-c"];
const comparisonScopeId = "comparison-scope-1";
const pairScope = await buildExhaustiveCandidateComparisonPairs(candidateIds, comparisonScopeId, "2026-12-05T19:00:00.000Z");
assert.equal(pairScope.totals.possiblePairCount, 3);
assert.equal(pairScope.totals.selectedPairCount, 3);
assert.equal(pairScope.pairSelections.length, 3);
const forward = pairScope.pairSelections[0].subject;
const reversed = await (await import("../js/analysis/persistenceFirst/domain/relationships/relationshipSubjects.js"))
    .createCandidateComparisonSubject(forward.participants[1].candidateId, forward.participants[0].candidateId);
assert.equal(reversed.relationshipSubjectId, forward.relationshipSubjectId);
console.log("PASS: exhaustive pair generation includes all unordered candidate pairs and has symmetric subject identity.");

const subject = pairScope.pairSelections[0].subject;
const judgementLogicVersion = await createJudgementLogicVersion({
    judgementType: "CANDIDATE_COMPARISON",
    version: "candidate-comparison-v2",
    definition: { systemInstruction: "Compare only the evidence supplied.", outcomeTaxonomy: ["SAME_UNDERLYING_ISSUE", "RELATED_BUT_DISTINCT", "UNRELATED", "INSUFFICIENT_EVIDENCE"] },
    outputContractVersion: "candidate-comparison-json-v2"
});
assert.equal(judgementLogicVersion.judgementType, "CANDIDATE_COMPARISON");
assert.ok(judgementLogicVersion.contentHash);
console.log("PASS: judgement logic definitions have immutable, content-derived version identities.");
const evidence = await createEvidenceSnapshot({
    relationshipSubjectId: subject.relationshipSubjectId,
    evidenceType: "CANDIDATE_COMPARISON",
    evidencePayload: { leftCandidate: { title: "A" }, rightCandidate: { title: "B" } }
});
const evidenceOtherSubject = await createEvidenceSnapshot({
    relationshipSubjectId: "another-subject",
    evidenceType: "CANDIDATE_COMPARISON",
    evidencePayload: { leftCandidate: { title: "A" }, rightCandidate: { title: "B" } }
});
assert.notEqual(evidence.evidenceSnapshotId, evidenceOtherSubject.evidenceSnapshotId);
const request = await createAssessmentRequest({
    assessmentCampaignId: "campaign-1",
    relationshipSubjectId: subject.relationshipSubjectId,
    evidenceSnapshotId: evidence.evidenceSnapshotId,
    judgementLogicVersionId: "logic-v1",
    modelConfigId: "model-config-v1",
    expectedOutputContractVersion: "candidate-comparison-v2"
});
assert.equal(request.status, "PENDING");
assert.equal(validateCandidateComparisonJudgement({
    outcome: "SAME_UNDERLYING_ISSUE",
    confidence: 0.93,
    rationale: "The candidate descriptions express the same underlying gap.",
    semanticClassifications: ["structural", "semantic", "structural"]
}).semanticClassificationCombinationKey, "structural+semantic");
assert.throws(() => validateCandidateComparisonJudgement({ outcome: "OTHER", confidence: 0.5, rationale: "x", semanticClassifications: [] }), /Unsupported candidate-comparison outcome/);
const assessment = await createRelationshipAssessment({
    assessmentRequest: request,
    relationshipSubject: subject,
    judgement: {
        outcome: "SAME_UNDERLYING_ISSUE",
        confidence: 0.93,
        rationale: "The candidate descriptions express the same underlying gap.",
        semanticClassifications: ["structural", "semantic"]
    },
    llmExecutionAttemptIds: ["llm-attempt-1"]
});
assert.equal(assessment.status, "COMPLETED");
assert.equal(assessment.participants.length, 2);
assert.equal(assessment.semanticClassificationCombinationKey, "structural+semantic");
await assert.rejects(() => createRelationshipAssessment({
    assessmentRequest: request,
    relationshipSubject: subject,
    judgement: { outcome: "SAME_UNDERLYING_ISSUE", confidence: 0.93, rationale: "x", semanticClassifications: [] },
    llmExecutionAttemptIds: []
}), /at least one successful LLM execution attempt/);
console.log("PASS: assessment requests, exact evidence snapshots and validated results have separate identities and lifecycle rules.");

const makeAssessment = (selection, outcome) => ({
    relationshipAssessmentId: `assessment-${selection.pairSelectionDecisionId}`,
    status: "COMPLETED",
    outcome,
    rationale: "Test evidence",
    participants: selection.subject.participants
});
const [ab, ac, bc] = pairScope.pairSelections;
const transitive = await buildEquivalenceGrouping({
    groupingRunId: "group-run-transitive",
    candidateIds,
    pairSelections: pairScope.pairSelections,
    pairAssessments: [
        makeAssessment(ab, "SAME_UNDERLYING_ISSUE"),
        makeAssessment(ac, "INSUFFICIENT_EVIDENCE"),
        makeAssessment(bc, "SAME_UNDERLYING_ISSUE")
    ]
});
assert.equal(transitive.kind, "GroupingResult");
assert.equal(transitive.groupingResult.issueGroups.length, 1);
assert.deepEqual(transitive.groupingResult.issueGroups[0].candidateIds, candidateIds);
assert.equal(transitive.groupingResult.candidateDispositions.length, 3);
assert.equal(transitive.groupingResult.groupMemberships.length, 3);
assert.ok(transitive.groupingResult.groupMemberships.every(item => JSON.parse(item.basisAssessmentIdsJson).length === 2));

const conflict = await buildEquivalenceGrouping({
    groupingRunId: "group-run-conflict",
    candidateIds,
    pairSelections: pairScope.pairSelections,
    pairAssessments: [
        makeAssessment(ab, "SAME_UNDERLYING_ISSUE"),
        makeAssessment(ac, "RELATED_BUT_DISTINCT"),
        makeAssessment(bc, "SAME_UNDERLYING_ISSUE")
    ]
});
assert.equal(conflict.groupingResult.issueGroups.length, 0);
assert.equal(conflict.groupingResult.groupingConflicts.length, 1);
assert.equal(conflict.groupingResult.groupMemberships.length, 0);
assert.deepEqual(conflict.groupingResult.candidateDispositions.map(item => item.disposition), ["GROUPING_CONFLICT", "GROUPING_CONFLICT", "GROUPING_CONFLICT"]);

const incomplete = await buildEquivalenceGrouping({
    groupingRunId: "group-run-incomplete",
    candidateIds,
    pairSelections: pairScope.pairSelections,
    pairAssessments: [makeAssessment(ab, "SAME_UNDERLYING_ISSUE")]
});
assert.equal(incomplete.kind, "GroupingPreview");
assert.equal(incomplete.preview.complete, false);
assert.equal(incomplete.preview.outstandingPairCount, 2);
await assert.rejects(() => buildEquivalenceGrouping({
    groupingRunId: "bad-outcome",
    candidateIds: ["a", "b"],
    pairSelections: [{ subject: { participants: [{ candidateId: "a" }, { candidateId: "b" }] }, decision: "SELECTED" }],
    pairAssessments: [{ status: "COMPLETED", participants: [{ candidateId: "a" }, { candidateId: "b" }], outcome: "INVALID" }]
}), /Unsupported completed pair-assessment outcome/);
console.log("PASS: grouping is deterministic, transitive, conflict-preserving and refuses incomplete scopes.");


const effectiveModelConfig = await createAnalysisModelConfigRecord({
    modelConfig: {
        id: "profile-a",
        version: 3,
        model: { provider: "ollama", tag: "lfm3:1.7b" },
        generation: { parameters: { seed: 7, num_ctx: 8192 } },
        parameters: { num_ctx: 16384, temperature: 0.2 },
        providerRequest: { think: false }
    },
    createdAt: "2026-12-05T19:00:00.000Z"
});
const expectedModelConfigHash = await sha256Hex(canonicalJson({
    parameters: { seed: 7, num_ctx: 8192 },
    options: { num_ctx: 16384, temperature: 0.2 },
    contextSize: 8192
}));
assert.equal(effectiveModelConfig.configId, `cfg_${expectedModelConfigHash}`);
assert.equal(effectiveModelConfig.contextSize, 8192,
    "Generation num_ctx takes precedence exactly as it does in the experiment execution graph.");
assert.equal(Object.hasOwn(effectiveModelConfig, "providerRequestJson"), false,
    "Provider transport settings are captured in request snapshots, not the generation ModelConfig identity.");
console.log("PASS: analysis ModelConfig identity matches the experiment graph's generation/options/context-size identity.");


const sameSettingsDifferentModel = await createAssessmentCampaign({
    analysisRunId: "run-model-identity",
    comparisonScopeId: "scope-model-identity",
    judgementLogicVersionId: "logic-model-identity",
    modelConfigId: "same-generation-config",
    modelProvider: "ollama",
    modelTag: "different-model:latest",
    expectedOutputContractVersion: "candidate-comparison-json-v2"
});
const originalModelCampaign = await createAssessmentCampaign({
    analysisRunId: "run-model-identity",
    comparisonScopeId: "scope-model-identity",
    judgementLogicVersionId: "logic-model-identity",
    modelConfigId: "same-generation-config",
    modelProvider: "ollama",
    modelTag: "lfm3:1.7b",
    expectedOutputContractVersion: "candidate-comparison-json-v2"
});
assert.notEqual(sameSettingsDifferentModel.assessmentCampaignId, originalModelCampaign.assessmentCampaignId,
    "AssessmentCampaign identity includes model provider/tag because ModelConfig identity deliberately does not.");
console.log("PASS: assessment-campaign identity separates different provider models with otherwise identical generation settings.");
