import assert from "node:assert/strict";
import {
    deriveSankeyHighlight,
    toggleSankeyNodeSelection
} from "../js/analysis/sankeyInteraction.js";

const links = [
    { sourceId: "property:origin.name", targetId: "outcome:resolved" },
    { sourceId: "property:origin.name", targetId: "outcome:ambiguous" },
    { sourceId: "property:destination.name", targetId: "outcome:resolved" },
    { sourceId: "property:departure.utc", targetId: "outcome:inferred" }
];

let selection = toggleSankeyNodeSelection(null, "property:origin.name", "property");
assert.deepEqual(selection, { nodeId: "property:origin.name", side: "property" });
assert.deepEqual(deriveSankeyHighlight(selection, links), {
    activeLinkIndexes: [0, 1],
    connectedNodeIds: ["outcome:resolved", "outcome:ambiguous"]
});
console.log("PASS: selecting a property highlights all outgoing links and connected outcomes.");

selection = toggleSankeyNodeSelection(selection, "outcome:resolved", "outcome");
assert.deepEqual(selection, { nodeId: "outcome:resolved", side: "outcome" });
assert.deepEqual(deriveSankeyHighlight(selection, links), {
    activeLinkIndexes: [0, 2],
    connectedNodeIds: ["property:origin.name", "property:destination.name"]
});
console.log("PASS: selecting an outcome highlights all incoming links and connected properties.");

assert.equal(
    toggleSankeyNodeSelection(selection, "outcome:resolved", "outcome"),
    null
);
console.log("PASS: selecting the same node again clears the selection.");

assert.deepEqual(deriveSankeyHighlight(null, links), {
    activeLinkIndexes: [],
    connectedNodeIds: []
});
console.log("PASS: cleared selection returns an unhighlighted view.");

assert.throws(
    () => toggleSankeyNodeSelection(null, "property:x", "invalid"),
    /side must be/
);
assert.throws(
    () => deriveSankeyHighlight({}, null),
    /links must be an array/
);
console.log("PASS: invalid selection and link inputs are rejected.");


const findingLinks = [
    { sourceId: "outcome:resolved", targetId: "finding:guidance", count: 2 },
    { sourceId: "outcome:ambiguous", targetId: "finding:schema", count: 1 }
];

selection = toggleSankeyNodeSelection(null, "property:origin.name", "property");
let threeLayerHighlight = deriveSankeyHighlight(selection, links, findingLinks);
assert.deepEqual(threeLayerHighlight.activeLinkIndexes, [0, 1]);
assert.deepEqual(threeLayerHighlight.activeFindingLinkIndexes, [0, 1]);
assert.deepEqual(threeLayerHighlight.connectedNodeIds, [
    "outcome:resolved", "finding:guidance", "outcome:ambiguous", "finding:schema"
]);
console.log("PASS: selecting a property highlights connected outcome and finding layers.");

selection = toggleSankeyNodeSelection(null, "outcome:resolved", "outcome");
threeLayerHighlight = deriveSankeyHighlight(selection, links, findingLinks);
assert.deepEqual(threeLayerHighlight.activeLinkIndexes, [0, 2]);
assert.deepEqual(threeLayerHighlight.activeFindingLinkIndexes, [0]);
assert.deepEqual(threeLayerHighlight.connectedNodeIds, [
    "property:origin.name", "property:destination.name", "finding:guidance"
]);
console.log("PASS: selecting an outcome highlights related properties and suggested findings.");

selection = toggleSankeyNodeSelection(null, "finding:guidance", "finding");
threeLayerHighlight = deriveSankeyHighlight(selection, links, findingLinks);
assert.deepEqual(threeLayerHighlight.activeFindingLinkIndexes, [0]);
assert.deepEqual(threeLayerHighlight.activeLinkIndexes, [0, 2]);
assert.deepEqual(threeLayerHighlight.connectedNodeIds, [
    "outcome:resolved", "property:origin.name", "property:destination.name"
]);
console.log("PASS: selecting a finding highlights the full path back through outcomes to properties.");


// Four-layer issue/intervention highlighting preserves the full evidence path.
const issueLinks = [
    { sourceId: "finding:guidance", targetId: "issue:time-clarity", count: 2 },
    { sourceId: "finding:schema", targetId: "issue:time-clarity", count: 1 }
];
const issueInterventionLinks = [
    { sourceId: "issue:time-clarity", targetId: "intervention:clarify-time" }
];
selection = toggleSankeyNodeSelection(null, "issue:time-clarity", "issue");
const fourLayerHighlight = deriveSankeyHighlight(selection, links, findingLinks, issueLinks, issueInterventionLinks);
assert.deepEqual(fourLayerHighlight.activeIssueLinkIndexes, [0, 1]);
assert.deepEqual(fourLayerHighlight.activeInterventionLinkIndexes, ["intervention:clarify-time"]);
assert.ok(fourLayerHighlight.connectedNodeIds.includes("finding:guidance"));
assert.ok(fourLayerHighlight.connectedNodeIds.includes("finding:schema"));
console.log("PASS: selecting an underlying issue highlights its supporting findings and intervention.");

selection = toggleSankeyNodeSelection(null, "intervention:clarify-time", "intervention");
const interventionHighlight = deriveSankeyHighlight(selection, links, findingLinks, issueLinks, issueInterventionLinks);
assert.deepEqual(interventionHighlight.activeInterventionLinkIndexes, ["intervention:clarify-time"]);
assert.deepEqual(interventionHighlight.activeIssueLinkIndexes, [0, 1]);
assert.ok(interventionHighlight.connectedNodeIds.includes("issue:time-clarity"));
assert.ok(interventionHighlight.connectedNodeIds.includes("finding:guidance"));
assert.ok(interventionHighlight.connectedNodeIds.includes("outcome:resolved"));
assert.ok(interventionHighlight.connectedNodeIds.includes("property:origin.name"));
console.log("PASS: selecting an intervention traces back through issues, findings, outcomes and properties.");


// Finding accounting nodes link every original finding to its explicit
// synthesis outcome and preserve the route back to properties and issues.
const patternOutcomeLinks = [
    { sourceId: "finding:guidance", targetId: "pattern-outcome:assigned_to_issue", count: 2 },
    { sourceId: "finding:schema", targetId: "pattern-outcome:insufficient_evidence", count: 1 }
];
selection = toggleSankeyNodeSelection(null, "pattern-outcome:assigned_to_issue", "pattern-outcome");
const accountingHighlight = deriveSankeyHighlight(selection, links, findingLinks, issueLinks, issueInterventionLinks, patternOutcomeLinks);
assert.deepEqual(accountingHighlight.activePatternOutcomeLinkIndexes, [0]);
assert.deepEqual(accountingHighlight.activeFindingLinkIndexes, [0]);
assert.deepEqual(accountingHighlight.activeIssueLinkIndexes, [0]);
assert.deepEqual(accountingHighlight.activeLinkIndexes, [0, 2]);
assert.ok(accountingHighlight.connectedNodeIds.includes("finding:guidance"));
assert.ok(accountingHighlight.connectedNodeIds.includes("outcome:resolved"));
assert.ok(accountingHighlight.connectedNodeIds.includes("property:origin.name"));
assert.ok(accountingHighlight.connectedNodeIds.includes("issue:time-clarity"));
console.log("PASS: selecting a synthesis outcome traces back through findings, observed outcomes and properties.");

selection = toggleSankeyNodeSelection(null, "finding:guidance", "finding");
const findingToAccountingHighlight = deriveSankeyHighlight(selection, links, findingLinks, issueLinks, issueInterventionLinks, patternOutcomeLinks);
assert.deepEqual(findingToAccountingHighlight.activePatternOutcomeLinkIndexes, [0]);
assert.ok(findingToAccountingHighlight.connectedNodeIds.includes("pattern-outcome:assigned_to_issue"));
console.log("PASS: selecting a finding highlights its explicit synthesis accounting outcome.");
