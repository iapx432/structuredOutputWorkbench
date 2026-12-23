/* =========================================
   Sankey selection and relationship highlighting

   Pure interaction-state helpers for the four-layer
   property -> outcome -> finding -> issue/intervention view.
========================================= */

const VALID_SIDES = new Set(["property", "outcome", "finding", "issue", "intervention", "pattern-outcome"]);

/**
 * Create the renderer-to-inspection semantic selection contract.
 * `entityType` describes the analytical entity, not its SVG shape or layer.
 */
export function createSankeyEntitySelection(entityType, entityId, details = {}) {
    if (typeof entityType !== "string" || !entityType.trim()) {
        throw new TypeError("A non-empty Sankey entity type is required.");
    }
    if (typeof entityId !== "string" || !entityId.trim()) {
        throw new TypeError("A non-empty Sankey entity ID is required.");
    }
    if (!details || typeof details !== "object" || Array.isArray(details)) {
        throw new TypeError("Sankey selection details must be an object.");
    }

    return {
        entityType: entityType.trim(),
        entityId: entityId.trim(),
        ...details
    };
}

/** Toggle a selected node. Selecting it again clears selection. */
export function toggleSankeyNodeSelection(currentSelection, nodeId, side) {
    if (typeof nodeId !== "string" || nodeId.trim() === "") {
        throw new TypeError("A non-empty Sankey node ID is required.");
    }
    if (!VALID_SIDES.has(side)) {
        throw new TypeError("Sankey node side must be property, outcome, finding, pattern-outcome, issue or intervention.");
    }
    if (currentSelection?.nodeId === nodeId && currentSelection?.side === side) return null;
    return { nodeId, side };
}

/**
 * Derive the complete relationship path through the four Sankey layers.
 * Missing later-layer arrays retain backward compatibility with older views.
 */
export function deriveSankeyHighlight(
    selection,
    links,
    findingLinks = [],
    issueLinks = [],
    issueInterventionLinks = [],
    patternOutcomeLinks = []
) {
    for (const [label, value] of [
        ["Sankey links", links],
        ["finding links", findingLinks],
        ["issue links", issueLinks],
        ["issue/intervention links", issueInterventionLinks],
        ["pattern outcome links", patternOutcomeLinks]
    ]) {
        if (!Array.isArray(value)) throw new TypeError(`${label} must be an array.`);
    }

    if (!selection) {
        const empty = { activeLinkIndexes: [], connectedNodeIds: [] };
        if (findingLinks.length > 0) empty.activeFindingLinkIndexes = [];
        if (issueLinks.length > 0) empty.activeIssueLinkIndexes = [];
        if (issueInterventionLinks.length > 0) empty.activeInterventionLinkIndexes = [];
        if (patternOutcomeLinks.length > 0) empty.activePatternOutcomeLinkIndexes = [];
        return empty;
    }
    if (!VALID_SIDES.has(selection.side)) throw new TypeError("Sankey selection has an unsupported side.");

    const activeLinkIndexes = new Set();
    const activeFindingLinkIndexes = new Set();
    const activeIssueLinkIndexes = new Set();
    const connectedNodeIds = new Set();
    const activeInterventionIds = new Set();
    const activePatternOutcomeLinkIndexes = new Set();

    function addPropertiesForOutcome(outcomeId) {
        links.forEach((link, index) => {
            if (link.targetId !== outcomeId) return;
            activeLinkIndexes.add(index);
            connectedNodeIds.add(link.sourceId);
        });
    }

    function addOutcomesForFinding(findingId) {
        findingLinks.forEach((link, index) => {
            if (link.targetId !== findingId) return;
            activeFindingLinkIndexes.add(index);
            connectedNodeIds.add(link.sourceId);
            addPropertiesForOutcome(link.sourceId);
        });
    }

    function addIssuesForFinding(findingId) {
        issueLinks.forEach((link, index) => {
            if (link.sourceId !== findingId) return;
            activeIssueLinkIndexes.add(index);
            connectedNodeIds.add(link.targetId);
            addInterventionsForIssue(link.targetId);
        });
    }

    function addInterventionsForIssue(issueId) {
        issueInterventionLinks.forEach(link => {
            if (link.sourceId !== issueId) return;
            activeInterventionIds.add(link.targetId);
            connectedNodeIds.add(link.targetId);
        });
    }

    function addPatternOutcomesForFinding(findingId) {
        patternOutcomeLinks.forEach((link, index) => {
            if (link.sourceId !== findingId) return;
            activePatternOutcomeLinkIndexes.add(index);
            connectedNodeIds.add(link.targetId);
        });
    }

    function addFindingsForPatternOutcome(patternOutcomeId) {
        patternOutcomeLinks.forEach((link, index) => {
            if (link.targetId !== patternOutcomeId) return;
            activePatternOutcomeLinkIndexes.add(index);
            connectedNodeIds.add(link.sourceId);
            addOutcomesForFinding(link.sourceId);
            addIssuesForFinding(link.sourceId);
        });
    }

    function addFindingsForOutcome(outcomeId) {
        findingLinks.forEach((link, index) => {
            if (link.sourceId !== outcomeId) return;
            activeFindingLinkIndexes.add(index);
            connectedNodeIds.add(link.targetId);
            addIssuesForFinding(link.targetId);
            addPatternOutcomesForFinding(link.targetId);
        });
    }

    function addFindingsForIssue(issueId) {
        issueLinks.forEach((link, index) => {
            if (link.targetId !== issueId) return;
            activeIssueLinkIndexes.add(index);
            connectedNodeIds.add(link.sourceId);
            addOutcomesForFinding(link.sourceId);
            addPatternOutcomesForFinding(link.sourceId);
        });
    }

    function addIssuesForIntervention(interventionId) {
        issueInterventionLinks.forEach(link => {
            if (link.targetId !== interventionId) return;
            activeInterventionIds.add(link.targetId);
            connectedNodeIds.add(link.sourceId);
            addFindingsForIssue(link.sourceId);
        });
    }

    if (selection.side === "property") {
        links.forEach((link, index) => {
            if (link.sourceId !== selection.nodeId) return;
            activeLinkIndexes.add(index);
            connectedNodeIds.add(link.targetId);
            addFindingsForOutcome(link.targetId);
        });
    }
    else if (selection.side === "outcome") {
        addPropertiesForOutcome(selection.nodeId);
        addFindingsForOutcome(selection.nodeId);
    }
    else if (selection.side === "finding") {
        addOutcomesForFinding(selection.nodeId);
        addIssuesForFinding(selection.nodeId);
        addPatternOutcomesForFinding(selection.nodeId);
    }
    else if (selection.side === "pattern-outcome") {
        addFindingsForPatternOutcome(selection.nodeId);
    }
    else if (selection.side === "issue") {
        addFindingsForIssue(selection.nodeId);
        addInterventionsForIssue(selection.nodeId);
    }
    else {
        addIssuesForIntervention(selection.nodeId);
    }

    const result = {
        activeLinkIndexes: [...activeLinkIndexes],
        connectedNodeIds: [...connectedNodeIds]
    };
    if (findingLinks.length > 0) result.activeFindingLinkIndexes = [...activeFindingLinkIndexes];
    if (issueLinks.length > 0) result.activeIssueLinkIndexes = [...activeIssueLinkIndexes];
    if (issueInterventionLinks.length > 0) result.activeInterventionLinkIndexes = [...activeInterventionIds];
    if (patternOutcomeLinks.length > 0) result.activePatternOutcomeLinkIndexes = [...activePatternOutcomeLinkIndexes];
    return result;
}
