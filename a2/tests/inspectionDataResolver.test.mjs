import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { buildObservedOutcomeModel } from "../js/analysis/analysisModel.js";
import { createSankeyEntitySelection } from "../js/analysis/sankeyInteraction.js";
import {
    resolveInspectionEntity,
    resolveSchemaReferencePath
} from "../js/analysis/inspection/inspectionDataResolver.js";

const schemaUrl = new URL("../js/assets/schemas/journey-interpreter.v2.schema.json", import.meta.url);
const schema = JSON.parse(await readFile(fileURLToPath(schemaUrl), "utf8"));
const executionRows = [
    {
        executionId: "inspection-execution-1",
        startedAt: "2026-12-04T10:00:00.000Z",
        question: "Navigate to Banbury",
        normalisedResultJson: JSON.stringify({
            locationName: {
                value: "Banbury",
                confidence: 0.94,
                status: "resolved",
                clarificationRequired: false,
                clarification: null
            }
        }),
        validationFindings: []
    },
    {
        executionId: "inspection-execution-2",
        startedAt: "2026-12-04T11:00:00.000Z",
        question: "Find the station",
        normalisedResultJson: JSON.stringify({
            locationName: {
                value: "Station",
                confidence: 0.72,
                status: "inferred",
                clarificationRequired: false,
                clarification: null
            }
        }),
        validationFindings: []
    }
];

const observedModel = buildObservedOutcomeModel(schema, executionRows, {
    locationName: "The name, address or geographical description of the location relevant to the user's question."
});
const context = {
    observedModel,
    findingsModel: { findings: [], findingLinks: [] },
    issueInterventionModel: { issueGroups: [], patternOutcomeGroups: [], issueLinks: [], patternOutcomeLinks: [] },
    schemaDefinition: schema,
    semanticDescriptions: {
        locationName: "The name, address or geographical description of the location relevant to the user's question."
    },
    executionRows,
    issueSynthesisRows: []
};

const valueLeaf = observedModel.leaves.find(item => item.id === "property:locationName.value");
assert.ok(valueLeaf, "Expected the locationName.value schema member to exist in the observed model.");
const valueInspection = resolveInspectionEntity(
    createSankeyEntitySelection("schemaProperty", valueLeaf.id, { selectionKind: "node" }),
    context
);
assert.equal(valueInspection.entity.propertyPath, "locationName.value");
assert.equal(valueInspection.entity.required, true);
assert.equal(valueInspection.entity.semanticDescription, context.semanticDescriptions.locationName);
assert.equal(valueInspection.schema.highlightedPointer, "#/definitions/InterpretationProperty/members/value");
assert.equal(valueInspection.schema.selectedDefinition.description, "The value extracted or interpreted from the user's input. Use null when no value can be established.");
assert.equal(valueInspection.metrics.executionCount, 2);
assert.equal(valueInspection.metrics.valueCount, 2);
assert.deepEqual(valueInspection.observations.map(item => item.value), ["Banbury", "Station"]);
console.log("PASS: schema-property resolver follows the reusable $ref and resolves per-execution property values.");

const propertyGroup = observedModel.groups.find(item => item.id === "group:locationName");
const groupInspection = resolveInspectionEntity(
    createSankeyEntitySelection("schemaPropertyGroup", propertyGroup.id, { selectionKind: "group" }),
    context
);
assert.equal(groupInspection.entity.propertyName, "locationName");
assert.equal(groupInspection.schema.highlightedPointer, "#/objects/LocationAndTime/members/locationName");
assert.equal(groupInspection.observations.length, 2);
assert.ok(groupInspection.relationships.observedOutcomes.length > 0);
console.log("PASS: schema-property group resolver targets the original property declaration and its observations.");

const refResult = resolveSchemaReferencePath(schema, "#/definitions/InterpretationProperty");
assert.equal(refResult.pointer, "#/definitions/InterpretationProperty");
assert.equal(refResult.value.type, "object");
assert.equal(refResult.referenceChain.length, 1);
assert.throws(
    () => resolveSchemaReferencePath(schema, "#/definitions/does-not-exist"),
    /could not be resolved/
);
console.log("PASS: local schema-reference resolution retains source JSON pointer paths and rejects missing references.");

assert.throws(() => createSankeyEntitySelection("", "id"), /entity type/);
assert.throws(() => createSankeyEntitySelection("schemaProperty", ""), /entity ID/);
assert.deepEqual(
    createSankeyEntitySelection("schemaProperty", "property:x", { selectionKind: "node" }),
    { entityType: "schemaProperty", entityId: "property:x", selectionKind: "node" }
);
console.log("PASS: semantic Sankey selection contract validates identity and preserves selection context.");

const persistenceFirstInspectionContext = {
    ...context,
    findingsModel: {
        findings: [{ id: "finding:persisted", label: "Source finding", instances: [{ findingId: "source-finding-pf", executionId: "execution-pf" }] }],
        findingLinks: []
    },
    issueInterventionModel: {
        analysisRun: { analysisRunId: "analysis-run-pf" },
        groupingRun: { groupingRunId: "grouping-run-pf" },
        groupingResult: { groupingResultId: "grouping-result-pf" },
        issueGroups: [{
            id: "issue-group-pf", entityType: "issueGroup", label: "Singleton · Candidate A", description: "",
            candidateCount: 1, findingCount: 1, executionCount: 1,
            categories: ["structural"], sourceFindingIds: ["source-finding-pf"], sourceExecutionIds: ["execution-pf"],
            members: [{
                membership: { groupMembershipId: "membership-pf", membershipRole: "SINGLETON" },
                candidate: { candidateId: "candidate-pf", candidateRef: "CAND001", title: "Candidate A", description: "Candidate description." },
                categoryAssignments: [],
                patternAssociations: [{
                    id: "association-pf",
                    candidatePatternAssociationId: "association-pf",
                    findingPatternSnapshotId: "pattern-snapshot-pf",
                    patternTitle: "Source pattern",
                    associationRole: "DIRECT_SUPPORT",
                    evidenceField: "EV_P001_TITLE",
                    evidenceExcerpt: "Source excerpt"
                }],
                sourceOccurrences: [{ findingId: "source-finding-pf", executionId: "execution-pf" }]
            }],
            interventions: [{
                id: "proposal-pf", interventionProposalId: "proposal-pf", entityType: "interventionProposal",
                candidateId: "candidate-pf", title: "Add origin property", description: "Define origin independently.",
                targetAssetType: "schema", disposition: "change", priority: "high", confidence: 0.9
            }]
        }],
        issueLinks: [{ id: "finding:persisted->issue-group-pf", sourceId: "finding:persisted", targetId: "issue-group-pf", count: 1, relationshipType: "findingIssueGroup" }],
        patternOutcomeGroups: [],
        patternOutcomeLinks: [],
        validationFailureEvents: [{
            id: "attempt-validation-pf",
            validationFailureEventId: "attempt-validation-pf",
            validationFailureCode: "INVALID_EVIDENCE_REFERENCE",
            validationFailureSummary: "Unknown evidence reference.",
            stage: "pattern_association",
            candidateIds: ["candidate-pf"],
            candidateRefs: ["CAND001"],
            patternRefs: ["PAT001"],
            patternSnapshotIds: ["pattern-snapshot-pf"],
            evidenceRefs: ["title"],
            candidates: [{ candidateId: "candidate-pf", candidateRef: "CAND001", title: "Candidate A", description: "Candidate description." }],
            patternSnapshots: [{ findingPatternSnapshotId: "pattern-snapshot-pf", title: "Source pattern", sourceFindings: [{ findingId: "source-finding-pf", evidenceText: "Source excerpt" }] }],
            requestAttempts: [{ llmExecutionAttemptId: "attempt-validation-pf", stage: "pattern_association", attemptNumber: 2, status: "FAILED" }, { llmExecutionAttemptId: "attempt-recovery-pf", stage: "pattern_association", attemptNumber: 3, status: "SUCCEEDED" }],
            successfulRecoveryAttempt: { llmExecutionAttemptId: "attempt-recovery-pf", attemptNumber: 3 },
            validationFailureDetails: { analysisRunId: "analysis-run-pf" },
            requestJson: '{"messages":[]}',
            responseText: '{"error":"rejected"}',
            responseJson: '{"error":"rejected"}',
            request: { findingBatchRequestId: "request-pf" },
            batch: { findingBatchId: "batch-pf" }
        }]
    }
};
const issueGroupInspection = resolveInspectionEntity(
    createSankeyEntitySelection("issueGroup", "issue-group-pf", {
        selectionKind: "group",
        groupSummary: "Singleton IssueGroup role and representative candidate examples."
    }),
    persistenceFirstInspectionContext
);
assert.equal(issueGroupInspection.entity.entityType, "issueGroup");
assert.equal(issueGroupInspection.groupSummary, "Singleton IssueGroup role and representative candidate examples.");
assert.equal(issueGroupInspection.metrics.candidateCount, 1);
assert.equal(issueGroupInspection.relationships.memberCandidates[0].candidateId, "candidate-pf");
assert.equal(issueGroupInspection.relationships.supportingFindings[0].id, "finding:persisted");
assert.equal(issueGroupInspection.provenance.analysisRun.analysisRunId, "analysis-run-pf");
assert.equal(issueGroupInspection.metrics.validationFailureEventCount, 1);
assert.equal(issueGroupInspection.relationships.memberCandidates[0].validationFailureEvents[0].id, "attempt-validation-pf");
assert.equal(issueGroupInspection.relationships.memberCandidates[0].patternAssociations[0].validationFailureEvents[0].id, "attempt-validation-pf");

const underlyingIssueInspection = resolveInspectionEntity(
    createSankeyEntitySelection("underlyingIssue", "issue-group-pf", {
        selectionKind: "group",
        groupSummary: "Underlying issue group role and representative examples."
    }),
    persistenceFirstInspectionContext
);
assert.equal(underlyingIssueInspection.groupSummary, "Underlying issue group role and representative examples.");

const validationFailureInspection = resolveInspectionEntity(
    createSankeyEntitySelection("validationFailureEvent", "attempt-validation-pf"),
    {
        ...persistenceFirstInspectionContext,
        comparisonSide: {
            side: "R",
            experimentId: "guidance-isolation",
            experimentVersion: 6,
            experimentLabel: "Guidance isolation · B — revised guidance"
        }
    }
);
assert.deepEqual(validationFailureInspection.comparisonSide, {
    side: "R",
    experimentId: "guidance-isolation",
    experimentVersion: 6,
    experimentLabel: "Guidance isolation · B — revised guidance"
}, "Inspection resolution should carry comparison-side context separately from persisted event facts.");
assert.equal(validationFailureInspection.entity.validationFailureCode, "INVALID_EVIDENCE_REFERENCE");
assert.equal(validationFailureInspection.relationships.affectedCandidates[0].candidateId, "candidate-pf");
assert.equal(validationFailureInspection.relationships.sourcePatternSnapshots[0].title, "Source pattern");
assert.equal(validationFailureInspection.relationships.relatedPatternAssociations[0].id, "association-pf");
assert.equal(validationFailureInspection.provenance.responseText, '{"error":"rejected"}');
assert.equal(validationFailureInspection.metrics.recovered, true);
assert.throws(() => resolveInspectionEntity({ entityType: "validationFailureEvent", entityId: "not-in-run" }, persistenceFirstInspectionContext), /could not be found in the selected AnalysisRun/);

const interventionProposalInspection = resolveInspectionEntity(
    createSankeyEntitySelection("interventionProposal", "proposal-pf"),
    persistenceFirstInspectionContext
);
assert.equal(interventionProposalInspection.entity.title, "Add origin property");
assert.equal(interventionProposalInspection.relationships.parentIssueGroup.id, "issue-group-pf");
assert.equal(interventionProposalInspection.relationships.proposingCandidate.candidateId, "candidate-pf");
assert.equal(interventionProposalInspection.provenance.candidateId, "candidate-pf");
console.log("PASS: IssueGroup and InterventionProposal inspection resolves membership, source findings, candidates and run provenance.");
