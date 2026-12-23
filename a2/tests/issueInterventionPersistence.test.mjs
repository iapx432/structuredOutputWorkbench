import assert from "node:assert/strict";
import { buildIssueInterventionSynthesisCypher } from "../js/analysis/issueInterventionPersistence.js";

const cypher = buildIssueInterventionSynthesisCypher({
    synthesisId: "synthesis-1",
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    synthesisVersion: 2,
    promptVersion: 2,
    createdAt: "2026-12-03T21:00:00.000Z",
    modelProvider: "ollama",
    modelTag: "lfm3:1.7b",
    modelConfigId: "lfm3-1.7b",
    modelConfigVersion: 1,
    modelConfigJson: "{}",
    thinkingMode: "disabled",
    summary: "Two findings converge on a missing origin/destination distinction.",
    inputExecutionCount: 2,
    inputPatternCount: 1,
    inputFindingCount: 2,
    inputFingerprint: "abc123",
    inputBatchCount: 3,
    synthesisCallCount: 4,
    reconciliationLevels: 1,
    totalInputCharacters: 82000,
    totalPromptTokens: 21000,
    totalOutputTokens: 5000,
    stageMetricsJson: "[]",
    stageEvidenceJson: "[]",
    sourceFindingIds: ["source-finding-1", "source-finding-2"],
    requestText: "request",
    responseText: "response",
    issues: [{
        underlyingIssueId: "underlying-1",
        issueKey: "endpoint-roles",
        title: "Journey endpoint roles are not represented explicitly",
        description: "Origin and destination are not distinguished.",
        categories: ["structural", "interpretive"],
        sourcePatternIds: ["pattern-1"],
        sourceFindingIds: ["source-finding-1", "source-finding-2"],
        sourceFindingCount: 2,
        interventions: [{ interventionId: "intervention-1" }]
    }],
    patternOutcomes: [{
        patternOutcomeId: "synthesis-1:pattern:abc123",
        patternId: "pattern-1",
        patternTitle: "Endpoint roles are missing",
        category: "structural",
        outcome: "assigned_to_issue",
        rationale: "The finding directly supports the underlying endpoint-role issue.",
        occurrenceCount: 2,
        executionCount: 2,
        sourceFindingIds: ["source-finding-1", "source-finding-2"],
        sourceExecutionIds: ["exec-1", "exec-2"]
    }],
    interventions: [{
        interventionId: "intervention-1",
        title: "Introduce origin and destination members",
        description: "Represent the two journey endpoints independently.",
        targetAssetType: "schema",
        disposition: "change",
        priority: "high",
        confidence: 0.93
    }]
});

assert.match(cypher, /MATCH \(schema:Schema \{ schemaId: "schema-v2" \}\)/);
assert.match(cypher, /HAS_CURRENT_ISSUE_SYNTHESIS/);
assert.match(cypher, /IssueSynthesis/);
assert.match(cypher, /UnderlyingIssue/);
assert.match(cypher, /Intervention/);
assert.match(cypher, /IDENTIFIES_ISSUE/);
assert.match(cypher, /SUPPORTED_BY/);
assert.match(cypher, /HAS_INTERVENTION/);
assert.match(cypher, /SynthesisPatternOutcome/);
assert.match(cypher, /CLASSIFIES_PATTERN/);
assert.match(cypher, /CLASSIFIES_FINDING/);
assert.match(cypher, /assigned_to_issue/);
assert.match(cypher, /patternOutcomeCountsJson/);
assert.match(cypher, /source-finding-1/);
assert.match(cypher, /source-finding-2/);
assert.match(cypher, /thinkingMode: "disabled"/);
assert.match(cypher, /inputBatchCount: 3/);
assert.match(cypher, /synthesisCallCount: 4/);
assert.match(cypher, /reconciliationLevels: 1/);
assert.match(cypher, /totalInputCharacters: 82000/);
assert.match(cypher, /stageMetricsJson: "\[\]"/);
assert.match(cypher, /stageEvidenceJson: "\[\]"/);
console.log("PASS: synthesis persistence creates a versioned schema-level graph linked to original execution findings.");

assert.throws(() => buildIssueInterventionSynthesisCypher(null), /record is required/);
assert.throws(() => buildIssueInterventionSynthesisCypher({ schemaId: "schema-v2", inputFingerprint: "abc", issues: [], interventions: [] }), /missing synthesisId/);
assert.throws(() => buildIssueInterventionSynthesisCypher({ synthesisId: "s", schemaId: "schema-v2", inputFingerprint: "abc", inputPatternCount: 1, sourceFindingIds: ["f"], patternOutcomes: [{ patternOutcomeId: "po", patternId: "p", outcome: "assigned_to_issue", rationale: "R", occurrenceCount: 1, sourceFindingIds: ["f"] }], issues: [{ underlyingIssueId: "u", issueKey: "k", interventions: [{ interventionId: "missing" }] }], interventions: [] }), /unknown intervention/);
console.log("PASS: synthesis persistence rejects missing identity and dangling intervention references.");


// A shared intervention can be linked from multiple underlying issues.
// Each MERGE occurrence needs a unique Cypher variable alias while retaining
// the same persistent interventionId so Neo4j resolves both to one node.
const sharedInterventionId = "issue-synthesis_schema-abc123:intervention:schema-monitor-shared";
const sharedCypher = buildIssueInterventionSynthesisCypher({
    synthesisId: "synthesis-shared",
    schemaId: "schema-v2",
    inputFingerprint: "shared-input",
    inputPatternCount: 1,
    inputFindingCount: 1,
    sourceFindingIds: ["finding-1"],
    patternOutcomes: [{ patternOutcomeId: "synthesis-shared:pattern:p1", patternId: "pattern-1", outcome: "assigned_to_issue", rationale: "The pattern supports the shared intervention issue.", occurrenceCount: 1, executionCount: 1, sourceFindingIds: ["finding-1"], sourceExecutionIds: ["exec-1"] }],
    issues: [
        {
            underlyingIssueId: "underlying-a",
            issueKey: "issue-a",
            interventions: [{ interventionId: sharedInterventionId }]
        },
        {
            underlyingIssueId: "underlying-b",
            issueKey: "issue-b",
            interventions: [{ interventionId: sharedInterventionId }]
        }
    ],
    interventions: [{
        interventionId: sharedInterventionId,
        title: "Clarify shared schema role",
        description: "Define the role consistently across related properties.",
        targetAssetType: "schema",
        disposition: "monitor"
    }]
});
assert.match(sharedCypher, /MERGE \(intervention_1_1:Intervention \{ interventionId: "issue-synthesis_schema-abc123:intervention:schema-monitor-shared" \}\)/);
assert.match(sharedCypher, /MERGE \(intervention_2_1:Intervention \{ interventionId: "issue-synthesis_schema-abc123:intervention:schema-monitor-shared" \}\)/);
assert.equal((sharedCypher.match(/:Intervention \{ interventionId:/g) ?? []).length, 2);
assert.equal((sharedCypher.match(/HAS_INTERVENTION/g) ?? []).length, 2);
console.log("PASS: shared interventions use unique Cypher aliases while merging to the same persistent node.");


assert.throws(() => buildIssueInterventionSynthesisCypher({
    synthesisId: "synthesis-no-accounting", schemaId: "schema-v2", inputFingerprint: "x", inputPatternCount: 1,
    patternOutcomes: [], issues: [], interventions: []
}), /exactly one pattern outcome/);
console.log("PASS: synthesis persistence requires complete pattern accounting even when no underlying issues are identified.");


// A completed synthesis can legitimately identify no underlying issue, but it
// must still persist one explicit classification per input finding pattern.
const noIssueCypher = buildIssueInterventionSynthesisCypher({
    synthesisId: "synthesis-no-issue",
    schemaId: "schema-v2",
    inputFingerprint: "no-issue-input",
    inputPatternCount: 1,
    inputFindingCount: 2,
    sourceFindingIds: ["finding-no-issue-1", "finding-no-issue-2"],
    patternOutcomeCountsJson: "{}",
    patternOutcomes: [{
        patternOutcomeId: "synthesis-no-issue:pattern:p1",
        patternId: "pattern-1",
        patternTitle: "Already-correct time interpretation",
        category: "representation",
        outcome: "no_issue_identified",
        rationale: "The persisted results show that the time value was already correctly resolved.",
        occurrenceCount: 2,
        executionCount: 2,
        sourceFindingIds: ["finding-no-issue-1", "finding-no-issue-2"],
        sourceExecutionIds: ["exec-1", "exec-2"]
    }],
    issues: [],
    interventions: []
});
assert.match(noIssueCypher, /SynthesisPatternOutcome/);
assert.match(noIssueCypher, /no_issue_identified/);
assert.match(noIssueCypher, /finding-no-issue-1/);
assert.match(noIssueCypher, /finding-no-issue-2/);
assert.doesNotMatch(noIssueCypher, /UnderlyingIssue/);
assert.throws(() => buildIssueInterventionSynthesisCypher({
    synthesisId: "synthesis-missing-source",
    schemaId: "schema-v2",
    inputFingerprint: "missing-source",
    inputPatternCount: 1,
    inputFindingCount: 2,
    sourceFindingIds: ["finding-1", "finding-2"],
    patternOutcomes: [{
        patternOutcomeId: "po",
        patternId: "p",
        outcome: "no_issue_identified",
        rationale: "No issue identified.",
        occurrenceCount: 1,
        sourceFindingIds: ["finding-1"]
    }],
    issues: [],
    interventions: []
}), /account for every source finding exactly once/);
console.log("PASS: no-issue syntheses persist complete pattern accounting without creating underlying issues.");
console.log("PASS: synthesis persistence rejects source finding omissions and duplicate accounting.");
