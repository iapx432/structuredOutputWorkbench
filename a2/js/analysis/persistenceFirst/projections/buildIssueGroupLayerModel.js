/* =========================================
   Persistence-first IssueGroup projection.

   Builds the fourth Sankey layer from the latest completed, persisted
   GroupingResult. It does not reconstruct old IssueSynthesis records or
   invent a generated IssueGroup description. Candidate titles/descriptions
   are presented as member evidence until a separate description operation
   is implemented.
========================================= */

const PATTERN_OUTCOME_ORDER = Object.freeze([
    "assigned_to_issue",
    "no_issue_identified",
    "insufficient_evidence",
    "out_of_scope"
]);

const PATTERN_OUTCOME_LABELS = Object.freeze({
    assigned_to_issue: "Assigned to candidate",
    no_issue_identified: "No issue identified",
    insufficient_evidence: "Insufficient evidence",
    out_of_scope: "Out of scope"
});

function parseJsonArray(value, description) {
    if (Array.isArray(value)) return value;
    if (value === null || value === undefined || value === "") return [];
    if (typeof value !== "string") {
        throw new TypeError(`${description} must be a JSON array or array value.`);
    }
    let parsed;
    try { parsed = JSON.parse(value); }
    catch (error) { throw new Error(`${description} is not valid JSON: ${error.message}`); }
    if (!Array.isArray(parsed)) throw new TypeError(`${description} must contain a JSON array.`);
    return parsed;
}

function parseJsonObject(value, description) {
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
    if (value === null || value === undefined || value === "") return {};
    if (typeof value !== "string") throw new TypeError(`${description} must be a JSON object or object value.`);
    let parsed;
    try { parsed = JSON.parse(value); }
    catch (error) { throw new Error(`${description} is not valid JSON: ${error.message}`); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new TypeError(`${description} must contain a JSON object.`);
    }
    return parsed;
}

function uniqueStrings(values) {
    return [...new Set(values.filter(value => typeof value === "string" && value.trim()))].sort();
}

function asNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

function buildPatternOutcomeProjection(patternOutcomeRows, findings) {
    const records = (patternOutcomeRows ?? [])
        .filter(row => row?.outcome?.patternOutcomeId)
        .map(row => {
            const outcome = row.outcome;
            const snapshot = row.snapshot ?? {};
            const sourceFindingIds = parseJsonArray(
                snapshot.sourceFindingIdsJson ?? snapshot.sourceFindingIds ?? outcome.sourceFindingIdsJson,
                "PatternOutcome source finding IDs"
            );
            const sourceExecutionIds = parseJsonArray(
                snapshot.sourceExecutionIdsJson ?? snapshot.sourceExecutionIds ?? outcome.sourceExecutionIdsJson,
                "PatternOutcome source execution IDs"
            );
            return {
                patternOutcomeId: outcome.patternOutcomeId,
                outcome: outcome.outcome,
                rationale: outcome.rationale ?? "",
                occurrenceCount: asNumber(outcome.occurrenceCount),
                executionCount: asNumber(outcome.executionCount),
                sourceFindingIds: uniqueStrings(sourceFindingIds),
                sourceExecutionIds: uniqueStrings(sourceExecutionIds),
                candidateIds: uniqueStrings(row.candidateIds ?? []),
                patternId: snapshot.findingPatternSnapshotId ?? outcome.findingPatternSnapshotId ?? null,
                patternTitle: snapshot.title ?? "Unlabelled finding pattern",
                category: snapshot.category ?? "other"
            };
        });

    const findingNodeBySourceId = new Map();
    for (const finding of findings ?? []) {
        for (const instance of finding.instances ?? []) {
            if (instance.findingId) findingNodeBySourceId.set(instance.findingId, finding.id);
        }
    }

    const patternOutcomeGroups = PATTERN_OUTCOME_ORDER.map(outcome => {
        const outcomeRecords = records.filter(item => item.outcome === outcome);
        const sourceFindingIds = uniqueStrings(outcomeRecords.flatMap(item => item.sourceFindingIds));
        return {
            id: `pattern-outcome:${outcome}`,
            outcome,
            label: PATTERN_OUTCOME_LABELS[outcome] ?? outcome,
            patternCount: outcomeRecords.length,
            findingCount: outcomeRecords.reduce((sum, item) => sum + item.occurrenceCount, 0),
            executionCount: uniqueStrings(outcomeRecords.flatMap(item => item.sourceExecutionIds ?? [])).length,
            sourceFindingIds,
            records: outcomeRecords
        };
    }).filter(item => item.patternCount > 0);

    const linkCounts = new Map();
    for (const outcome of patternOutcomeGroups) {
        for (const sourceFindingId of outcome.sourceFindingIds) {
            const findingNodeId = findingNodeBySourceId.get(sourceFindingId);
            if (!findingNodeId) continue;
            const key = `${findingNodeId}->${outcome.id}`;
            const link = linkCounts.get(key) ?? {
                id: key,
                sourceId: findingNodeId,
                targetId: outcome.id,
                count: 0
            };
            link.count++;
            linkCounts.set(key, link);
        }
    }

    return {
        patternOutcomeGroups,
        patternOutcomeLinks: [...linkCounts.values()],
        classifiedPatternCount: records.length,
        classifiedFindingCount: records.reduce((sum, item) => sum + item.occurrenceCount, 0),
        patternOutcomeCounts: Object.fromEntries(patternOutcomeGroups.map(item => [item.outcome, {
            patternCount: item.patternCount,
            findingCount: item.findingCount
        }]))
    };
}

function projectMember(member) {
    const candidate = member?.candidate ?? {};
    const categoryAssignments = Array.isArray(member?.categoryAssignments) ? member.categoryAssignments : [];
    const categories = uniqueStrings([
        ...categoryAssignments.map(item => item?.category),
        ...parseJsonArray(candidate.categoriesJson ?? candidate.categories, `Candidate ${candidate.candidateId ?? "<unknown>"} categories`)
    ]);
    const interventions = (member?.interventionProposals ?? [])
        .filter(item => item?.interventionProposalId)
        .map(item => ({
            id: item.interventionProposalId,
            interventionProposalId: item.interventionProposalId,
            candidateId: candidate.candidateId,
            title: item.title ?? "Unlabelled intervention proposal",
            description: item.description ?? "",
            targetAssetType: item.targetAssetType ?? "unknown",
            disposition: item.disposition ?? "monitor",
            priority: item.priority ?? "medium",
            confidence: item.confidence ?? null,
            entityType: "interventionProposal"
        }))
        .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
    const sourceOccurrences = (member?.sourceOccurrences ?? []).filter(item => item?.findingId);
    const patternAssociations = (member?.candidatePatternAssociations ?? [])
        .filter(item => item?.association?.candidatePatternAssociationId)
        .map(item => ({
            ...item.association,
            id: item.association.candidatePatternAssociationId,
            label: `${item.association.associationRole ?? "UNCLASSIFIED"} · ${item.patternSnapshot?.title ?? item.patternSnapshot?.findingPatternId ?? "Pattern"}`,
            patternTitle: item.patternSnapshot?.title ?? "Unlabelled finding pattern",
            patternCategory: item.patternSnapshot?.category ?? "other",
            assessmentRationale: item.patternAssessment?.assessmentRationale ?? "",
            entityType: "candidatePatternAssociation"
        }))
        .sort((a, b) => a.patternTitle.localeCompare(b.patternTitle) || a.associationRole.localeCompare(b.associationRole));

    return {
        membership: member?.membership ?? {},
        candidate: {
            ...candidate,
            categories
        },
        categoryAssignments,
        interventionProposals: interventions,
        patternAssociations,
        sourceOccurrences
    };
}

function projectIssueGroup(groupRow) {
    const group = groupRow.issueGroup ?? {};
    const members = (groupRow.members ?? [])
        .filter(member => member?.candidate?.candidateId)
        .map(projectMember)
        .sort((a, b) => (a.candidate.title ?? "").localeCompare(b.candidate.title ?? "") ||
            a.candidate.candidateId.localeCompare(b.candidate.candidateId));

    const candidateIds = uniqueStrings(members.map(item => item.candidate.candidateId));
    const sourceOccurrences = members.flatMap(item => item.sourceOccurrences);
    const sourceFindingIds = uniqueStrings(sourceOccurrences.map(item => item.findingId));
    const sourceExecutionIds = uniqueStrings(sourceOccurrences.map(item => item.executionId));
    const categories = uniqueStrings(members.flatMap(item => item.candidate.categories));
    const interventions = members.flatMap(item => item.interventionProposals)
        .map(item => ({ ...item, parentIssueId: group.issueGroupId }));
    const candidateDetails = members.map((item, index) => ({
        candidateId: item.candidate.candidateId,
        title: item.candidate.title ?? "Unlabelled candidate",
        description: item.candidate.description ?? "",
        categories: item.candidate.categories,
        proposalOrdinal: item.candidate.proposalOrdinal ?? null,
        membershipRole: item.membership.membershipRole ?? "MEMBER"
    }));

    const label = members.length === 1
        ? `Singleton · ${members[0].candidate.title ?? "Candidate"}`
        : `Issue group · ${members.length} candidates`;
    const memberDescription = candidateDetails.map((item, index) =>
        `${index + 1}. ${item.title}${item.description ? `\n${item.description}` : ""}`
    ).join("\n\n");
    const description = group.description ?? "";
    const detail = [
        `Persisted IssueGroup: ${group.issueGroupId}`,
        `Grouping run: ${group.groupingRunId}`,
        `${candidateIds.length} member candidate(s)`,
        `Categories: ${categories.join(", ") || "unspecified"}`,
        `Supporting source findings: ${sourceFindingIds.length}`,
        description,
        "Member candidate proposals (not a generated group description):",
        memberDescription
    ].filter(Boolean).join("\n\n");

    return {
        id: group.issueGroupId,
        entityType: "issueGroup",
        label,
        description,
        detail,
        categories,
        findingCount: sourceFindingIds.length,
        executionCount: sourceExecutionIds.length,
        candidateCount: candidateIds.length,
        candidateIds,
        candidateDetails,
        members,
        sourceFindingIds,
        sourceExecutionIds,
        interventions,
        groupingRunId: group.groupingRunId
    };
}

function projectValidationFailureEvents(eventRows, runCandidates = []) {
    const candidateById = new Map((runCandidates ?? []).filter(item => item?.candidateId)
        .map(candidate => [candidate.candidateId, candidate]));
    return (eventRows ?? [])
        .filter(item => item?.event?.isValidationFailure === true)
        .map(item => {
            const attempt = item.event;
            const details = parseJsonObject(
                attempt.validationFailureDetailsJson,
                `Validation failure event ${attempt.validationFailureEventId ?? attempt.llmExecutionAttemptId} details`
            );
            const candidateIds = uniqueStrings(parseJsonArray(
                attempt.affectedCandidateIdsJson ?? details.candidateIds,
                "Validation failure affected candidate IDs"
            ));
            const candidateRefs = uniqueStrings(parseJsonArray(
                attempt.affectedCandidateRefsJson ?? details.candidateRefs,
                "Validation failure affected candidate references"
            ));
            const patternRefs = uniqueStrings(parseJsonArray(
                attempt.affectedPatternRefsJson ?? details.patternRefs,
                "Validation failure affected pattern references"
            ));
            const patternSnapshotIds = uniqueStrings(parseJsonArray(
                attempt.affectedPatternSnapshotIdsJson ?? details.patternSnapshotIds,
                "Validation failure affected pattern snapshot IDs"
            ));
            const evidenceRefs = uniqueStrings(parseJsonArray(
                attempt.affectedEvidenceRefsJson ?? details.evidenceRefs,
                "Validation failure affected evidence references"
            ));
            const requestAttempts = (item.requestAttempts ?? [])
                .filter(Boolean)
                .sort((a, b) => asNumber(a.attemptNumber) - asNumber(b.attemptNumber));
            const recoveryAttempt = requestAttempts.find(candidateAttempt =>
                candidateAttempt.stage === attempt.stage &&
                asNumber(candidateAttempt.attemptNumber) > asNumber(attempt.attemptNumber) &&
                candidateAttempt.status === "SUCCEEDED"
            ) ?? null;
            const candidates = [...new Map([
                ...candidateIds.map(id => candidateById.get(id)).filter(Boolean),
                ...(runCandidates ?? []).filter(candidate => candidateRefs.includes(candidate?.candidateRef))
            ].map(candidate => [candidate.candidateId, candidate])).values()];
            const patternSnapshots = (item.patternSnapshots ?? [])
                .filter(snapshotRow => snapshotRow?.snapshot)
                .filter(snapshotRow => patternSnapshotIds.length === 0 || patternSnapshotIds.includes(snapshotRow.snapshot.findingPatternSnapshotId))
                .map(snapshotRow => ({
                    ...snapshotRow.snapshot,
                    sourceFindings: (snapshotRow.sourceFindings ?? []).filter(Boolean)
                }));
            const eventId = attempt.validationFailureEventId ?? attempt.llmExecutionAttemptId;
            return {
                ...attempt,
                id: eventId,
                entityType: "validationFailureEvent",
                label: `${attempt.validationFailureCode ?? "Validation failure"} · ${attempt.stage ?? "unknown stage"}`,
                description: attempt.validationFailureSummary ?? details.message ?? attempt.errorMessage ?? "A response failed validation.",
                validationFailureEventId: eventId,
                validationFailureDetails: details,
                candidateIds,
                candidateRefs,
                candidates,
                patternRefs,
                patternSnapshotIds,
                patternSnapshots,
                evidenceRefs,
                request: item.request ?? {},
                batch: item.batch ?? {},
                requestAttempts,
                successfulRecoveryAttempt: recoveryAttempt
            };
        })
        .sort((a, b) => String(b.validationFailureAt ?? b.completedAt ?? "").localeCompare(String(a.validationFailureAt ?? a.completedAt ?? "")) || a.id.localeCompare(b.id));
}

/**
 * Convert one latest completed persisted grouping projection into Sankey layers.
 * `rows` contains zero or one record from loadLatestPersistenceFirstGroupRows().
 */
export function buildPersistenceFirstGroupLayerModel(rows = [], findingsModel = { findings: [] }) {
    if (!Array.isArray(rows)) throw new TypeError("Persistence-first group rows must be an array.");
    const row = rows[0] ?? null;
    if (!row) {
        return {
            synthesis: null,
            analysisRun: null,
            groupingRun: null,
            groupingResult: null,
            issueGroups: [],
            issueLinks: [],
            issueInterventionLinks: [],
            patternOutcomeGroups: [],
            patternOutcomeLinks: [],
            groupingConflicts: [],
            candidateDispositions: [],
            validationFailureEvents: [],
            runCandidates: [],
            hasCompletedGroupingRun: false,
            totals: {
                underlyingIssueCount: 0,
                interventionCount: 0,
                supportedFindingCount: 0,
                classifiedPatternCount: 0,
                classifiedFindingCount: 0,
                groupingConflictCount: 0,
                ungroupedCandidateCount: 0,
                validationFailureEventCount: 0,
                patternOutcomeCounts: {}
            }
        };
    }

    const findings = findingsModel.findings ?? [];
    const issueGroups = (row.issueGroups ?? []).filter(item => item?.issueGroup?.issueGroupId).map(projectIssueGroup);
    const findingNodeBySourceId = new Map();
    for (const finding of findings) {
        for (const instance of finding.instances ?? []) {
            if (instance.findingId) findingNodeBySourceId.set(instance.findingId, finding.id);
        }
    }

    const issueLinkCounts = new Map();
    for (const issue of issueGroups) {
        for (const sourceFindingId of issue.sourceFindingIds) {
            const findingNodeId = findingNodeBySourceId.get(sourceFindingId);
            if (!findingNodeId) continue;
            const key = `${findingNodeId}->${issue.id}`;
            const current = issueLinkCounts.get(key) ?? {
                id: key,
                sourceId: findingNodeId,
                targetId: issue.id,
                targetEntityType: "issueGroup",
                relationshipType: "findingIssueGroup",
                count: 0
            };
            current.count++;
            issueLinkCounts.set(key, current);
        }
    }

    const issueInterventionLinks = issueGroups.flatMap(issue => issue.interventions.map(intervention => ({
        id: `${issue.id}->${intervention.id}`,
        sourceId: issue.id,
        targetId: intervention.id,
        count: 1
    })));

    const patternProjection = buildPatternOutcomeProjection(row.patternOutcomes ?? [], findings);
    const groupingConflicts = Array.isArray(row.groupingConflicts) ? row.groupingConflicts.filter(Boolean) : [];
    const candidateDispositions = Array.isArray(row.candidateDispositions) ? row.candidateDispositions.filter(Boolean) : [];
    const runCandidates = Array.isArray(row.runCandidates) ? row.runCandidates.filter(Boolean) : [];
    const validationFailureEvents = projectValidationFailureEvents(row.validationFailureEvents ?? [], runCandidates);
    const allCandidateIds = uniqueStrings(candidateDispositions.map(item => item.candidateId));
    const groupedCandidateIds = new Set(issueGroups.flatMap(item => item.candidateIds));
    const ungroupedCandidateCount = allCandidateIds.filter(id => !groupedCandidateIds.has(id)).length;

    return {
        synthesis: null,
        analysisRun: row.analysisRun ?? null,
        groupingRun: row.groupingRun ?? null,
        groupingResult: row.groupingResult ?? null,
        issueGroups,
        issueLinks: [...issueLinkCounts.values()],
        issueInterventionLinks,
        patternOutcomeGroups: patternProjection.patternOutcomeGroups,
        patternOutcomeLinks: patternProjection.patternOutcomeLinks,
        groupingConflicts,
        candidateDispositions,
        validationFailureEvents,
        runCandidates,
        hasCompletedGroupingRun: Boolean(row.groupingRun?.groupingRunId && row.groupingResult?.groupingResultId),
        totals: {
            underlyingIssueCount: issueGroups.length,
            interventionCount: issueGroups.reduce((sum, item) => sum + item.interventions.length, 0),
            supportedFindingCount: uniqueStrings(issueGroups.flatMap(item => item.sourceFindingIds)).length,
            classifiedPatternCount: patternProjection.classifiedPatternCount,
            classifiedFindingCount: patternProjection.classifiedFindingCount,
            groupingConflictCount: groupingConflicts.length,
            ungroupedCandidateCount,
            validationFailureEventCount: validationFailureEvents.length,
            candidateCount: asNumber(row.groupingResult?.candidateCount),
            comparisonCount: asNumber(row.groupingResult?.completedAssessmentCount),
            patternOutcomeCounts: patternProjection.patternOutcomeCounts
        }
    };
}
