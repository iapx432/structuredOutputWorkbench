import assert from "node:assert/strict";
import {
    buildCandidateProposalRequest,
    parseCandidateProposalResponse,
    buildCandidateProposalRecoveryRequest,
    buildCandidateReference,
    buildPatternAssociationRequest,
    parsePatternAssociationResponse,
    buildPatternAssociationRecoveryRequest,
    CANDIDATE_PROPOSAL_JSON_SCHEMA,
    PATTERN_ASSOCIATION_JSON_SCHEMA,
    IssueInterventionParseError
} from "../js/analysis/issueInterventionAnalysis.js";

const modelConfig = {
    id: "qwen3.5-4b",
    version: 2,
    model: { provider: "ollama", tag: "qwen3.5:4b" },
    parameters: { num_ctx: 16384, num_predict: 8192 },
    providerRequest: { stream: false }
};
const patternCorpus = [
    {
        patternId: "pattern-origin",
        category: "structural",
        targetAssetType: "schema",
        disposition: "monitor",
        priority: "high",
        title: "Origin role missing",
        description: "The schema does not distinguish the origin from the destination.",
        recommendation: "Add a separate origin field.",
        occurrenceCount: 1,
        executionCount: 1,
        averageConfidence: 0.9,
        affectedPropertyPaths: ["locationName.value"],
        relatedOutcomeIds: []
    },
    {
        patternId: "pattern-transport",
        category: "semantic",
        targetAssetType: "schema",
        disposition: "monitor",
        priority: "medium",
        title: "Transport mode missing",
        description: "The user specified by car but no property captures transport mode.",
        recommendation: "Add transportMode to the schema.",
        occurrenceCount: 1,
        executionCount: 1,
        averageConfidence: 0.88,
        affectedPropertyPaths: [],
        relatedOutcomeIds: []
    }
];
const candidateTemplates = [
    {
        title: "Origin and destination are not distinct",
        description: "The schema does not represent journey endpoints as separate roles.",
        interventions: [{ title: "Add endpoint roles", description: "Represent origin and destination independently.", targetAssetType: "schema", disposition: "change", priority: "high", confidence: 0.9 }]
    },
    {
        title: "Transport mode is not captured",
        description: "Journey transport mode is omitted from the output structure.",
        interventions: [{ title: "Add transport mode", description: "Capture the transport mode when the user supplies it.", targetAssetType: "schema", disposition: "change", priority: "medium", confidence: 0.85 }]
    }
];
const executionRows = [{ executionId: "execution-1" }, { executionId: "execution-2" }];

const proposalRequest = buildCandidateProposalRequest({
    schemaId: "schema-1",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows,
    patternCorpus,
    modelConfig
});
assert.equal(proposalRequest.analysisMetadata.stage, "candidate_proposal");
assert.equal(proposalRequest.jsonSchema.properties.issues.items.properties.interventions.items.properties.confidence.maximum, 1);
assert.equal("patternAssessments" in proposalRequest.jsonSchema.properties, false);
assert.match(proposalRequest.messages[0].content, /ONLY to propose coherent underlying problems/);
assert.match(proposalRequest.messages[0].content, /separate application-orchestrated stage/);

const proposalPayload = { summary: "Two candidate problems are supported.", issues: candidateTemplates };
const proposalExecution = {
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(proposalPayload) }] } }
};
const parsedProposals = parseCandidateProposalResponse(proposalExecution);
assert.equal(parsedProposals.issues.length, 2);
assert.equal("candidateId" in parsedProposals.issues[0], false, "The model must not supply candidate identity.");
assert.equal(buildCandidateReference(1), "CAND001");
assert.equal(buildCandidateReference(2), "CAND002");
assert.throws(() => parseCandidateProposalResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({ summary: "bad", issues: [{ title: "...", description: "...", interventions: [] }] }) }] } }
}), error => error instanceof IssueInterventionParseError && error.code === "INVALID_CANDIDATE_PROPOSALS");

const candidates = parsedProposals.issues.map((proposal, index) => ({
    ...proposal,
    candidateRef: buildCandidateReference(index + 1),
    candidateId: `candidate_application_${index + 1}`
}));
const associationRequest = buildPatternAssociationRequest({
    schemaId: "schema-1",
    schemaName: "Journey",
    schemaVersion: 2,
    patternCorpus,
    candidateIssues: candidates,
    modelConfig
});
assert.equal(associationRequest.analysisMetadata.stage, "pattern_association");
assert.equal(associationRequest.jsonSchema.properties.patternAssessments.items.properties.patternRef.type, "string");
assert.equal("issues" in associationRequest.jsonSchema.properties, false);
const associationInput = JSON.parse(associationRequest.messages[1].content);
assert.deepEqual(associationInput.candidates.map(item => item.candidateRef), ["CAND001", "CAND002"]);
assert.equal("candidateId" in associationInput.candidates[0], false, "Internal candidate IDs must remain application-side.");
assert.deepEqual(associationInput.patterns.map(item => item.patternRef), ["PAT001", "PAT002"]);
assert.equal(associationInput.patterns[0].evidenceRefs.description, "EV_P001_DESCRIPTION");
assert.match(associationRequest.messages[0].content, /fixed catalogue of candidate underlying problems/);

const associationPayload = {
    patternAssessments: [
        {
            patternRef: "PAT001",
            assessmentRationale: "This pattern identifies the missing distinction between journey endpoints.",
            associations: [{
                candidateRef: "CAND001",
                role: "DIRECT_SUPPORT",
                rationale: "The pattern explicitly states that origin and destination are not distinguished.",
                evidenceRef: "EV_P001_DESCRIPTION"
            }]
        },
        {
            patternRef: "PAT002",
            assessmentRationale: "This pattern identifies a separate omission of transport mode.",
            associations: [{
                candidateRef: "CAND002",
                role: "DIRECT_SUPPORT",
                rationale: "The description states that transport mode is not captured.",
                evidenceRef: "EV_P002_DESCRIPTION"
            }]
        }
    ]
};
const associationExecution = {
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(associationPayload) }] } }
};
const parsedAssociations = parsePatternAssociationResponse(associationExecution, patternCorpus, candidates);
assert.equal(parsedAssociations.patternAssessments.length, 2);
assert.equal(parsedAssociations.patternAssessments[0].patternId, "pattern-origin");
assert.equal(parsedAssociations.patternAssessments[0].associations[0].candidateId, "candidate_application_1");
assert.equal(parsedAssociations.patternAssessments[0].associations[0].evidenceField, "description");
assert.equal(parsedAssociations.patternAssessments[0].associations[0].evidenceExcerpt, patternCorpus[0].description);
assert.equal(parsedAssociations.patternAssessments[1].associations[0].evidenceExcerpt, patternCorpus[1].description);

const invalidCandidatePayload = structuredClone(associationPayload);
invalidCandidatePayload.patternAssessments[0].associations[0].candidateRef = "CAND999";
assert.throws(() => parsePatternAssociationResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(invalidCandidatePayload) }] } }
}, patternCorpus, candidates), error => error instanceof IssueInterventionParseError && error.code === "INVALID_CANDIDATE_REFERENCE");

const invalidEvidencePayload = structuredClone(associationPayload);
invalidEvidencePayload.patternAssessments[0].associations[0].evidenceRef = "EV_P002_DESCRIPTION";
assert.throws(() => parsePatternAssociationResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(invalidEvidencePayload) }] } }
}, patternCorpus, candidates), error => error instanceof IssueInterventionParseError && error.code === "INVALID_EVIDENCE_REFERENCE");

const duplicateAssociationPayload = structuredClone(associationPayload);
duplicateAssociationPayload.patternAssessments[0].associations.push({ ...duplicateAssociationPayload.patternAssessments[0].associations[0], role: "CONTEXTUAL" });
assert.throws(() => parsePatternAssociationResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(duplicateAssociationPayload) }] } }
}, patternCorpus, candidates), error => error instanceof IssueInterventionParseError && error.code === "DUPLICATE_PATTERN_ASSOCIATION");

const unsupportedCandidatePayload = structuredClone(associationPayload);
unsupportedCandidatePayload.patternAssessments[1].associations = [];
assert.throws(() => parsePatternAssociationResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(unsupportedCandidatePayload) }] } }
}, patternCorpus, candidates), error => error instanceof IssueInterventionParseError && error.code === "CANDIDATE_WITHOUT_DIRECT_SUPPORT");

const associationRecovery = buildPatternAssociationRecoveryRequest(associationRequest, new IssueInterventionParseError(
    "unknown candidate reference", { candidateRef: "CAND999", allowedCandidateRefs: ["CAND001", "CAND002"] }, "INVALID_CANDIDATE_REFERENCE"
));
assert.equal(associationRecovery.analysisMetadata.recoveryAttempt, 1);
assert.match(associationRecovery.messages.at(-1).content, /CAND001, CAND002/);
const proposalRecovery = buildCandidateProposalRecoveryRequest(proposalRequest, new IssueInterventionParseError("bad issue", {}, "INVALID_CANDIDATE_PROPOSALS"));
assert.equal(proposalRecovery.analysisMetadata.recoveryAttempt, 1);
assert.match(proposalRecovery.messages.at(-1).content, /Do not return pattern assessments/);

assert.equal(PATTERN_ASSOCIATION_JSON_SCHEMA.properties.patternAssessments.items.properties.associations.items.properties.candidateRef.type, "string");
assert.equal(CANDIDATE_PROPOSAL_JSON_SCHEMA.properties.issues.items.properties.title.type, "string");

console.log("PASS: persistence-first candidate proposals and pattern associations are separate; application candidate and evidence references resolve through deterministic inverse maps.");
