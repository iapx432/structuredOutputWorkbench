import assert from "node:assert/strict";

import { buildAnalysisAssessmentCypher } from "../js/analysis/analysisFindingsPersistence.js";

const cypher = buildAnalysisAssessmentCypher({
    executionId: "exec-1",
    assessmentId: "analysis-exec-1-v1-profile-v1",
    assessmentVersion: 1,
    analysisVersion: 1,
    promptVersion: 1,
    assessedAt: "2026-12-03T00:00:00.000Z",
    analysisModelProvider: "ollama",
    analysisModelTag: "lfm3:1.7b",
    analysisModelConfigId: "lfm3-1.7b",
    analysisModelConfigVersion: 1,
    analysisModelConfigJson: "{}",
    analysisThinkingMode: "disabled",
    overallJudgement: "improvement_opportunity",
    rationale: "The model repeatedly encountered an undefined origin/destination distinction.",
    findingCount: 1,
    analysisRequestText: "request payload",
    analysisResponseText: "response payload",
    findings: [{
        findingId: "finding-1",
        category: "structural",
        subcategory: "structural",
        targetAssetType: "schema",
        title: "Origin and destination are not separated",
        description: "The schema provides one location property.",
        evidenceText: "The property is singular, but the question contains two locations.",
        recommendationTitle: "Separate origin and destination",
        recommendationText: "Add distinct origin and destination location properties.",
        affectedPropertyPaths: ["locationName.value"],
        relatedOutcomeIds: ["outcome:status:ambiguous"],
        disposition: "change",
        priority: "high",
        confidence: 0.92
    }]
});

assert.match(cypher, /MATCH \(execution:Execution \{ executionId: "exec-1" \}\)/);
assert.match(cypher, /MERGE \(assessment:FindingAnalysisAssessment \{ assessmentId:/);
assert.match(cypher, /MERGE \(execution\)-\[:HAS_ASSESSMENT\]->\(assessment\)/);
assert.match(cypher, /MERGE \(finding1:Finding \{ findingId: "finding-1" \}\)/);
assert.match(cypher, /MERGE \(assessment\)-\[identifies1:IDENTIFIES\]->\(finding1\)/);
assert.match(cypher, /ON CREATE SET identifies1.confidence = 0.92/);
assert.match(cypher, /affectedPropertyPathsJson/);
assert.match(cypher, /relatedOutcomeIdsJson/);
assert.match(cypher, /recommendationTitle/);
assert.match(cypher, /recommendationText/);
assert.match(cypher, /analysisRequestText/);
assert.match(cypher, /analysisThinkingMode: "disabled"/);
const runLinkedCypher = buildAnalysisAssessmentCypher({
    executionId: "exec-3",
    assessmentId: "assessment-3",
    findingsAnalysisRunId: "findings-run-3",
    findings: []
});
assert.match(runLinkedCypher, /MATCH \(findingsRun:AnalysisRun \{ analysisRunId: "findings-run-3" \}\)/);
assert.match(runLinkedCypher, /MERGE \(findingsRun\)-\[:HAS_FINDINGS_ASSESSMENT\]->\(assessment\)/);
assert.doesNotMatch(cypher, /:Assessment \{/);
assert.doesNotMatch(cypher, /:Issue \{/);
assert.doesNotMatch(cypher, /:Correction \{/);
console.log("PASS: analysis assessment persistence uses FindingAnalysisAssessment and Finding nodes without legacy Correction nodes.");

const safeCypher = buildAnalysisAssessmentCypher({
    executionId: "exec-2",
    assessmentId: "assessment-2",
    findings: [{
        findingId: "finding-quote",
        category: "semantic",
        targetAssetType: "semantics",
        title: "Clarify user intent",
        description: "The user's phrase 'from A to B' has two roles.",
        evidenceText: "User's wording includes 'from'.",
        affectedPropertyPaths: [],
        relatedOutcomeIds: [],
        disposition: "change",
        priority: "medium",
        confidence: 0.7
    }]
});
assert.match(safeCypher, /The user's phrase/);
assert.match(safeCypher, /User's wording/);
console.log("PASS: apostrophes and user text are escaped safely in generated Cypher literals.");

assert.throws(() => buildAnalysisAssessmentCypher(null), /assessment is required/);
assert.throws(() => buildAnalysisAssessmentCypher({ assessmentId: "x", findings: [] }), /executionId/);
assert.throws(() => buildAnalysisAssessmentCypher({ executionId: "x", assessmentId: "y" }), /findings must be an array/);
assert.throws(() => buildAnalysisAssessmentCypher({ executionId: "x", assessmentId: "y", findings: [{ title: "No ID" }] }), /findingId/);
console.log("PASS: invalid analysis persistence records are rejected.");
