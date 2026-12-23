# Taxonomy · From a word to a defined meaning

**A3 object model specification · 22 December 2026 · Application model and persistence study**

> Remove *walking* as a synonym of *walk*. Can the editor still explain what *walking* means, find its use under *on foot* and show precisely what changed?

The three records below follow the [Conceptual Object Design Questionnaire](../../a3.conceptual-object-design-questionnaire.md). The application boundaries are agreed. Identifiers, JSON shape, physical design and mapping examples are proposals for review. No editor, migration or release format is implied.

| Subject | What to examine |
|---|---|
| [Revision](#taxonomyrevision) · [Term](#taxonomyterm) · [Assignment](#taxonomydefinitiontosynonymassignment) | The three Grains and their consumers |
| [Application example](#application-example) | A complete draft content example and a change |
| [Graph example](#graph-example) · [Correspondence](#correspondence) | A physical design option and its inverse |
| [Review cases](#review-cases) | What must remain observable after a save |

## Agreed boundaries

The Workbench separates contributions to interpretation so a developer can change one and investigate its effect. The Ontology can describe a journey and its stages once. The Taxonomy can distinguish *walking* from *hiking*. Semantics can explain what a particular output property means. Leaving a distinction to the model’s own linguistic knowledge puts it outside the experimenter's direct control.

**Taxonomy** is an Asset Type. A named Asset can have successive revisions. The Taxonomy Revision is the instantiated Taxonomy. It owns the Terms and assignments directly. The common `content` property groups the payload without introducing another identity.

**TaxonomyTerm** binds exactly one canonical wording to its explicit definition. Both and their canonical link are internal to the same Grain. A Term needs its own meaning even when its first use is as a synonym. Grammatical form stays on the Term for this exercise.

**TaxonomyDefinitionToSynonymAssignment** connects two complete Terms. Although the working name contains “Definition”, neither endpoint is a bare definition or a spelling. Both Terms must exist before assignment. Removing the assignment leaves both meanings intact.

```mermaid
flowchart TB
    subgraph R["Taxonomy Revision · draft"]
        direction LR
        subgraph A["TaxonomyTerm · t1"]
            DA["Travel on foot"] -->|canonical| WA["walk"]
        end
        subgraph B["TaxonomyTerm · t3"]
            DB["The activity of travelling on foot"] -->|canonical| WB["walking"]
        end
        A -->|synonym assignment| B
    end
```

The boxes are conceptual boundaries. The internal arrows explain what makes each Term complete. The outer arrow identifies the two whole participants. This diagram imposes no Neo4j structures.

### Authoring journey

1. Define *walk* and its meaning together. The Term is complete without synonyms.
2. Find or define *walking*. Let the developer inspect both definitions before offering an assignment. A spelling match alone cannot establish the intended sense.
3. Add an assignment from *walk* to *walking*. The editor can navigate from either end.
4. Remove that assignment. Other uses survive. Save the enclosing draft atomically.

An unfinished draft entry cannot serve as a complete Term or valid assignment endpoint. How to preserve unfinished authoring work remains open. Discovery may cross revisions or Domains with explicit provenance. Adopted content belongs to the current revision.

## TaxonomyRevision

**Task** · Edit the vocabulary while preserving the version used by a sealed Experiment.

| ID | Answer and rationale |
|---|---|
| G1 | The editor resumes a draft. An investigator retrieves the exact revision used by an Experiment. |
| G2 | The investigator must distinguish revisions even when their contents agree. |
| G3 | Asset Revision supplies identity and lifecycle. A further Taxonomy wrapper would duplicate ownership. |
| G4 | One instance represents a complete vocabulary and its assignments within one revision of a named Asset. Omitting an existing link loses knowledge. |
| G5 | A second revision adds one to the Asset’s revision count. Three Experiment references to one revision still identify one revision. |
| D1 | TaxonomyRevision specialises Asset Revision. The named Asset persists across successive versions. |
| D2 | Select the exact revision under its Asset. A draft ETag distinguishes successive committed updates. |
| D3 | Supply owner, revision identity, type, lifecycle state and the complete Term and assignment collections. |
| D4 | The example below has four Terms and four assignments. An unresolved target blocks sealing. The minimum Term count remains open. |
| D5 | Resolve Domain, Asset and revision through the application getter. Save the complete draft under its acquired ETag. |
| D6 | Compare vocabulary sets or assignment pairs. Claims of constituent continuity require additional evidence. |
| R1 | One named Taxonomy Asset owns the revision. Retain its identity when acquiring the revision alone. |
| R2 | The revision contains Terms and assignments. Discover adopters through Experiment selections. |
| R3 | One Asset can have successive sealed revisions and at most one outstanding draft. Zero assignments is valid. |
| R4 | Each Experiment selection is a separate association. A new adopter does not create a revision. |
| R5 | A derived draft owns its copies and local links. Editing it leaves the sealed predecessor and all Experiment selections intact. |
| R6 | Searches can reach other Assets and revisions. Display each origin and resolve local references within the selected revision. |

**Review outcome** · Retain the existing revision boundary. Remove one expected assignment in a test graph and verify that reconstruction fails the content comparison.

## TaxonomyTerm

**Task** · Create *walk* and later inspect its meaning independently of the editor.

| ID | Answer and rationale |
|---|---|
| G1 | The author defines a meaning. Ada and the investigator need to locate that meaning in the vocabulary actually used. |
| G2 | The consumer needs the complete Term. Spelling alone cannot distinguish *cycle* as an action from *cycle* as a sequence. |
| G3 | A string loses meaning. Separate external endpoints for wording and definition allow an assignment to bypass the complete Term. |
| G4 | One Term binds canonical wording to a definition in one revision. Remove either side or the binding and it is incomplete. |
| G5 | Defining a Term adds one to the revision’s Term count. Two incoming assignments still reach one target Term. |
| D1 | A TaxonomyTerm expresses intended lexical meaning. Use as a synonym is a separate fact. |
| D2 | In this trial r1 and t1 locate *walk*. Wording uniqueness and identity across revisions remain open. |
| D3 | Carry revision reference, local identity, wording and definition together. The example includes grammatical form. |
| D4 | Remove the definition of *walking* below. Report “Meaning required for walking” even though two other Terms reference it. |
| D5 | Acquire by revision and Term reference. Persist through the revision. Discovery needs no separate page. |
| D6 | Compare wording and definitions by value. Identity + Value requires justified correspondence. Changed wording alone cannot establish a change of meaning. |
| R1 | Each Term belongs to exactly one revision. Independent acquisition preserves that parentage. |
| R2 | A Term may be the source or target of assignments. A reverse lookup reveals all incoming uses. |
| R3 | Exactly one canonical binding and zero or more assignments in either role. Whether multiple meanings can share wording remains open. |
| R4 | The canonical link is intrinsic. The assignment has its own Grain. |
| R5 | Removing an assignment leaves the Term complete. Removing a referenced Term requires resolution of affected links. Refusal versus explicit coordinated removal remains open. |
| R6 | An external definition can inform the developer. Establish local ownership before assignment. |

**Review outcome** · Retain the whole Term. Verify that *walking* still has its definition after its last incoming assignment is removed.

## TaxonomyDefinitionToSynonymAssignment

**Task** · Remove one use of *walking* while retaining another.

| ID | Answer and rationale |
|---|---|
| G1 | The editor changes one association. The investigator needs to know exactly which meanings were connected. |
| G2 | Grouping by target loses the particular source whose assignment changed. |
| G3 | A list of strings cannot select between meanings sharing a spelling. A relationship between complete Terms can carry this knowledge. |
| G4 | One assignment records a particular source Term’s use of a target Term as a synonym. Both endpoints are essential. |
| G5 | A second source for the same target adds one assignment. Traversal from both ends adds none. |
| D1 | The assertion concerns the use of two meanings. Each endpoint supplies its own definition. |
| D2 | The trial uses revision, source and target. Repeated pairs would need a further distinction if permitted. |
| D3 | Bind the owning revision and two Term references. Future role attributes could express restrictions or rationale. |
| D4 | The r1 assignment from t1 to t3 is valid. A target belonging to another revision fails even with identical wording. |
| D5 | Acquire in revision scope and resolve either endpoint. Persist with the entire draft and its ETag. |
| D6 | Compare endpoint pairs under established correspondence. Comparing spelling sets would miss the removal. |
| R1 | One Taxonomy Revision owns the assertion. Both endpoints belong to that revision. |
| R2 | The source declares the use. Reverse navigation creates no new assertion. |
| R3 | Each assignment has one source and one target. Self-links, reciprocal rules, ordering and duplicate pairs remain open. |
| R4 | The connection is independently meaningful. Its exact linguistic force, including equivalence versus contextual acceptability, remains open. |
| R5 | Establish only after both Terms exist. Remove without deleting either. Rebind copied assignments to local Terms in a new draft. |
| R6 | Other revisions can supply examples. Disclose their provenance before adopting an assignment locally. |

**Review outcome** · Retain the assignment as a distinct Grain. Its relationship properties must be justified by a consumer before inclusion.

## Application example

The four spellings come from the A2 lists for *walk* and *on foot*. The definitions below are illustrative A3 wording. The two additional Terms demonstrate the new completeness rule. This is a proposed acquisition result for one draft, with the fields relevant to this exercise. Short IDs are local examples.

```json
{
  "assetId": "journeyTerminology",
  "assetRevisionId": "r1",
  "assetType": "taxonomy",
  "status": "draft",
  "eTag": 17,
  "content": {
    "terms": [
      {"assetRevisionId":"r1","id":"t1","canonicalTerm":"walk","definition":"To travel on foot.","form":"verb"},
      {"assetRevisionId":"r1","id":"t2","canonicalTerm":"on foot","definition":"Using one's feet as the mode of travel.","form":"phrase"},
      {"assetRevisionId":"r1","id":"t3","canonicalTerm":"walking","definition":"The activity of travelling on foot.","form":"noun"},
      {"assetRevisionId":"r1","id":"t4","canonicalTerm":"hiking","definition":"Walking for an extended distance, typically for recreation.","form":"noun"}
    ],
    "synonymAssignments": [
      {"assetRevisionId":"r1","sourceTermId":"t1","targetTermId":"t3"},
      {"assetRevisionId":"r1","sourceTermId":"t1","targetTermId":"t4"},
      {"assetRevisionId":"r1","sourceTermId":"t2","targetTermId":"t3"},
      {"assetRevisionId":"r1","sourceTermId":"t2","targetTermId":"t4"}
    ]
  }
}
```

Every row above is also an example of an independently acquirable constituent. A consumer can ask for r1/t3 and receive the complete *walking* object. It can separately acquire the incoming assignments. The example references illustrate lookup scope only.

**Save journey.** Remove the first assignment. Submit the entire resulting content for r1 with expected ETag 17. If successful the service returns 18. Reacquire all four Terms and exactly the three surviving assignments. A second editor submitting an older copy with 17 receives a conflict. The [concurrency contract](../../a3.concurrency.md) applies even though the edit concerned a single relationship.

## Graph example

**Graph modeller’s option for this trial.** One existing Asset owns one revision. That revision owns four Term nodes. Each Term node contains its wording, definition and form. A directed relationship between two Term nodes represents one assignment. An incoming traversal exposes the source to the editor. The direction records the authored assertion without settling linguistic reciprocity.

```mermaid
flowchart TB
    A["Asset · journeyTerminology"] -->|HAS_REVISION| R["AssetRevision · r1"]
    R -->|OWNS_TERM| W["t1 · walk"]
    R -->|OWNS_TERM| F["t2 · on foot"]
    R -->|OWNS_TERM| G["t3 · walking"]
    R -->|OWNS_TERM| H["t4 · hiking"]
    W -->|SYNONYM| G
    W -->|SYNONYM| H
    F -->|SYNONYM| G
    F -->|SYNONYM| H
```

Labels abbreviate the nodes for legibility. The trial uses a position on each ownership and synonym edge to preserve array order. The assignment position is relative to the entire revision’s assignment list. The count of physical relationship updates may therefore exceed the number of removed application assignments.

This design makes the reverse lookup accessible while keeping every scalar Term field on one node. Another Grain may need multiple physical structures for storage or query performance. The graph modeller decides using the actual workload. Test both a single-Term reverse lookup and full revision reconstruction before judging suitability.

## Correspondence

The generic persistence engine derives both directions from structural equivalences. The following table specifies a candidate correspondence in human-readable form. It leaves `model/model.json` syntax, granularity of declarations and graph naming open.

| Application object or property | Equivalent structure in this trial | Reconstruction and integrity check |
|---|---|---|
| Named Asset and exact revision | Asset linked by HAS_REVISION to the selected AssetRevision | Recover one owner and verify the requested instance. |
| Revision identity, type, lifecycle and ETag | Corresponding scalar properties on AssetRevision | Recover metadata separately from authored content. Validate the integer ETag atomically on save. |
| `content` | The revision’s owned Term and assignment structures | Assemble both collections, including empty collections. No extra payload entity. |
| `terms[i]` | Term node reached by OWNS_TERM at position i | Reconstruct parent identity from the owning revision. Reject ambiguous parentage. Resolve local IDs within that owner. |
| Term ID, canonical wording, definition and form | Same-named properties on that Term node | Return one complete Term. The canonical binding is implicit in the record. |
| `synonymAssignments[j]` | SYNONYM at position j from source Term node to target Term node | Reconstruct both IDs and their common owner. Reject cross-revision links and unresolved endpoints. Verify positions and multiplicity. |

Only the persistence implementation and its independent verification tools need the physical details. Application readers return complete Grain objects. A physical redesign preserving the application contract should require no changes to consumers. The engine must stay Asset Type agnostic. This example supplies no Taxonomy-specific persistence code.

## Review cases

| Case | Expected result |
|---|---|
| First legitimate entry | Define *walk* with no assignments. It is complete without a second Term. |
| Undefined target | A bare string *strolling* carries no definition. An editor can offer creation of a complete Term before assignment. |
| Edit A | Remove t1 → t3. Reverse lookup of *walking* yields *on foot* alone. |
| Edit B, starting from the same original | Remove t2 → t3. Reverse lookup yields *walk* alone. |
| Hidden loss | Both edits leave four Terms, three assignments and two distinct target spellings. A verifier comparing only counts or spellings cannot distinguish them. Compare exact pairs. |
| Remove every incoming use of t3 | The Term *walking* and its definition remain. The inverse lookup returns an empty collection. |
| Stale or interrupted save | The entire previous committed state survives. Check membership, positions, audit fields and token independently. |
| Unrelated revision | Reuse the sample local IDs under another owner. A cross-revision relationship fails verification. A normal update leaves that owner untouched. |

**Next review.** Agree the concrete application contract and unfinished-draft representation before adopting identifiers, constraints or migration scripts. [Question 13](../../a3.delta.md#6-how-to-reopen-question-13) remains open. Use the [boundary test strategy](../../a3.graph-boundary-tests.md) to test physical facts independently of application round trips.
