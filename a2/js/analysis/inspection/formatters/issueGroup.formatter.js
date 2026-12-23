import { createGroupSummaryElement } from "../components/groupSummary.js";

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

function appendField(parent, label, value) {
    if (value === null || value === undefined || value === "") return;
    const wrapper = element("div", "inspection-detail-row");
    wrapper.append(element("dt", "inspection-detail-label", label));
    wrapper.append(element("dd", "inspection-detail-value", value));
    parent.append(wrapper);
}

function appendAssociation(parent, association) {
    const relatedEvents = association.validationFailureEvents ?? [];
    const article = element("article", `inspection-evidence-association${relatedEvents.length ? " is-validation-failure-related" : ""}`);
    const heading = element("h5", "inspection-evidence-association-heading", association.patternTitle ?? "Finding pattern");
    const role = element("span", `inspection-evidence-role role-${String(association.associationRole ?? "unknown").toLowerCase()}`, association.associationRole ?? "UNCLASSIFIED");
    heading.append(role);
    article.append(heading);
    appendField(article, "Pattern category", association.patternCategory);
    appendField(article, "Association rationale", association.rationale);
    appendField(article, "Evidence field", association.evidenceField);
    if (association.evidenceExcerpt) {
        const quote = element("blockquote", "inspection-evidence-excerpt", `“${association.evidenceExcerpt}”`);
        article.append(quote);
    }
    appendField(article, "Pattern assessment", association.assessmentRationale);
    if (relatedEvents.length) {
        article.append(element("p", "inspection-validation-related-note", `Related to ${relatedEvents.length} rejected response event(s); persisted association shown here is from the completed validated result.`));
        const ids = element("div", "inspection-validation-event-ids");
        for (const event of relatedEvents) ids.append(element("code", "inspection-mono", event.validationFailureEventId ?? event.id));
        article.append(ids);
    }
    parent.append(article);
}

/** Display the persisted candidate-to-pattern judgements, including zero-association patterns elsewhere in provenance. */
export function formatIssueGroup(resolved) {
    const entity = resolved.entity ?? {};
    const root = element("article", "inspection-view inspection-issue-group");
    const header = element("header", "inspection-entity-header");
    header.append(element("div", "inspection-eyebrow", "ISSUE GROUP"));
    header.append(element("h3", "inspection-entity-title", entity.label ?? entity.issueGroupId ?? resolved.entityId));
    root.append(header);

    const groupSummary = createGroupSummaryElement(resolved.groupSummary);
    if (groupSummary) root.append(groupSummary);

    if (entity.description) root.append(element("p", "inspection-entity-description", entity.description));

    const metrics = resolved.metrics ?? {};
    if (Object.keys(metrics).length) {
        const list = element("dl", "inspection-detail-list");
        for (const [key, value] of Object.entries(metrics)) appendField(list, key.replaceAll(/([A-Z])/g, " $1").toLowerCase(), value);
        root.append(list);
    }

    const relatedEvents = resolved.relationships?.validationFailureEvents ?? [];
    if (relatedEvents.length) {
        const notice = element("section", "inspection-validation-group-notice");
        notice.append(element("strong", null, `Validation failure events (${relatedEvents.length}) relate to candidates in this group.`));
        notice.append(element("p", "inspection-muted", "Amber highlighting marks candidates and pattern associations involved in rejected attempts. It does not imply that a later recovered and persisted association is invalid."));
        root.append(notice);
    }

    const members = resolved.relationships?.memberCandidates ?? [];
    const memberSection = element("section", "inspection-section");
    memberSection.append(element("h4", "inspection-section-heading", "Candidate proposals and evidence assessments"));
    if (!members.length) {
        memberSection.append(element("p", "inspection-detail-value", "No candidate members are available for this group."));
    }
    for (const member of members) {
        const candidateEvents = member.validationFailureEvents ?? [];
        const candidate = element("article", `inspection-candidate-evidence${candidateEvents.length ? " is-validation-failure-related" : ""}`);
        candidate.append(element("h5", "inspection-candidate-heading", member.title ?? "Candidate proposal"));
        if (candidateEvents.length) {
            candidate.append(element("span", "inspection-badge inspection-badge-warning", `Prior validation failure · ${candidateEvents.length}`));
            const eventIds = element("div", "inspection-validation-event-ids");
            for (const event of candidateEvents) {
                eventIds.append(element("code", "inspection-mono", `${event.validationFailureCode ?? "Validation failure"} · ${event.validationFailureEventId ?? event.id}`));
            }
            candidate.append(eventIds);
        }
        if (member.description) candidate.append(element("p", "inspection-entity-description", member.description));
        const associations = member.patternAssociations ?? [];
        candidate.append(element("div", "inspection-detail-label", `Pattern associations · ${associations.length}`));
        if (!associations.length) {
            candidate.append(element("p", "inspection-detail-value", "No pattern associations were persisted for this candidate."));
        }
        for (const association of associations) appendAssociation(candidate, association);
        memberSection.append(candidate);
    }
    root.append(memberSection);

    const interventions = resolved.relationships?.interventionProposals ?? [];
    if (interventions.length) {
        const section = element("section", "inspection-section");
        section.append(element("h4", "inspection-section-heading", "Intervention proposals"));
        for (const item of interventions) {
            const article = element("article", "inspection-candidate-evidence");
            article.append(element("h5", "inspection-candidate-heading", item.title ?? "Intervention proposal"));
            if (item.description) article.append(element("p", "inspection-entity-description", item.description));
            const details = element("dl", "inspection-detail-list");
            appendField(details, "Target asset", item.targetAssetType);
            appendField(details, "Disposition", item.disposition);
            appendField(details, "Priority", item.priority);
            appendField(details, "Confidence", item.confidence);
            article.append(details);
            section.append(article);
        }
        root.append(section);
    }

    if (resolved.provenance && Object.keys(resolved.provenance).length) {
        const details = element("details", "inspection-raw-details");
        details.append(element("summary", null, "Full persisted provenance"));
        details.append(element("pre", "inspection-raw-json", JSON.stringify(resolved.provenance, null, 2)));
        root.append(details);
    }
    return root;
}
