import { createComparisonSideMarker, getComparisonSideName } from "../comparisonSideMarker.js";

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

function formatValue(value) {
    if (value === null || value === undefined || value === "") return "Not available";
    if (typeof value === "object") return JSON.stringify(value, null, 2);
    return String(value);
}

function appendField(parent, label, value, className = "") {
    if (value === null || value === undefined || value === "") return;
    const row = element("div", `inspection-detail-row ${className}`.trim());
    row.append(element("dt", "inspection-detail-label", label));
    row.append(element("dd", "inspection-detail-value", formatValue(value)));
    parent.append(row);
}

function appendList(parent, label, values, itemClass = "inspection-reference-chip") {
    if (!Array.isArray(values) || values.length === 0) return;
    const section = element("section", "inspection-section");
    section.append(element("h4", "inspection-section-heading", label));
    const list = element("div", "inspection-reference-list");
    for (const value of values) list.append(element("code", itemClass, value));
    section.append(list);
    parent.append(section);
}

function appendRawDetails(parent, label, value) {
    if (value === null || value === undefined || value === "") return;
    const details = element("details", "inspection-raw-details");
    details.append(element("summary", null, label));
    details.append(element("pre", "inspection-raw-json", typeof value === "string" ? value : JSON.stringify(value, null, 2)));
    parent.append(details);
}

function appendCandidate(parent, candidate) {
    const card = element("article", "inspection-candidate-evidence inspection-validation-event-candidate");
    card.append(element("h5", "inspection-candidate-heading", candidate.title ?? candidate.candidateRef ?? candidate.candidateId ?? "Affected candidate"));
    appendField(card, "Candidate reference", candidate.candidateRef);
    appendField(card, "Candidate ID", candidate.candidateId);
    appendField(card, "Description", candidate.description);
    appendField(card, "Persisted proposal", candidate.findingBatchResultId ? "Yes" : "No candidate record in the selected run projection");
    parent.append(card);
}

function appendPatternSnapshot(parent, pattern) {
    const card = element("article", "inspection-candidate-evidence inspection-validation-event-pattern");
    card.append(element("h5", "inspection-candidate-heading", pattern.title ?? pattern.findingPatternSnapshotId ?? "Source pattern snapshot"));
    appendField(card, "Snapshot ID", pattern.findingPatternSnapshotId);
    appendField(card, "Category", pattern.category);
    appendField(card, "Target asset", pattern.targetAssetType);
    appendField(card, "Disposition", pattern.disposition);
    appendField(card, "Priority", pattern.priority);
    appendField(card, "Source occurrence count", pattern.occurrenceCount);
    for (const finding of pattern.sourceFindings ?? []) {
        const source = element("div", "inspection-validation-source-evidence");
        source.append(element("strong", "inspection-validation-source-title", finding.recommendationTitle ?? finding.title ?? finding.findingId ?? "Source finding"));
        appendField(source, "Finding ID", finding.findingId);
        appendField(source, "Description", finding.description);
        appendField(source, "Evidence", finding.evidenceText);
        appendField(source, "Recommendation", finding.recommendationText);
        card.append(source);
    }
    parent.append(card);
}

/** Display the original validator rejection and the exact request/response provenance. */
export function formatValidationFailureEvent(resolved) {
    const event = resolved.entity ?? {};
    const root = element("article", "inspection-view inspection-validation-failure-event");
    const header = element("header", "inspection-entity-header");
    const comparisonSide = resolved.comparisonSide;
    if (comparisonSide?.side) {
        const sideContext = element("div", "inspection-comparison-side-context");
        sideContext.append(createComparisonSideMarker(comparisonSide.side, { size: 19 }));
        sideContext.append(element("span", "inspection-comparison-side-context-label", `${comparisonSide.side} · ${getComparisonSideName(comparisonSide.side).toUpperCase()} SIDE — ${comparisonSide.experimentLabel}`));
        header.append(sideContext);
    }
    header.append(element("div", "inspection-eyebrow", "VALIDATION FAILURE EVENT"));
    header.append(element("h3", "inspection-entity-title", event.validationFailureCode ?? "Validation failure"));
    const badges = element("div", "inspection-badges");
    badges.append(element("span", "inspection-badge inspection-badge-warning", "Rejected response"));
    badges.append(element("span", "inspection-badge inspection-badge-neutral", event.stage ?? "Unknown stage"));
    if (event.successfulRecoveryAttempt) {
        badges.append(element("span", "inspection-badge inspection-badge-green", `Recovered by attempt ${event.successfulRecoveryAttempt.attemptNumber}`));
    }
    else {
        badges.append(element("span", "inspection-badge inspection-badge-warning", "No successful recovery recorded"));
    }
    header.append(badges);
    root.append(header);

    root.append(element("p", "inspection-validation-summary", event.validationFailureSummary ?? event.errorMessage ?? "The response failed validation."));

    const metadata = element("dl", "inspection-detail-list");
    appendField(metadata, "Event ID", event.validationFailureEventId ?? event.id);
    appendField(metadata, "Attempt ID", event.llmExecutionAttemptId);
    appendField(metadata, "Occurred at", event.validationFailureAt ?? event.completedAt);
    appendField(metadata, "Attempt number", event.attemptNumber);
    appendField(metadata, "Stage attempt", event.stageAttemptNumber);
    appendField(metadata, "Recovery attempt", event.recoveryAttempt ? "Yes" : "No");
    appendField(metadata, "Provider", event.provider);
    appendField(metadata, "Model", event.modelTag);
    appendField(metadata, "AnalysisRun ID", event.validationFailureDetails?.analysisRunId ?? resolved.provenance?.analysisRun?.analysisRunId);
    appendField(metadata, "FindingBatchRequest ID", event.request?.findingBatchRequestId);
    root.append(metadata);

    const candidates = resolved.relationships?.affectedCandidates ?? [];
    const candidateSection = element("section", "inspection-section");
    candidateSection.append(element("h4", "inspection-section-heading", `Affected candidates · ${event.candidateRefs?.length ?? candidates.length}`));
    if (candidates.length) {
        for (const candidate of candidates) appendCandidate(candidateSection, candidate);
    }
    else if (event.candidateRefs?.length) {
        appendList(candidateSection, "Candidate references", event.candidateRefs);
    }
    else {
        candidateSection.append(element("p", "inspection-muted", "No candidate reference was attributed to this validation error."));
    }
    root.append(candidateSection);

    appendList(root, "Affected candidate IDs", event.candidateIds, "inspection-reference-chip inspection-reference-chip-pattern");
    appendList(root, "Affected candidate references", event.candidateRefs);
    appendList(root, "Affected pattern references", event.patternRefs);
    appendList(root, "Affected pattern snapshot IDs", event.patternSnapshotIds, "inspection-reference-chip inspection-reference-chip-pattern");
    appendList(root, "Evidence references involved", event.evidenceRefs, "inspection-reference-chip inspection-reference-chip-evidence");

    const patterns = resolved.relationships?.sourcePatternSnapshots ?? [];
    if (patterns.length) {
        const section = element("section", "inspection-section");
        section.append(element("h4", "inspection-section-heading", `Frozen source pattern evidence · ${patterns.length}`));
        for (const pattern of patterns) appendPatternSnapshot(section, pattern);
        root.append(section);
    }

    const relatedAssociations = resolved.relationships?.relatedPatternAssociations ?? [];
    if (relatedAssociations.length) {
        const section = element("section", "inspection-section");
        section.append(element("h4", "inspection-section-heading", `Persisted associations related to this failed attempt · ${relatedAssociations.length}`));
        section.append(element("p", "inspection-muted", "These are persisted associations from the completed result. Their presence does not change the fact that this earlier response was rejected."));
        for (const association of relatedAssociations) {
            const card = element("article", "inspection-evidence-association is-validation-failure-related");
            card.append(element("h5", "inspection-evidence-association-heading", `${association.candidateTitle ?? association.candidateId} · ${association.patternTitle ?? "Pattern"}`));
            appendField(card, "Association role", association.associationRole);
            appendField(card, "Evidence field", association.evidenceField);
            appendField(card, "Evidence excerpt", association.evidenceExcerpt);
            appendField(card, "Rationale", association.rationale);
            section.append(card);
        }
        root.append(section);
    }

    const attempts = resolved.relationships?.requestAttempts ?? [];
    if (attempts.length) {
        const section = element("section", "inspection-section");
        section.append(element("h4", "inspection-section-heading", `Attempts for this FindingBatchRequest · ${attempts.length}`));
        const list = element("div", "inspection-outcome-list");
        for (const attempt of attempts) {
            const row = element("div", "inspection-outcome-row");
            const label = `${attempt.stage ?? "unknown stage"} · attempt ${attempt.attemptNumber ?? "?"} · ${attempt.status ?? "unknown status"}`;
            row.append(element("strong", "inspection-outcome-label", label));
            if (attempt.llmExecutionAttemptId === event.llmExecutionAttemptId) {
                row.append(element("span", "inspection-badge inspection-badge-warning", "Selected failure"));
            }
            else if (attempt.stage === event.stage && attempt.status === "SUCCEEDED" && Number(attempt.attemptNumber) > Number(event.attemptNumber)) {
                row.append(element("span", "inspection-badge inspection-badge-green", "Recovery succeeded"));
            }
            list.append(row);
        }
        section.append(list);
        root.append(section);
    }

    const proposalAttempts = attempts.filter(attempt => attempt.stage === "candidate_proposal" && (attempt.responseText || attempt.responseJson));
    for (const proposalAttempt of proposalAttempts) {
        appendRawDetails(root, `Candidate proposal response · attempt ${proposalAttempt.attemptNumber ?? "?"}`, proposalAttempt.responseText ?? proposalAttempt.responseJson);
    }

    appendRawDetails(root, "Failed attempt · exact request JSON", resolved.provenance?.requestJson);
    appendRawDetails(root, "Failed attempt · returned response text", resolved.provenance?.responseText);
    appendRawDetails(root, "Failed attempt · returned response JSON", resolved.provenance?.responseJson);
    appendRawDetails(root, "Validator detail payload", resolved.provenance?.validationFailureDetails);

    return root;
}
