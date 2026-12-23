import assert from "node:assert/strict";
import {
    MAX_ISSUE_SYNTHESIS_INPUT_CHARACTERS,
    buildIssueInterventionAnalysisPlan,
    buildIssueInterventionConsolidationRequest,
    partitionIssueInterventionCandidates,
    parseIssueInterventionResponse
} from "../js/analysis/issueInterventionAnalysis.js";

const modelConfig = {
    id: "analysis-model",
    version: 2,
    model: { provider: "ollama", tag: "lfm3:1.7b" },
    providerRequest: { stream: false },
    parameters: { num_ctx: 16384 }
};

const executionRows = Array.from({ length: 18 }, (_, index) => ({
    executionId: `execution-${index + 1}`,
    analysisRecords: [{
        finding: {
            findingId: `finding-${index + 1}`,
            category: ["structural", "interpretive", "semantic"][index % 3],
            targetAssetType: ["schema", "semantics", "guidance"][index % 3],
            disposition: "change",
            priority: "medium",
            title: `Distinct observed problem ${index + 1}`,
            description: `The persisted finding description for experiment ${index + 1}. `.repeat(3),
            recommendationTitle: `Recommendation ${index + 1}`,
            recommendationText: `A proportionate recommendation for experimental finding ${index + 1}. `.repeat(3),
            confidence: 0.8,
            affectedPropertyPathsJson: JSON.stringify([`journey.property${index + 1}`]),
            relatedOutcomeIdsJson: JSON.stringify([`outcome-${index + 1}`])
        }
    }]
}));

const maxCharacters = 2200;
const plan = buildIssueInterventionAnalysisPlan({
    schemaId: "schema-46-execution-test",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows,
    modelConfig,
    maxCharacters
});

assert.ok(plan.batches.length > 1, "The test corpus should require several bounded batches.");
assert.equal(plan.patternCorpus.length, 18);
assert.equal(plan.analysisMetadata.batchCount, plan.batches.length);
const batchPatternIds = plan.batches.flatMap(batch => batch.patternCorpus.map(pattern => pattern.patternId));
assert.equal(new Set(batchPatternIds).size, batchPatternIds.length, "A pattern must not be assigned to multiple batches.");
assert.deepEqual([...batchPatternIds].sort(), plan.patternCorpus.map(pattern => pattern.patternId).sort(), "Every source pattern must appear in exactly one batch.");
for (const batch of plan.batches) {
    assert.ok(batch.request.messages[1].content.length <= maxCharacters);
    assert.equal(batch.request.analysisMetadata.stage, "finding_batch");
    assert.equal(batch.request.modelConfig.providerRequest.think, false);
    assert.equal(batch.request.patternCorpus.length, batch.patternCorpus.length);
    const batchInput = JSON.parse(batch.request.messages[1].content);
    assert.deepEqual(batchInput.patterns.map(pattern => pattern.patternNumber), batch.patternCorpus.map((_pattern, index) => index + 1));
    assert.doesNotMatch(batch.request.messages[1].content, /"patternId"/);
    assert.equal(batch.request.jsonSchema.properties.patternAssessments.items.properties.patternNumber.maximum, batch.patternCorpus.length);
    assert.equal(batch.request.jsonSchema.properties.patternAssessments.minItems, batch.patternCorpus.length);
    assert.equal(batch.request.jsonSchema.properties.patternAssessments.maxItems, batch.patternCorpus.length);
    assert.equal(batch.request.jsonSchema.properties.issues.items.properties.sourcePatternNumbers, undefined);
}
console.log("PASS: large finding corpora are partitioned into bounded, non-overlapping batches with all source patterns retained.");

const fortySixExecutionRows = Array.from({ length: 46 }, (_, index) => ({
    executionId: `schema-test-execution-${index + 1}`,
    analysisRecords: [{
        finding: {
            findingId: `schema-test-finding-${index + 1}`,
            category: "structural",
            targetAssetType: "schema",
            disposition: "change",
            priority: "high",
            title: `Schema finding ${index + 1} ${"x".repeat(80)}`,
            description: `Persisted description ${index + 1} ${"y".repeat(180)}`,
            recommendationTitle: `Recommendation ${index + 1}`,
            recommendationText: `Suggested correction ${index + 1} ${"z".repeat(150)}`,
            confidence: 0.84,
            affectedPropertyPathsJson: JSON.stringify([`journey.property${index + 1}.value`]),
            relatedOutcomeIdsJson: JSON.stringify([`outcome-${index + 1}`])
        }
    }]
}));
const fortySixPlan = buildIssueInterventionAnalysisPlan({
    schemaId: "schema-46-execution-example",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: fortySixExecutionRows,
    modelConfig
});
assert.equal(fortySixPlan.patternCorpus.length, 46);
assert.ok(fortySixPlan.batches.length > 1, "A 46-execution scope with detailed findings should be split automatically.");
assert.ok(fortySixPlan.batches.every(batch => batch.request.analysisMetadata.inputCharacters <= MAX_ISSUE_SYNTHESIS_INPUT_CHARACTERS));
assert.equal(fortySixPlan.batches.reduce((sum, batch) => sum + batch.patternCorpus.length, 0), 46);
console.log("PASS: a realistic 46-execution schema scope is automatically split below the production request-size limit.");

const candidates = Array.from({ length: 12 }, (_, index) => ({
    candidateId: `candidate-${index + 1}`,
    title: `Candidate underlying issue ${index + 1}`,
    description: `A candidate issue produced by an earlier finding batch. `.repeat(3),
    categories: ["structural"],
    sourcePatternIds: [`pattern-${index + 1}`],
    interventions: [{
        interventionKey: `intervention-${index + 1}`,
        title: `Intervention ${index + 1}`,
        description: `A practical response to candidate issue ${index + 1}.`,
        targetAssetType: "schema",
        disposition: "change",
        priority: "medium",
        confidence: 0.8
    }]
}));
const candidateGroups = partitionIssueInterventionCandidates({
    schemaId: "schema-46-execution-test",
    schemaName: "Journey",
    schemaVersion: 2,
    candidateIssues: candidates,
    maxCharacters: 1800
});
assert.ok(candidateGroups.length > 1);
const partitionedCandidateIds = candidateGroups.flat().map(item => item.candidateId);
assert.deepEqual(partitionedCandidateIds.sort(), candidates.map(item => item.candidateId).sort());
console.log("PASS: oversized reconciliation candidate sets can be partitioned without losing candidate issues.");

const allowedPatterns = plan.patternCorpus.slice(0, 2);
candidates[0].sourcePatternIds = [allowedPatterns[0].patternId];
candidates[1].sourcePatternIds = [allowedPatterns[1].patternId];
const consolidationRequest = buildIssueInterventionConsolidationRequest({
    schemaId: "schema-46-execution-test",
    schemaName: "Journey",
    schemaVersion: 2,
    candidateIssues: candidates.slice(0, 2),
    patternCorpus: allowedPatterns,
    modelConfig,
    stageIndex: 1
});
assert.equal(consolidationRequest.analysisMetadata.stage, "reconciliation");
assert.equal(consolidationRequest.modelConfig.providerRequest.think, false);
assert.match(consolidationRequest.messages[0].content, /reconciling provisional underlying issues/);
assert.match(consolidationRequest.messages[0].content, /one-based position of a candidateIssue/);
assert.match(consolidationRequest.messages[0].content, /non-empty sourceCandidateNumbers array/);
assert.ok(consolidationRequest.jsonSchema.properties.issues.items.properties.sourceCandidateNumbers);
assert.equal(consolidationRequest.jsonSchema.properties.issues.minItems, 1);
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.sourcePatternIds, undefined);
assert.match(consolidationRequest.messages[1].content, /"candidateNumber":1/);
assert.match(consolidationRequest.messages[1].content, /"candidateNumber":2/);
assert.doesNotMatch(consolidationRequest.messages[1].content, /candidate-1|candidate-2/);
assert.doesNotMatch(consolidationRequest.messages[1].content, /pattern-1/);
assert.equal(consolidationRequest.candidateIssues.length, 2);
assert.ok(consolidationRequest.messages[1].content.length <= MAX_ISSUE_SYNTHESIS_INPUT_CHARACTERS);
console.log("PASS: reconciliation requests are bounded, provenance-aware and keep Ollama thinking disabled.");

const validPayload = {
    summary: "The provisional issues describe one shared problem.",
    issues: [{
        issueKey: "shared-problem",
        title: "A shared problem",
        description: "Two findings support the same underlying problem.",
        categories: ["structural"],
        sourceCandidateNumbers: [1, 2],
        interventions: [{
            interventionKey: "shared-intervention",
            title: "Make the schema explicit",
            description: "Represent the concept directly.",
            targetAssetType: "schema",
            disposition: "change",
            priority: "medium",
            confidence: 0.8
        }]
    }]
};
const normalizedConsolidation = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(validPayload) }] } }
}, allowedPatterns, { candidateIssues: candidates.slice(0, 2) });
assert.deepEqual(normalizedConsolidation.issues[0].sourcePatternIds, candidates.slice(0, 2).flatMap(item => item.sourcePatternIds));
assert.throws(() => parseIssueInterventionResponse(
    {
        response: {
            normalised: {
                generatedContent: [{
                    channel: "final",
                    contentType: "text",
                    content: JSON.stringify({
                        ...validPayload,
                        issues: [{ ...validPayload.issues[0], sourceCandidateNumbers: [99] }]
                    })
                }]
            }
        }
    },
    allowedPatterns,
    { candidateIssues: candidates.slice(0, 2) }
), /unknown or empty sourceCandidateNumbers/);
console.log("PASS: reconciliation resolves only candidate references assigned to its current group back to original source patterns.");
