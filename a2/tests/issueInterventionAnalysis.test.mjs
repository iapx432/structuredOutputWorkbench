import assert from "node:assert/strict";

import {
    buildFindingPatternCorpus,
    buildEvidenceReference,
    buildEvidenceReferenceCatalogue,
    buildIssueInterventionAnalysisRequest,
    buildIssueInterventionConsolidationRequest,
    ISSUE_INTERVENTION_CONSOLIDATION_JSON_SCHEMA,
    parseIssueInterventionResponse,
    createIssueInterventionSynthesis,
    buildIssueInterventionLayerModel,
    buildIssueInterventionRecoveryRequest,
    buildIssueInterventionJsonRepairRequest,
    ISSUE_SYNTHESIS_PROMPT_VERSION,
    buildUnassignedPatternClassificationRequest,
    parseUnassignedPatternClassificationResponse,
    buildUnassignedPatternClassificationRecoveryRequest,
    buildUnassignedPatternClassificationJsonRepairRequest,
    buildPatternOutcomeAccounting,
    SYNTHESIS_PATTERN_OUTCOMES,
    UNASSIGNED_PATTERN_OUTCOMES
} from "../js/analysis/issueInterventionAnalysis.js";

const rows = [
    {
        executionId: "exec-1",
        analysisRecords: [{
            assessment: { assessmentId: "assessment-1" },
            finding: {
                findingId: "source-finding-1",
                category: "structural",
                targetAssetType: "schema",
                disposition: "change",
                priority: "high",
                title: "One location property represents two journey endpoints",
                description: "Origin and destination roles are not represented separately.",
                recommendationTitle: "Separate origin and destination",
                recommendationText: "Create distinct origin and destination properties.",
                confidence: 0.9,
                affectedPropertyPathsJson: '["locationName.value"]',
                relatedOutcomeIdsJson: '["outcome:status:ambiguous"]'
            }
        }]
    },
    {
        executionId: "exec-2",
        analysisRecords: [{
            assessment: { assessmentId: "assessment-2" },
            finding: {
                findingId: "source-finding-2",
                category: "structural",
                targetAssetType: "schema",
                disposition: "change",
                priority: "high",
                title: "One location property represents two journey endpoints",
                description: "The same origin/destination distinction is missing.",
                recommendationTitle: "Separate origin and destination",
                recommendationText: "Create distinct origin and destination properties.",
                confidence: 0.8,
                affectedPropertyPathsJson: '["locationName.value"]',
                relatedOutcomeIdsJson: '["outcome:status:ambiguous"]'
            }
        }]
    }
];

const corpus = buildFindingPatternCorpus(rows);
assert.equal(corpus.length, 1, "Repeated matching execution findings should compact to one source pattern.");
assert.equal(corpus[0].occurrenceCount, 2);
assert.equal(corpus[0].executionCount, 2);
assert.deepEqual(corpus[0].sourceFindingIds.sort(), ["source-finding-1", "source-finding-2"]);
assert.equal(corpus[0].averageConfidence, 0.85);
assert.deepEqual(corpus[0].affectedPropertyPaths, ["locationName.value"]);
assert.deepEqual(corpus[0].relatedOutcomeIds, ["outcome:status:ambiguous"]);
console.log("PASS: finding corpus compacts repeated observations while retaining every source finding ID.");

const modelConfig = {
    id: "analysis-model",
    version: 2,
    model: { provider: "ollama", tag: "lfm3:1.7b" },
    providerRequest: { stream: false },
    parameters: { num_ctx: 16384 }
};
const request = buildIssueInterventionAnalysisRequest({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: rows,
    modelConfig
});
assert.equal(request.modelConfig.providerRequest.think, false);
assert.deepEqual(
    { temperature: request.modelConfig.parameters.temperature, top_k: request.modelConfig.parameters.top_k, repeat_penalty: request.modelConfig.parameters.repeat_penalty },
    { temperature: 0.1, top_k: 50, repeat_penalty: 1.1 },
    "LFM3 issue synthesis should use the model publisher's recommended general-purpose sampling defaults."
);
assert.deepEqual(modelConfig.parameters, { num_ctx: 16384 }, "The shared model profile must not be mutated.");
assert.equal(modelConfig.providerRequest.think, undefined, "The shared model profile must not be mutated.");
assert.equal(request.patternCorpus.length, 1);
assert.equal(request.analysisMetadata.analysisType, "issue_intervention_synthesis");
assert.equal(ISSUE_SYNTHESIS_PROMPT_VERSION, 22, "The evidence-reference contract must have a new prompt version for provenance.");
assert.match(request.messages[0].content, /coherent underlying problem/);
assert.match(request.messages[0].content, /each issueNumber may appear in at most ONE association object/i);
assert.match(request.messages[0].content, /select one evidenceRef from one source field/i);
assert.match(request.messages[1].content, /"patternNumber":1/, "The request gives each input pattern a compact one-based reference.");
assert.match(request.messages[1].content, /"evidenceRefs":\{"title":"EV_P001_TITLE","description":"EV_P001_DESCRIPTION","recommendation":"EV_P001_RECOMMENDATION"\}/, "The application supplies stable references beside each original source field.");
assert.doesNotMatch(request.messages[1].content, new RegExp(corpus[0].patternId), "Persistent pattern IDs are not exposed to the LLM.");
assert.equal(request.jsonSchema.properties.issues.items.properties.sourcePatternNumbers, undefined,
    "The issue proposal itself must not carry evidence references.");
assert.equal(request.jsonSchema.properties.patternAssessments.minItems, 1);
assert.equal(request.jsonSchema.properties.patternAssessments.maxItems, 1);
assert.equal(request.jsonSchema.properties.patternAssessments.items.properties.associations.items.properties.role.enum.join(","), "DIRECT_SUPPORT,CONTEXTUAL,COUNTER_EVIDENCE");
assert.equal(request.jsonSchema.properties.issues.minItems, 0, "An initial batch may have no underlying issues when every pattern is explicitly accounted for.");
assert.equal(request.jsonSchema.properties.patternOutcomes, undefined,
    "Issue identification no longer asks the LLM to classify unassigned patterns in the same transaction.");
assert.equal(request.jsonSchema.required.includes("patternOutcomes"), false);
assert.match(request.messages[0].content, /application will separately classify these unassigned patterns/);
assert.match(request.messages[0].content, /separately classify these unassigned patterns/);
assert.equal(request.jsonSchema.properties.patternAssessments.items.properties.patternNumber.maximum, 1);
assert.equal(request.jsonSchema.properties.issues.items.properties.categories, undefined,
    "The LLM must not generate issue categories; the application derives them from referenced evidence patterns.");
assert.equal(request.jsonSchema, request.jsonSchema);
assert.equal(request.jsonSchema.properties.issues.items.properties.interventions.minItems, 1,
    "The structured-output schema must require at least one intervention per underlying issue.");
assert.equal(request.jsonSchema.properties.issues.items.properties.interventions.maxItems, 4);
assert.equal(request.jsonSchema.properties.issues.items.properties.interventions.items.required.includes("description"), true,
    "The structured-output schema must require an intervention description.");
assert.equal(request.jsonSchema.properties.issues.items.properties.interventions.items.properties.description.minLength, 1,
    "The structured-output schema must reject empty intervention descriptions.");
assert.equal(ISSUE_INTERVENTION_CONSOLIDATION_JSON_SCHEMA.properties.issues.items.properties.interventions.items.properties.description.minLength, 1,
    "The reconciliation schema must also reject empty intervention descriptions.");
assert.equal(request.jsonSchema.properties.issues.items.properties.issueKey, undefined,
    "The LLM must not generate issue identifiers; the application assigns them.");
assert.equal(request.jsonSchema.properties.issues.items.required.includes("issueKey"), false);
assert.equal(request.jsonSchema.properties.issues.items.properties.interventions.items.properties.interventionKey, undefined,
    "The LLM must not generate intervention identifiers; the application assigns them.");
assert.equal(request.jsonSchema.properties.issues.items.properties.interventions.items.required.includes("interventionKey"), false);
assert.match(request.messages[0].content, /Do not generate categories, IDs, keys/);
console.log("PASS: issue identification request asks only for semantic issue grouping; pattern accounting is application-orchestrated separately.");

const unassignedPattern = {
    ...corpus[0],
    patternId: "persistent-pattern-id-must-not-leak",
    title: "Routine resolved clarification",
    occurrenceCount: 2,
    executionCount: 2,
    sourceFindingIds: ["finding-a", "finding-b"],
    sourceExecutionIds: ["exec-a", "exec-b"]
};
const unassignedRequest = buildUnassignedPatternClassificationRequest({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    pattern: unassignedPattern,
    modelConfig,
    patternIndex: 2,
    patternCount: 9
});
assert.equal(unassignedRequest.analysisMetadata.inputPatternCount, 1);
assert.equal(unassignedRequest.analysisMetadata.stage, "unassigned_pattern_classification");
assert.equal(unassignedRequest.applicationContext.patternId, unassignedPattern.patternId);
assert.doesNotMatch(unassignedRequest.messages[1].content, /persistent-pattern-id-must-not-leak/);
assert.doesNotMatch(JSON.stringify(unassignedRequest.jsonSchema), /patternId|sourceFindingIds|patternNumber/);
assert.deepEqual(unassignedRequest.jsonSchema.properties.outcome.enum, UNASSIGNED_PATTERN_OUTCOMES);
assert.equal(unassignedRequest.jsonSchema.properties.outcome.enum.includes("assigned_to_issue"), false);
const classifiedExecution = {
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({ outcome: "no_issue_identified", rationale: "The finding describes a correctly resolved clarification and does not indicate a reusable framework problem." }) }] } }
};
assert.deepEqual(parseUnassignedPatternClassificationResponse(classifiedExecution), {
    outcome: "no_issue_identified",
    rationale: "The finding describes a correctly resolved clarification and does not indicate a reusable framework problem."
});
let invalidAssignedClassification;
try {
    parseUnassignedPatternClassificationResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({ outcome: "assigned_to_issue", rationale: "Assigned." }) }] } }
    });
}
catch (error) { invalidAssignedClassification = error; }
assert.equal(invalidAssignedClassification.code, "INVALID_PATTERN_CLASSIFICATION_RESULT");
const classifierRecovery = buildUnassignedPatternClassificationRecoveryRequest(unassignedRequest, invalidAssignedClassification);
assert.match(classifierRecovery.messages.at(-1).content, /no_issue_identified, insufficient_evidence, out_of_scope/);
assert.match(classifierRecovery.messages.at(-1).content, /Do not return identifiers, numbers or source references/);
const classifierRepair = buildUnassignedPatternClassificationJsonRepairRequest(
    unassignedRequest,
    { response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: '{"outcome":' }] } } },
    { code: "INVALID_PATTERN_CLASSIFICATION_JSON" }
);
assert.equal(classifierRepair.analysisMetadata.recoveryStrategy, "json_repair");
assert.match(classifierRepair.messages.at(-1).content, /exactly two properties/);
console.log("PASS: unassigned patterns are classified one per transaction with no LLM-visible IDs or references.");

const accountingPatternCorpus = [
    { patternId: "assigned-pattern", category: "structural", occurrenceCount: 3, executionCount: 3, sourceFindingIds: ["f1", "f2", "f3"], sourceExecutionIds: ["e1", "e2", "e3"] },
    { patternId: "unassigned-pattern", category: "validation", occurrenceCount: 1, executionCount: 1, sourceFindingIds: ["f4"], sourceExecutionIds: ["e4"] }
];
const derivedAccounting = buildPatternOutcomeAccounting(accountingPatternCorpus, [
    { title: "Missing origin/destination roles", sourcePatternIds: ["assigned-pattern"] }
], [
    { patternId: "unassigned-pattern", outcome: "insufficient_evidence", rationale: "The original record does not contain enough context to determine whether the validation result indicates a framework problem." }
]);
assert.deepEqual(derivedAccounting.map(item => item.outcome), ["assigned_to_issue", "insufficient_evidence"]);
assert.match(derivedAccounting[0].rationale, /Missing origin\/destination roles/);
assert.equal(derivedAccounting[0].sourceFindingIds.length, 3);
assert.equal(derivedAccounting[1].sourceFindingIds.length, 1);
assert.throws(() => buildPatternOutcomeAccounting(accountingPatternCorpus, [], []), /not explicitly classified/);
assert.throws(() => buildPatternOutcomeAccounting(accountingPatternCorpus, [], [
    { patternId: "unassigned-pattern", outcome: "assigned_to_issue", rationale: "invalid" }
]), /invalid outcome/);
console.log("PASS: application derives assigned outcomes and requires one correlated classification for every unassigned pattern.");

const payload = {
    summary: "Two execution findings describe the same missing journey endpoint distinction.",
    issues: [{
        title: "Journey endpoint roles are not represented explicitly",
        description: "The interpretation framework does not reliably distinguish origin from destination.",
        interventions: [{
            title: "Introduce distinct origin and destination members",
            description: "Represent both journey endpoints independently and give them explicit roles.",
            targetAssetType: "schema",
            disposition: "change",
            priority: "high",
            confidence: 0.93
        }]
    }],
    patternAssessments: [{
        patternNumber: 1,
        assessmentRationale: "The pattern directly describes the missing distinction between the two journey endpoints.",
        associations: [{
            issueNumber: 1,
            role: "DIRECT_SUPPORT",
            rationale: "The description explicitly states that origin and destination roles are not represented separately.",
            evidenceRef: buildEvidenceReference(1, "description")
        }]
    }],
    patternOutcomes: [{ patternNumber: 1, outcome: "assigned_to_issue", rationale: "The pattern directly identifies the missing origin/destination distinction." }]
};
const parsed = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(payload) }] } }
}, corpus);
assert.deepEqual(parsed.issues[0].sourcePatternIds, [corpus[0].patternId]);
assert.deepEqual(parsed.issues[0].categories, ["structural"],
    "Issue categories are derived from the categories of its validated source patterns.");
assert.equal(parsed.issues[0].sourcePatternNumbers, undefined, "The parser translates numeric references into persistent pattern IDs before returning the normalised payload.");
assert.equal(parsed.summary, payload.summary);

const placeholderIssuePayload = structuredClone(payload);
placeholderIssuePayload.issues[0].title = "...";
let placeholderIssueError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(placeholderIssuePayload) }] } }
    }, corpus);
}
catch (error) { placeholderIssueError = error; }
assert.equal(placeholderIssueError.code, "PLACEHOLDER_ISSUE_CONTENT",
    "An ellipsis-only issue title must not pass as meaningful synthesis content.");
const placeholderIssueRecovery = buildIssueInterventionRecoveryRequest(request, placeholderIssueError);
assert.match(placeholderIssueRecovery.messages.at(-1).content, /placeholder, ellipsis, abbreviated stand-in/i);
assert.match(placeholderIssueRecovery.messages.at(-1).content, /at least one DIRECT_SUPPORT association/i);
console.log("PASS: placeholder issue content is rejected and produces a targeted recovery instruction.");
assert.match(parsed.issues[0].issueKey, /^issue_.*_[0-9a-f]{8}$/,
    "The application generates the issue key from validated provenance and descriptive content.");
assert.match(parsed.issues[0].interventions[0].interventionKey, new RegExp(`^${parsed.issues[0].issueKey}:intervention:1$`),
    "The application generates intervention keys; the LLM does not supply them.");

const duplicateModelIdentifiersPayload = {
    summary: "The model has supplied duplicate identifiers, which the application must ignore.",
    issues: [
        { issueKey: "duplicate", title: "First issue", description: "First distinct issue.", interventions: [{ ...payload.issues[0].interventions[0], interventionKey: "duplicate" }] },
        { issueKey: "duplicate", title: "Second issue", description: "Second distinct issue.", interventions: [{ ...payload.issues[0].interventions[0], interventionKey: "duplicate" }] }
    ],
    patternAssessments: [
        { patternNumber: 1, assessmentRationale: "Pattern one directly supports the first issue.", associations: [{ issueNumber: 1, role: "DIRECT_SUPPORT", rationale: "The first pattern supports the first issue.", evidenceRef: buildEvidenceReference(1, "description") }] },
        { patternNumber: 2, assessmentRationale: "Pattern two directly supports the second issue.", associations: [{ issueNumber: 2, role: "DIRECT_SUPPORT", rationale: "The second pattern supports the second issue.", evidenceRef: buildEvidenceReference(2, "description") }] }
    ],
    patternOutcomes: [
        { patternNumber: 1, outcome: "assigned_to_issue", rationale: "Supports the first issue." },
        { patternNumber: 2, outcome: "assigned_to_issue", rationale: "Supports the second issue." }
    ]
};
const duplicateModelIdentifiers = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(duplicateModelIdentifiersPayload) }] } }
}, [corpus[0], { ...corpus[0], patternId: "pattern-second-for-identifiers", description: "A distinct second pattern description.", sourceFindingIds: ["source-finding-3"] }]);
assert.equal(new Set(duplicateModelIdentifiers.issues.map(issue => issue.issueKey)).size, 2,
    "Application-generated issue keys must remain unique even when the model supplies duplicate keys.");
assert.notEqual(duplicateModelIdentifiers.issues[0].interventions[0].interventionKey, duplicateModelIdentifiers.issues[1].interventions[0].interventionKey,
    "Application-generated intervention keys must remain unique even when the model supplies duplicate keys.");

const emptyIssuePayload = {
    summary: "The input pattern was examined and no underlying issue was identified.",
    issues: [],
    patternAssessments: [{
        patternNumber: 1,
        assessmentRationale: "The finding records correct behaviour and does not indicate an underlying problem.",
        associations: []
    }],
    patternOutcomes: [{ patternNumber: 1, outcome: "no_issue_identified", rationale: "The finding records correct behaviour and does not indicate an underlying problem." }]
};
const emptyIssueParsed = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(emptyIssuePayload) }] } }
}, corpus);
assert.deepEqual(emptyIssueParsed.issues, []);
assert.equal(emptyIssueParsed.patternOutcomes[0].outcome, "no_issue_identified");
assert.equal(emptyIssueParsed.patternOutcomes[0].occurrenceCount, 2);
console.log("PASS: a synthesis with no underlying issues is valid when every input pattern has an explicit non-issue outcome.");

const issueOnlyParsed = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({ summary: "Issue identification only", issues: payload.issues, patternAssessments: payload.patternAssessments }) }] } }
}, corpus);
assert.equal(issueOnlyParsed.patternOutcomes, undefined,
    "The parser does not require legacy patternOutcomes when explicit patternAssessments are supplied.");
assert.equal(issueOnlyParsed.patternAssessments.length, 1);

const unknownEvidenceReferencePayload = structuredClone(payload);
unknownEvidenceReferencePayload.patternAssessments[0].associations[0].evidenceRef = "EV_P999_DESCRIPTION";
let unknownEvidenceReferenceError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(unknownEvidenceReferencePayload) }] } }
    }, corpus);
}
catch (error) { unknownEvidenceReferenceError = error; }
assert.equal(unknownEvidenceReferenceError.code, "INVALID_EVIDENCE_REFERENCE",
    "The parser rejects evidence references that are not present in the application-owned catalogue.");
const unknownEvidenceRecovery = buildIssueInterventionRecoveryRequest(request, unknownEvidenceReferenceError);
assert.match(unknownEvidenceRecovery.messages.at(-1).content, /unknown or out-of-scope evidenceRef/i);
assert.match(unknownEvidenceRecovery.messages.at(-1).content, /Allowed references for this pattern/);

const crossPatternEvidenceReferencePayload = structuredClone(payload);
const secondPatternForEvidence = { ...corpus[0], patternId: "pattern-cross-evidence", description: "A different pattern description." };
crossPatternEvidenceReferencePayload.patternAssessments[0].associations[0].evidenceRef = buildEvidenceReference(2, "description");
let crossPatternEvidenceReferenceError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(crossPatternEvidenceReferencePayload) }] } }
    }, [corpus[0], secondPatternForEvidence]);
}
catch (error) { crossPatternEvidenceReferenceError = error; }
assert.equal(crossPatternEvidenceReferenceError.code, "INVALID_EVIDENCE_REFERENCE",
    "An evidence reference from another pattern must not be accepted, even when it exists in the same request catalogue.");

const evidenceCatalogue = buildEvidenceReferenceCatalogue(corpus);
const resolvedDescription = evidenceCatalogue.get(buildEvidenceReference(1, "description"));
assert.equal(resolvedDescription.text, corpus[0].description);
assert.equal(parsed.issues[0].patternAssociations[0].evidenceExcerpt, corpus[0].description,
    "The application resolves the reference to the exact original source text before persistence mapping.");

// An association cannot reference issue 1 when the same response returned no issues.
// The recovery prompt must explain the dependency and must not infer issue numbers
// from the number of source patterns.
const orphanedAssociationPayload = {
    summary: "No underlying issue was identified, but an association was emitted incorrectly.",
    issues: [],
    patternAssessments: [{
        patternNumber: 1,
        assessmentRationale: "The model returned an unsupported association.",
        associations: [{
            issueNumber: 1,
            role: "DIRECT_SUPPORT",
            rationale: "This association has no corresponding issue object.",
            evidenceRef: buildEvidenceReference(1, "description")
        }]
    }]
};
let orphanedAssociationError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(orphanedAssociationPayload) }] } }
    }, corpus);
}
catch (error) { orphanedAssociationError = error; }
assert.equal(orphanedAssociationError.code, "INVALID_PATTERN_ASSOCIATION");
assert.deepEqual(orphanedAssociationError.details.allowedIssueNumbers, []);
const orphanedAssociationRecovery = buildIssueInterventionRecoveryRequest(request, orphanedAssociationError);
const orphanedAssociationCorrection = orphanedAssociationRecovery.messages.at(-1).content;
assert.match(orphanedAssociationCorrection, /empty issues array/i);
assert.match(orphanedAssociationCorrection, /ALL pattern assessment associations MUST be empty arrays/i);
assert.match(orphanedAssociationCorrection, /one-based positions in that same issues array/i);
assert.match(orphanedAssociationCorrection, /Do NOT derive issueNumber values from the number of input patterns/i);
assert.doesNotMatch(orphanedAssociationCorrection, /valid issueNumber range is 1 to 1/i,
    "Recovery must not mistake the input pattern count for the available issue-number range.");
console.log("PASS: orphaned issue associations are rejected and recovery explains that issueNumber references the same response's issues array.");
console.log("PASS: issue identification can complete without coupling unassigned-pattern accounting to its response.");

const inconsistentAccountingPayload = structuredClone(payload);
inconsistentAccountingPayload.patternOutcomes[0].outcome = "no_issue_identified";
let inconsistentAccountingError;
try {
    parseIssueInterventionResponse({ response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(inconsistentAccountingPayload) }] } } }, corpus);
}
catch (error) { inconsistentAccountingError = error; }
assert.equal(inconsistentAccountingError.code, "INCONSISTENT_PATTERN_ACCOUNTING");
const inconsistentAccountingRecovery = buildIssueInterventionRecoveryRequest(request, inconsistentAccountingError);
assert.match(inconsistentAccountingRecovery.messages.at(-1).content, /patternAssessments/);
assert.match(inconsistentAccountingRecovery.messages.at(-1).content, /DIRECT_SUPPORT association/);
assert.doesNotMatch(inconsistentAccountingRecovery.messages.at(-1).content, /patternOutcomes/);

const duplicateWithinIssuePayload = structuredClone(payload);
duplicateWithinIssuePayload.patternAssessments[0].associations.push({
    ...duplicateWithinIssuePayload.patternAssessments[0].associations[0],
    rationale: "The recommendation separately proposes creating distinct origin and destination properties for the same underlying issue.",
    evidenceRef: buildEvidenceReference(1, "recommendation")
});
let duplicateWithinIssueError;
try {
    parseIssueInterventionResponse({ response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(duplicateWithinIssuePayload) }] } } }, corpus);
}
catch (error) { duplicateWithinIssueError = error; }
assert.equal(duplicateWithinIssueError.code, "DUPLICATE_PATTERN_ASSOCIATION");
assert.deepEqual(duplicateWithinIssueError.details, { patternNumber: 1, issueNumber: 1 });
const duplicateAssociationRecovery = buildIssueInterventionRecoveryRequest(request, duplicateWithinIssueError);
const duplicateAssociationCorrection = duplicateAssociationRecovery.messages.at(-1).content;
assert.match(duplicateAssociationCorrection, /issueNumber 1 in pattern assessment 1/i);
assert.match(duplicateAssociationCorrection, /may appear at most once within a patternAssessment/i);
assert.match(duplicateAssociationCorrection, /combine their significance in one rationale/i);
assert.match(duplicateAssociationCorrection, /choose one evidenceRef/i);
const duplicateOutcomePayload = structuredClone(payload);
duplicateOutcomePayload.patternOutcomes.push({ ...duplicateOutcomePayload.patternOutcomes[0] });
let duplicateOutcomeError;
try {
    parseIssueInterventionResponse({ response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(duplicateOutcomePayload) }] } } }, corpus);
}
catch (error) { duplicateOutcomeError = error; }
assert.equal(duplicateOutcomeError.code, "INCOMPLETE_PATTERN_ACCOUNTING");
assert.deepEqual(duplicateOutcomeError.details.duplicatePatternNumbers, [1]);
console.log("PASS: synthesis rejects inconsistent, duplicate and incomplete pattern accounting rather than silently deduplicating it.");

const missingInterventionDescriptionPayload = structuredClone(payload);
delete missingInterventionDescriptionPayload.issues[0].interventions[0].description;
let missingInterventionDescriptionError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(missingInterventionDescriptionPayload) }] } }
    }, corpus);
}
catch (error) { missingInterventionDescriptionError = error; }
assert.equal(missingInterventionDescriptionError.code, "INVALID_ISSUE_INTERVENTION_FIELDS");
assert.equal(missingInterventionDescriptionError.details.issueIndex, 0);
assert.equal(missingInterventionDescriptionError.details.interventionIndex, 0);
assert.equal(missingInterventionDescriptionError.details.missingField, "description");
const missingDescriptionRecovery = buildIssueInterventionRecoveryRequest(request, missingInterventionDescriptionError);
const missingDescriptionCorrection = missingDescriptionRecovery.messages.at(-1).content;
assert.match(missingDescriptionCorrection, /underlying issue 1, intervention 1/);
assert.match(missingDescriptionCorrection, /non-empty title and a non-empty description/);
assert.match(missingDescriptionCorrection, /one concise sentence/);
assert.match(missingDescriptionCorrection, /application assigns them/);
assert.match(missingDescriptionCorrection, /patternAssessments/);
assert.match(missingDescriptionCorrection, /complete patternAssessments array/);
assert.equal(missingDescriptionRecovery.analysisMetadata.recoveryReason, "INVALID_ISSUE_INTERVENTION_FIELDS");
console.log("PASS: missing intervention descriptions produce a targeted recoverable validation error.");
const secondPattern = { ...corpus[0], patternId: "pattern_second", description: "A second, separately worded endpoint observation.", sourceFindingIds: ["source-finding-3"] };
const numberedPatternParse = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({
        summary: "Two numbered patterns support the issue.",
        issues: [{ ...payload.issues[0] }],
        patternAssessments: [
            { patternNumber: 1, assessmentRationale: "The first pattern supports the issue.", associations: [{ issueNumber: 1, role: "DIRECT_SUPPORT", rationale: "This description states the missing endpoint roles.", evidenceRef: buildEvidenceReference(1, "description") }] },
            { patternNumber: 2, assessmentRationale: "The second pattern independently supports the issue.", associations: [{ issueNumber: 1, role: "DIRECT_SUPPORT", rationale: "This description independently records the missing endpoint distinction.", evidenceRef: buildEvidenceReference(2, "description") }] }
        ],
        patternOutcomes: [
            { patternNumber: 1, outcome: "assigned_to_issue", rationale: "Supports the combined issue." },
            { patternNumber: 2, outcome: "assigned_to_issue", rationale: "Supports the combined issue." }
        ]
    }) }] } }
}, [corpus[0], secondPattern]);
assert.deepEqual(numberedPatternParse.issues[0].sourcePatternIds, [corpus[0].patternId, secondPattern.patternId].sort(),
    "The application maps each one-based pattern number to the correct persistent ID through typed pattern associations.");
assert.throws(() => parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({
        summary: "Persistent IDs are not accepted from the model.",
        issues: [{ ...payload.issues[0], sourcePatternIds: [corpus[0].patternId] }],
        patternAssessments: [{ patternNumber: 1, assessmentRationale: "No valid association is supplied.", associations: [] }]
    }) }] } }
}, corpus), /DIRECT_SUPPORT association/);
let emptyInterventionsError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({
            ...payload,
            issues: [{ ...payload.issues[0], interventions: [] }]
        }) }] } }
    }, corpus);
}
catch (error) { emptyInterventionsError = error; }
assert.match(emptyInterventionsError.message, /must contain one to four interventions/);
assert.equal(emptyInterventionsError.code, "INVALID_ISSUE_INTERVENTIONS");
assert.equal(emptyInterventionsError.details.issueIndex, 0);
let invalidReferenceError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({
            ...payload,
            patternAssessments: [{ ...payload.patternAssessments[0], patternNumber: 99 }]
        }) }] } }
    }, corpus);
}
catch (error) { invalidReferenceError = error; }
assert.equal(invalidReferenceError.code, "INCOMPLETE_PATTERN_ASSESSMENTS");
assert.deepEqual(invalidReferenceError.details.invalidPatternNumbers, [99]);
let emptyReferenceError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify({
            ...payload,
            patternAssessments: [{ ...payload.patternAssessments[0], associations: [] }]
        }) }] } }
    }, corpus);
}
catch (error) { emptyReferenceError = error; }
assert.equal(emptyReferenceError.code, "ISSUE_WITHOUT_DIRECT_SUPPORT");

console.log("PASS: synthesis response validation classifies missing and invented source-pattern associations as recoverable provenance errors.");
console.log("PASS: synthesis response validation rejects invented source-pattern associations.");

const synthesis = createIssueInterventionSynthesis({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: rows,
    patternCorpus: corpus,
    synthesisPayload: parsed,
    modelConfig,
    requestMetadata: {
        thinkingMode: "disabled",
        batchCount: 2,
        synthesisCallCount: 3,
        reconciliationLevels: 1,
        totalInputCharacters: 44000,
        totalPromptTokens: 12000,
        totalOutputTokens: 1800,
        stageMetrics: [
            { stage: "finding_batch", stageLabel: "Finding batch 1 of 2", inputCharacters: 21000, outputTokens: 600 },
            { stage: "finding_batch", stageLabel: "Finding batch 2 of 2", inputCharacters: 21000, outputTokens: 500 },
            { stage: "reconciliation", stageLabel: "Final issue reconciliation", inputCharacters: 2000, outputTokens: 700 }
        ]
    },
    analysisExecutions: [
        { request: { requestBodyText: "batch request 1" }, response: { raw: { response: { body: { text: "batch response 1" } } } } },
        { request: { requestBodyText: "batch request 2" }, response: { raw: { response: { body: { text: "batch response 2" } } } } },
        { request: { requestBodyText: "reconciliation request" }, response: { raw: { response: { body: { text: "reconciliation response" } } } } }
    ],
    createdAt: "2026-12-03T21:00:00.000Z"
});
assert.equal(synthesis.issues.length, 1);
assert.equal(synthesis.issues[0].sourceFindingCount, 2);
assert.deepEqual(synthesis.issues[0].sourceFindingIds, ["source-finding-1", "source-finding-2"]);
assert.equal(synthesis.interventions.length, 1);
assert.equal(synthesis.issues[0].interventions[0].interventionId, synthesis.interventions[0].interventionId);
assert.equal(synthesis.inputBatchCount, 2);
assert.equal(synthesis.synthesisCallCount, 3);
assert.equal(synthesis.reconciliationLevels, 1);
assert.deepEqual(JSON.parse(synthesis.stageMetricsJson).map(stage => stage.stage), ["finding_batch", "finding_batch", "reconciliation"]);
assert.deepEqual(JSON.parse(synthesis.stageEvidenceJson).map(stage => stage.requestText), ["batch request 1", "batch request 2", "reconciliation request"]);
console.log("PASS: synthesis records retain source finding provenance, shared interventions and complete per-stage provenance.");

const findingsModel = {
    findings: [{
        id: "finding:endpoint-roles",
        category: "structural",
        instances: [
            { findingId: "source-finding-1", executionId: "exec-1" },
            { findingId: "source-finding-2", executionId: "exec-2" }
        ]
    }]
};
const layer = buildIssueInterventionLayerModel([{
    synthesis: { synthesisId: synthesis.synthesisId, summary: synthesis.summary },
    underlyingIssue: {
        underlyingIssueId: synthesis.issues[0].underlyingIssueId,
        title: synthesis.issues[0].title,
        description: synthesis.issues[0].description,
        categoriesJson: JSON.stringify(synthesis.issues[0].categories)
    },
    intervention: synthesis.interventions[0],
    sourceFindingIds: synthesis.issues[0].sourceFindingIds,
    patternOutcomes: synthesis.patternOutcomes.map(item => ({
        ...item,
        sourceFindingIdsJson: JSON.stringify(item.sourceFindingIds),
        sourceExecutionIdsJson: JSON.stringify(item.sourceExecutionIds)
    }))
}], findingsModel);
assert.equal(layer.issueGroups.length, 1);
assert.equal(layer.issueGroups[0].findingCount, 2);
assert.equal(layer.issueGroups[0].executionCount, 2);
assert.equal(layer.issueGroups[0].interventions.length, 1);
assert.deepEqual(layer.issueLinks, [{
    id: `finding:endpoint-roles->${synthesis.issues[0].underlyingIssueId}`,
    sourceId: "finding:endpoint-roles",
    targetId: synthesis.issues[0].underlyingIssueId,
    count: 2
}]);
assert.equal(layer.issueInterventionLinks.length, 1);
assert.equal(layer.patternOutcomeGroups.length, 4, "All synthesis outcomes remain visible, including zero-count categories.");
assert.equal(layer.patternOutcomeGroups.find(item => item.outcome === "assigned_to_issue").patternCount, 1);
assert.equal(layer.patternOutcomeGroups.find(item => item.outcome === "assigned_to_issue").findingCount, 2);
assert.equal(layer.patternOutcomeGroups.find(item => item.outcome === "assigned_to_issue").records[0].patternTitle, corpus[0].title);
assert.match(layer.patternOutcomeGroups.find(item => item.outcome === "assigned_to_issue").records[0].rationale, /directly identifies/);
assert.deepEqual(layer.patternOutcomeLinks, [{ id: "finding:endpoint-roles->pattern-outcome:assigned_to_issue", sourceId: "finding:endpoint-roles", targetId: "pattern-outcome:assigned_to_issue", count: 2 }]);
console.log("PASS: fourth-layer view model aggregates explicit pattern accounting and links it to the original finding nodes.");

const recovery = buildIssueInterventionRecoveryRequest(request, { code: "INVALID_ISSUE_INTERVENTION_JSON" });
assert.equal(recovery.modelConfig.providerRequest.think, false);
assert.equal(recovery.analysisMetadata.recoveryAttempt, 1);
assert.match(recovery.messages.at(-1).content, /do NOT return patternOutcomes/i);
assert.match(recovery.messages.at(-1).content, /unassigned-pattern classification is handled separately/);
assert.equal(request.messages.length, 2, "Recovery must not mutate the original request.");
assert.equal(recovery.messages.length, 3);
const repeatLimitRecovery = buildIssueInterventionRecoveryRequest(request, { code: "OLLAMA_TOKEN_REPEAT_LIMIT" });
assert.equal(repeatLimitRecovery.modelConfig.parameters.repeat_penalty, 1.2);
assert.equal(repeatLimitRecovery.modelConfig.parameters.repeat_last_n, 64);
assert.equal(repeatLimitRecovery.modelConfig.parameters.temperature, 0.2);
assert.equal(repeatLimitRecovery.modelConfig.parameters.top_k, 50);
assert.equal(repeatLimitRecovery.modelConfig.parameters.num_predict, undefined, "A repeat-loop retry must not mistake the failure for output truncation.");
assert.equal(repeatLimitRecovery.analysisMetadata.recoveryReason, "OLLAMA_TOKEN_REPEAT_LIMIT");
assert.match(repeatLimitRecovery.messages.at(-1).content, /repeated-token loop/);
assert.equal(request.modelConfig.parameters.repeat_penalty, 1.1, "The original request must remain unchanged.");
const interventionRecovery = buildIssueInterventionRecoveryRequest(request, {
    code: "INVALID_ISSUE_INTERVENTIONS",
    details: { issueIndex: 0, interventionCount: 0 }
});
const interventionCorrection = interventionRecovery.messages.at(-1).content;
assert.match(interventionCorrection, /underlying issue 1/);
assert.match(interventionCorrection, /between one and four intervention objects/);
assert.match(interventionCorrection, /monitor/);
assert.match(interventionCorrection, /no_change/);
assert.match(interventionCorrection, /patternAssessments/);
assert.match(interventionCorrection, /evidenceRef/);
assert.equal(interventionRecovery.analysisMetadata.recoveryReason, "INVALID_ISSUE_INTERVENTIONS");

const malformedJsonExecution = {
    response: {
        normalised: {
            generatedContent: [{ channel: "final", contentType: "text", content: '{"summary":"broken","issues":[{"title":"x"' }],
            outcome: { finishReason: "length" },
            performance: { tokenUsage: { outputTokens: 2048 } }
        }
    }
};
let malformedJsonError;
try {
    parseIssueInterventionResponse(malformedJsonExecution, corpus);
}
catch (error) { malformedJsonError = error; }
assert.equal(malformedJsonError.code, "INVALID_ISSUE_INTERVENTION_JSON");
assert.equal(malformedJsonError.details.finishReason, "length");
assert.equal(malformedJsonError.details.outputTokens, 2048);
assert.ok(malformedJsonError.details.errorPosition > 0);
assert.ok(malformedJsonError.details.responseExcerpt.length > 0);
const syntaxRepair = buildIssueInterventionJsonRepairRequest(interventionRecovery, malformedJsonExecution, malformedJsonError);
assert.equal(syntaxRepair.modelConfig.providerRequest.think, false);
assert.equal(syntaxRepair.modelConfig.parameters.num_predict, 4096, "A length-finished malformed response raises the repair output allowance.");
assert.equal(syntaxRepair.analysisMetadata.recoveryAttempt, 2);
assert.equal(syntaxRepair.analysisMetadata.recoveryStrategy, "json_repair");
assert.equal(syntaxRepair.messages.at(-2).role, "assistant");
assert.equal(syntaxRepair.messages.at(-2).content, malformedJsonExecution.response.normalised.generatedContent[0].content);
assert.match(syntaxRepair.messages.at(-1).content, /syntactically invalid JSON/);
assert.match(syntaxRepair.messages.at(-1).content, /patternAssessments/);
assert.equal(interventionRecovery.messages.length, 3, "The syntax-repair builder must not mutate the first recovery request.");
console.log("PASS: malformed synthesis JSON includes parse diagnostics and can be repaired with a bounded second recovery request.");

const extraPattern = { ...corpus[0], patternId: "pattern_extra", category: "interpretive", sourceFindingIds: ["source-finding-3"] };
const reconciliationPatterns = [corpus[0], extraPattern];
const reconciliationCandidates = [
    { candidateId: "candidate-batch-a-issue-1", title: "Endpoint role ambiguity", description: "Origin and destination are conflated.", categories: ["structural"], sourcePatternIds: [corpus[0].patternId], interventions: payload.issues[0].interventions },
    { candidateId: "candidate-batch-b-issue-1", title: "Location property role ambiguity", description: "The property does not identify its endpoint role.", categories: ["interpretive"], sourcePatternIds: [extraPattern.patternId], interventions: payload.issues[0].interventions }
];
const consolidationRequest = buildIssueInterventionConsolidationRequest({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    candidateIssues: reconciliationCandidates,
    patternCorpus: reconciliationPatterns,
    modelConfig
});
assert.equal(ISSUE_INTERVENTION_CONSOLIDATION_JSON_SCHEMA.properties.issues.items.properties.sourceCandidateNumbers.items.type, "integer");
assert.equal(consolidationRequest.jsonSchema.properties.issues.minItems, 1,
    "Reconciliation must not be allowed to return a successful empty issue list.");
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.sourceCandidateNumbers.items.type, "integer");
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.sourceCandidateNumbers.items.maximum, 2,
    "Candidate references are one-based numbers constrained to the supplied candidate list.");
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.interventions.minItems, 1,
    "The reconciliation schema must also require at least one intervention per underlying issue.");
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.interventions.maxItems, 4);
assert.ok(consolidationRequest.jsonSchema.properties.issues.items.properties.sourceCandidateNumbers);
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.sourceCandidateIds, undefined);
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.categories, undefined,
    "Reconciliation must not ask the LLM to regenerate categories; they are derived from original source patterns.");
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.sourcePatternIds, undefined);
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.issueKey, undefined);
assert.equal(consolidationRequest.jsonSchema.properties.issues.items.properties.interventions.items.properties.interventionKey, undefined);
assert.doesNotMatch(consolidationRequest.messages[1].content, /interventionKey|issueKey/,
    "Application-generated identifiers must not be sent as part of the reconciliation input.");
assert.match(consolidationRequest.messages[1].content, /"candidateNumber":1/);
assert.match(consolidationRequest.messages[1].content, /"candidateNumber":2/);
assert.doesNotMatch(consolidationRequest.messages[1].content, /candidate-batch-a-issue-1|candidate-batch-b-issue-1/);
assert.doesNotMatch(consolidationRequest.messages[1].content, new RegExp(corpus[0].patternId));
assert.equal(consolidationRequest.candidateIssues.length, 2, "The original candidate-to-pattern mappings remain in application memory, outside the model prompt.");

const consolidatedPayload = {
    summary: "Both provisional issues describe the same underlying endpoint-role problem.",
    issues: [{
        title: "Journey endpoint roles are not explicit",
        description: "The interpretation framework does not reliably distinguish origin from destination.",
        sourceCandidateNumbers: [1, 2],
        interventions: payload.issues[0].interventions
    }]
};
const consolidated = parseIssueInterventionResponse({
    response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(consolidatedPayload) }] } }
}, reconciliationPatterns, { candidateIssues: reconciliationCandidates });
assert.deepEqual(consolidated.issues[0].sourcePatternIds.sort(), reconciliationPatterns.map(pattern => pattern.patternId).sort());
assert.deepEqual(consolidated.issues[0].categories, ["interpretive", "structural"],
    "Reconciled issue categories are derived from the union of categories on all linked source patterns.");
assert.equal(consolidated.issues[0].sourceCandidateNumbers, undefined, "The normalised payload stores original pattern IDs, not candidate positions.");
assert.throws(() => parseIssueInterventionResponse(
    {
        response: {
            normalised: {
                generatedContent: [{
                    channel: "final",
                    contentType: "text",
                    content: JSON.stringify({
                        ...consolidatedPayload,
                        issues: [{ ...consolidatedPayload.issues[0], sourceCandidateNumbers: [99] }]
                    })
                }]
            }
        }
    },
    reconciliationPatterns,
    { candidateIssues: reconciliationCandidates }
), /unknown or empty sourceCandidateNumbers/);

const omittedCandidatePayload = {
    ...consolidatedPayload,
    issues: [{ ...consolidatedPayload.issues[0], sourceCandidateNumbers: [1] }]
};
let omittedCandidateError;
try {
    parseIssueInterventionResponse({
        response: { normalised: { generatedContent: [{ channel: "final", contentType: "text", content: JSON.stringify(omittedCandidatePayload) }] } }
    }, reconciliationPatterns, { candidateIssues: reconciliationCandidates });
}
catch (error) { omittedCandidateError = error; }
assert.equal(omittedCandidateError.code, "INCOMPLETE_ISSUE_INTERVENTION_COVERAGE");
assert.deepEqual(omittedCandidateError.details.missingCandidateNumbers, [2]);
const omittedCandidateRecovery = buildIssueInterventionRecoveryRequest(consolidationRequest, omittedCandidateError);
assert.match(omittedCandidateRecovery.messages.at(-1).content, /preserve all input candidates/);
assert.match(omittedCandidateRecovery.messages.at(-1).content, /Missing candidate numbers: 2/);
console.log("PASS: reconciliation rejects dropped candidate issues and requests explicit coverage of every candidate.");
console.log("PASS: reconciliation uses numeric candidate references, resolves provenance deterministically and derives issue categories from linked patterns.");

const provenanceRecovery = buildIssueInterventionRecoveryRequest(consolidationRequest, {
    code: "INVALID_ISSUE_INTERVENTION_REFERENCES",
    details: { issueIndex: 0 }
});
const provenanceCorrection = provenanceRecovery.messages.at(-1).content;
assert.match(provenanceCorrection, /sourceCandidateNumbers/);
assert.match(provenanceCorrection, /one-based candidateNumber/);
assert.match(provenanceCorrection, /Allowed candidate numbers.*1, 2/);
assert.match(provenanceCorrection, /Do NOT return candidateId/);
assert.equal(provenanceRecovery.analysisMetadata.recoveryReason, "INVALID_ISSUE_INTERVENTION_REFERENCES");
const reconciliationInterventionRecovery = buildIssueInterventionRecoveryRequest(consolidationRequest, {
    code: "INVALID_ISSUE_INTERVENTIONS",
    details: { issueIndex: 0, interventionCount: 0 }
});
const reconciliationInterventionCorrection = reconciliationInterventionRecovery.messages.at(-1).content;
assert.match(reconciliationInterventionCorrection, /underlying issue 1/);
assert.match(reconciliationInterventionCorrection, /between one and four intervention objects/);
assert.match(reconciliationInterventionCorrection, /sourceCandidateNumbers/);
assert.match(reconciliationInterventionCorrection, /supplied candidateNumber positions: 1, 2/);
assert.doesNotMatch(reconciliationInterventionCorrection, /sourcePatternIds/);
assert.equal(reconciliationInterventionRecovery.analysisMetadata.recoveryReason, "INVALID_ISSUE_INTERVENTIONS");
console.log("PASS: reconciliation recovery repairs missing interventions while preserving candidate provenance.");
console.log("PASS: reconciliation recovery lists bounded candidate numbers and keeps application-side IDs out of the LLM contract.");

assert.throws(() => buildFindingPatternCorpus(null), /must be an array/);
assert.throws(() => buildIssueInterventionAnalysisRequest({ schemaId: "", executionRows: rows, modelConfig }), /schemaId is required/);
console.log("PASS: issue synthesis request inputs are validated.");


// Multiple underlying issues can share one intervention, and a deliberate
// regroup creates a new immutable synthesis record rather than reusing an old ID.
const sharedIntervention = payload.issues[0].interventions[0];
const multipleIssuePayload = {
    summary: "Two related but distinct issues can share one practical response.",
    patternOutcomes: parsed.patternOutcomes,
    issues: [
        { ...parsed.issues[0], issueKey: "endpoint-role-definition", title: "Endpoint roles are not defined", interventions: [sharedIntervention] },
        { ...parsed.issues[0], issueKey: "endpoint-property-shape", title: "Endpoint property shape is ambiguous", interventions: [sharedIntervention] }
    ]
};
const multiSynthesis = createIssueInterventionSynthesis({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: rows,
    patternCorpus: corpus,
    synthesisPayload: multipleIssuePayload,
    modelConfig,
    createdAt: "2026-12-03T21:10:00.000Z"
});
assert.equal(multiSynthesis.issues.length, 2);
assert.equal(multiSynthesis.interventions.length, 1, "Equivalent interventions are represented once and can be shared by multiple issues.");
assert.equal(multiSynthesis.issues[0].interventions[0].interventionId, multiSynthesis.issues[1].interventions[0].interventionId);
const noIssueSynthesis = createIssueInterventionSynthesis({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: rows,
    patternCorpus: corpus,
    synthesisPayload: emptyIssueParsed,
    modelConfig,
    createdAt: "2026-12-03T21:10:30.000Z"
});
assert.deepEqual(noIssueSynthesis.issues, []);
assert.equal(noIssueSynthesis.patternOutcomes.length, 1);
assert.equal(noIssueSynthesis.patternOutcomeCounts.no_issue_identified.patternCount, 1);
assert.equal(noIssueSynthesis.patternOutcomeCounts.no_issue_identified.findingCount, 2);
const noIssueLayer = buildIssueInterventionLayerModel([{
    synthesis: { synthesisId: noIssueSynthesis.synthesisId, summary: noIssueSynthesis.summary },
    underlyingIssue: null,
    intervention: null,
    sourceFindingIds: [],
    patternOutcomes: noIssueSynthesis.patternOutcomes.map(item => ({
        ...item,
        sourceFindingIdsJson: JSON.stringify(item.sourceFindingIds),
        sourceExecutionIdsJson: JSON.stringify(item.sourceExecutionIds)
    }))
}], findingsModel);
assert.equal(noIssueLayer.issueGroups.length, 0);
assert.equal(noIssueLayer.patternOutcomeGroups.length, 4);
assert.equal(noIssueLayer.patternOutcomeGroups.find(item => item.outcome === "no_issue_identified").findingCount, 2);
assert.equal(noIssueLayer.patternOutcomeLinks[0].targetId, "pattern-outcome:no_issue_identified");
assert.equal(noIssueLayer.totals.underlyingIssueCount, 0);
console.log("PASS: zero-issue synthesis remains visible through complete finding accounting.");
assert.throws(() => createIssueInterventionSynthesis({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: rows,
    patternCorpus: [
        { ...corpus[0], patternId: "pattern-a" },
        { ...corpus[0], patternId: "pattern-b" }
    ],
    synthesisPayload: {
        summary: "Invalid duplicate source finding coverage.",
        issues: [],
        patternOutcomes: [
            { patternId: "pattern-a", outcome: "no_issue_identified", rationale: "No issue in pattern A." },
            { patternId: "pattern-b", outcome: "no_issue_identified", rationale: "No issue in pattern B." }
        ]
    },
    modelConfig
}), /belongs to more than one input finding pattern/);
assert.throws(() => createIssueInterventionSynthesis({
    schemaId: "schema-v2", executionRows: rows, patternCorpus: corpus,
    synthesisPayload: { summary: "missing accounting", issues: [] }, modelConfig
}), /without complete pattern accounting/);
const laterSynthesis = createIssueInterventionSynthesis({
    schemaId: "schema-v2",
    schemaName: "Journey",
    schemaVersion: 2,
    executionRows: rows,
    patternCorpus: corpus,
    synthesisPayload: parsed,
    modelConfig,
    createdAt: "2026-12-03T21:11:00.000Z"
});
assert.notEqual(laterSynthesis.synthesisId, synthesis.synthesisId, "A deliberate regroup creates a new immutable synthesis identity.");
console.log("PASS: shared interventions can link to multiple underlying issues, and regrouping is append-only.");
