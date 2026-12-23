# A3 Stage 1 — Schema Editor — Requirements Capture

**Status:** Requirements captured; awaiting joint review.  
**Date:** 19 December 2026

## 1. Purpose and method

Stage 1 concerns the Schema Editor. A stage identifies an initiative, not a phase. Each initiative follows four phases: (1) Requirements Capture, (2) Feature Review and Synthesis, (3) Implementation and Validation Planning, (4) Implementation, Refinement, Validation and Signoff. Repeat for the next initiative only after signoff. The three documentary deliverables follow `a3-stage{n}-{initiative}-{deliverable}.md`, with deliverables `requirements-capture`, `feature-list` and `implementation-plan`.

This document preserves the discovery discussion, including decisions, rejected approaches and candidate capabilities. It is not the synthesised feature list or an implementation backlog. Feature identifiers retain their conversational numbering for traceability. Placement and implementation dependencies remain subject to Phase 2.

The Workbench helps developers engineer reliable structured output. The Schema Editor must accommodate different starting points, levels of experience and sequences of activity without dictating a single design style. The developer owns the design; the Workbench supplies construction capabilities, evidence, knowledge and assistance.

## 2. Design principles discovered

- Respect the developer's current expression of understanding. Inline structures are legitimate; repetition does not establish conceptual equivalence. Do not silently refactor.
- Proactive observation is welcome; proactive intervention is not. Opportunities are not warnings.
- Support preparation beforehand (mise en place) and construction at the point of need using the same capabilities, not separate editor modes.
- Symmetry is valuable but does not automatically justify implementation effort. Expand a reference inline as the structural inverse of extracting a definition; this is not necessarily conventional editor Undo.
- Publication and acquisition copy content. Acquired definitions are detached from the Library and wholly owned by the local Schema. No continuing Library dependency or automatic propagation of changes. Provenance may inform future insights without changing ownership.
- Save means preserve my work; seal means accept my work as valid. A developer must be able to leave work immediately, even with unresolved references or unfinished design. Syntactically valid but structurally invalid content may persist as a draft. Sealing enforces integrity.
- Knowledge density must not dictate visual density. Subtle, obvious and non-invasive are design requirements, not user preferences. Do not add visibility switches to compensate for poor presentation.
- Distinguish knowledge locality (what an insight relates to) from presentation locality (where it appears). Aggregate knowledge from many sources without suffocating the developer under visual dust.
- Reuse multipurpose participants behind the curtain. A capability is not necessarily a new tool. The Design Buddy and Free Text Query Aid are candidate delivery mechanisms, not a reason to build dedicated tools for every use case.
- The Design Buddy proposes; the developer decides; the editor applies. Explainability is intrinsic and collapsible out of the box. Proposals may be discussed and refined before acceptance.
- Use experiments to establish whether specialised conversion mechanisms are warranted. Do not infer a contract from an example as though it were authoritative.
- Keep structural validation distinct from semantic appraisal. Semantic review is not a sealing gate.

## 3. Journey inventory and disposition

| ID | Starting point | A3 disposition |
|---|---|---|
| J1 | Idea in the developer's head | Direct, definition-first, hybrid or collaborative construction |
| J2 | Existing reusable definitions | Acquire into local Schema; defer Library-initiated push |
| J3 | Existing application JSON | Design Buddy test case; no dedicated reverse engineering |
| J4 | Existing JSON Schema | Design Buddy test case; review evidence before dedicated conversion |
| J5 | OpenAPI / Swagger | Design Buddy test case; no dedicated import initially |
| J6 | Native Workbench Schema | Deterministic native import into draft |
| J7 | Earlier sealed Schema revision | Read-only inspection and existing revision cloning |

### J1 — Direct and collaborative construction

Construct nested properties without needing reusable definitions or `$ref`. The developer may create definitions first, extract repeated patterns later, or use the Design Buddy at any meaningful grain. Repeated structural patterns can be identified passively. The explicit action `[Convert Repeated Property Patterns to $refs]` should let the developer select occurrences, name the definition and inspect changes before applying them. `[Expand Reference Inline]` detaches the selected use without altering other references. Renaming a definition preserves references atomically. Deleting a referenced definition is allowed during draft work; unresolved references become visible and prevent sealing. Unused definitions are legitimate, including in sealed content.

The developer can publish a local definition (for example `InterpretationProperty`) to the Domain Library without removing or changing the original. Acquisition may occur independently or while adding a property. At that point the editor can support inline definition, reference to an existing definition, acquisition and reference, or creation and reference of a new local definition.

### J2 — Library-led construction

The underlying requirement is satisfied by creating/opening a Schema draft and pulling definitions into it. A push from the Library would require destination resolution, eligibility checks, collision handling and navigation; defer it in A3. A Schema is Domain-owned, not Experiment-owned. An ExperimentRevision pins a sealed SchemaRevision. The one-draft-per-Asset rule is established; the number of draft Experiments was not settled in this discussion.

### J3–J5 — External material

An application JSON instance establishes observed structure, not requiredness, constraints, intended types or the developer's information contract. An external JSON Schema is a formal specification but may contain unsupported constructs. OpenAPI additionally requires selecting relevant endpoints, request/response shapes and components. These are three distinct Design Buddy test categories. Evaluate actual capability and review outcomes before deciding whether dedicated conversion is justified. Do not assume the Buddy can already handle them reliably.

### J6 — Native interchange

Native Workbench IP warrants a deterministic path. Proposed common export envelope: `assetType`, `definitionVersion`, `workbenchBuildVersion`, `content`. The build stamp is inexpensive descriptive provenance, not a compatibility dependency; it may be deprecated if unused. Asset revision version is distinct from both build and content definition versions. Compatibility uses the established Asset Type definition version mechanism (`compatibleFromVersion`). Import replaces whole draft content with explicit confirmation, not merge. Failed syntax or compatibility checks leave the existing draft untouched. Valid JSON may contain validation issues; normal diagnostics expose them and sealing enforces validity. The Asset identity remains unchanged. Apply the mechanism across all seven Asset types.

### J7 — Historical construction

Inspect compatible sealed revisions in the normal editor, read-only. Create a draft from the latest sealed revision or clone an exact earlier revision using the existing lifecycle mechanism, preserving derivation provenance. Sealed source content remains immutable. Existing one-draft rules continue to apply.

## 4. Contextual Insights and collaborative assistance

Knowledge may relate to a text span, attribute value, property, object, definition, relationship, collection or entire Schema. Candidate presentation sites include inline spans, left/right gutters, background highlighting, adjacent indicators, expandable regions, split panels, bottom panels, status lines and scrollbar markers. The existing document-search highlighting technique is a useful visual precedent: highlight the precise span without inserting content or disrupting formatting. A gutter magic wand and span highlight may complement one another. These are playground candidates, not selected designs.

Standardise visual identity and interaction conventions, not physical placement. A single indicator at a presentation site aggregates multiple insights; hover/selection can reveal progressively richer detail. Validation diagnostics and opportunities must remain distinguishable. Continuous compact validation summary, issue details and navigation are agreed. Example: `Schema: INVALID · 3 unresolved references · 2 missing required values`.

Potential discovery includes repeated structures, similar local property and Library definition names, intended meaning, relevant Standards, newer originating Library material and experimental findings. Exact-name, similarity, structural and semantic matching are candidate techniques, not implementation commitments. Explicit semantic Library search may be delivered through the Free Text Query Aid.

The Design Buddy supports initial and localised construction, capability discovery for inexperienced developers, and semantic review at meaningful grains. A graduate may discover Library acquisition and `$ref` through solving a problem rather than learning the feature inventory first. Candidate proposals include rationale, supporting knowledge/provenance, relevant alternatives and implications, with collapsible detail. These sections are illustrative, not a prescribed response schema. Accept or decline a whole proposal; discuss and refine if necessary. Partial acceptance is deferred. Before/after comparison is provisionally desirable, subject to the Delta study.

Semantic review appraises meaning and fitness against Domain Capability, Purpose, Scope and Boundaries and available knowledge. It may identify omissions, inappropriate representations or responsibility allocation questions. It is not an authoritative verdict. Obtain a fresh appraisal when needed rather than retaining and resurfacing stale reviews as annotations; the Schema, context and Buddy version may have changed. This does not preclude controlled experimental evidence capture for improving the Buddy.

## 5. Numbered design decisions

| Q | Subject | Resolution |
|---|---|---|
| 1 | Unused local definitions | Allow, including at seal; show reference counts without mandatory housekeeping. |
| 2 | Rename definition | Atomically preserve all affected references; detach at point of use if independence is wanted. |
| 3 | Delete referenced definition | Revised from blocking deletion to allowing invalid draft states; immediate diagnostics, integrity at seal. |
| 4 | Validation visibility | Persistent compact summary, expandable issues and navigation. |
| 5 | Insight presentation | Common visual identity and interactions; adaptive sites/grains; explore highlighting and wand. |
| 6 | Progressive disclosure | Aggregate insights into one indicator per presentation site. |
| 7 | Visibility controls | Reject category switches as a remedy for intrusive design. |
| 8 | Semantic Library discovery | Yes; reuse multipurpose participants rather than dedicated tools by default. |
| 9 | Initial collaborative construction | Design Buddy proposes candidate Schema; explicit acceptance. |
| 10 | Collaborative construction at any grain | Yes; also helps inexperienced developers discover capabilities. |
| 11 | Design rationale | Always provide collapsible explainability. |
| 12 | Partial acceptance | Not in A3; discuss, refine, accept or decline whole proposal. |
| 13 | Before/after review | Provisionally yes; broader Delta study required. |
| 14 | Semantic review | Yes, at meaningful grains; appraisal need not propose changes. |
| 15 | Retain review at locality | No requirement to retain/re-present stale appraisal; review afresh when needed. |
| 16 | Wider journey awareness | Valuable; belongs to separate Lifecycle and Workflow study. |
| 17 | Library-led push | Defer after considering effort and destination resolution; pull satisfies requirement. |
| 18 | Example JSON inference | Design Buddy test case, not dedicated reverse engineering. |
| 19 | External JSON Schema import | Defer as Buddy test case; review outcomes. |
| 20 | OpenAPI / Swagger | Same evidence-led disposition. |
| 21 | Native import | Worth implementing for native Workbench content; draft validation rules apply. |
| 22 | Native metadata | Include type, definition version, build provenance and content; compatibility not build-based. |
| 23 | Import replacement | Whole-content replacement with confirmation; preserve draft on failed checks. |
| 24 | Inspect before clone | Reuse normal editor in read-only mode for compatible sealed revisions. |

## 6. Captured feature catalogue and journey matrix

The following preserves F01–F61. Journey applicability is a first-pass synthesis for review, not a final allocation. J3–J5 are test cases, not dedicated implementation requirements. `E` = essential to direct journey; `O` = optional capability; `P` = passive; `C` = conditional on chosen operation; `T` = candidate capability exercised in Buddy tests; `—` = not specifically required. Generic features can apply beyond the journeys marked here. Candidate providers are not final architecture allocations.

| ID | Captured capability | Candidate provider | J1 | J2 | J3 | J4 | J5 | J6 | J7 |
|---|---|---|---|---|---|---|---|---|---|
| F01 | Define a Schema property inline, with its structure written directly at the point of use. | Editor | E | O | — | — | — | O | O |
| F02 | Build nested objects and arrays within a Schema, including the properties of objects inside arrays. | Editor | E | O | — | — | — | O | O |
| F03 | Define a named structure once in a Schema so multiple properties can reuse it. | Editor | O | O | — | — | — | O | O |
| F04 | Use `$ref` in a Schema property to refer to an existing definition in the same Schema. | Editor | O | O | — | — | — | O | O |
| F05 | Detect repeated property structures as the developer edits a Schema, leaving the draft unchanged. | Editor / discovery | P | P | — | — | — | P | P |
| F06 | Let the developer select repeated Schema property structures, name a shared local definition and replace only the selected structures with `$ref` references. | Editor | O | O | — | — | — | O | O |
| F07 | Preview the proposed local definition and every affected Schema property before the developer approves conversion to `$ref`. | Editor | C | C | — | — | — | C | C |
| F08 | Replace one Schema property’s `$ref` with an independent inline copy of the referenced structure, leaving other uses unchanged. | Editor | O | O | — | — | — | O | O |
| F09 | Subtly highlight repeated Schema property structures that could share a definition without changing the JSON or its layout. | Editor | P | P | — | — | — | P | P |
| F10 | Jump between Schema properties that match a selected structural pattern so the developer can compare potential uses of a shared definition. | Editor | O | O | — | — | — | O | O |
| F11 | Publish a copy of a local Schema definition to the Domain Library while keeping the original intact in the Schema. | Editor / Library | O | O | — | — | — | O | O |
| F12 | Browse reusable definitions in a Library to find structures suitable for the current Schema. | Editor / Library | O | E | — | — | — | O | O |
| F13 | Preview the contents of a Library definition before deciding whether to copy it into the current Schema. | Editor / Library | O | O | — | — | — | O | O |
| F14 | Copy a Library definition into the current Schema so the developer can edit it independently and later Library changes cannot alter it. | Editor / Library | O | E | — | — | — | O | O |
| F15 | Copy a Library definition into the Schema in advance, without having to create a property that uses it. | Editor / Library | O | O | — | — | — | O | O |
| F16 | While defining a Schema property, copy a reusable definition from a Library into the Schema and set the property’s `$ref` to the local copy. | Editor / Library | O | O | — | — | — | O | O |
| F17 | Create a named definition directly in the Schema before adding any properties that use it. | Editor | O | O | — | — | — | O | O |
| F18 | While defining a Schema property, create a new local definition from scratch and set the property’s `$ref` to it. | Editor | O | O | — | — | — | O | O |
| F19 | Show how many references point to each local Schema definition, including zero for unused definitions. | Editor | P | P | — | — | — | P | P |
| F20 | From a local Schema definition, jump to each property that references it. | Editor | O | O | — | — | — | O | O |
| F21 | Rename a local Schema definition and update every affected `$ref` in the same operation so all references still resolve. | Editor | O | O | — | — | — | O | O |
| F22 | Allow the developer to delete a local definition from a Schema draft even if some properties still reference it. | Editor | O | O | — | — | — | O | O |
| F23 | Immediately flag each `$ref` in a Schema draft whose target definition cannot be found. | Validation / editor | P | P | — | — | — | P | P |
| F24 | Jump from an unresolved reference diagnostic to the exact `$ref` that needs attention in the Schema draft. | Editor | O | O | — | — | — | O | O |
| F25 | Let the developer save and reopen an incomplete or invalid Schema draft without first resolving validation issues. | Asset lifecycle | E | E | — | — | — | E | E |
| F26 | Prevent sealing a Schema draft until it passes all required integrity checks, including reference resolution. Unused definitions are permitted. | Asset lifecycle | E | E | — | — | — | E | E |
| F27 | Keep a compact summary of the Schema draft’s validation status and issue counts visible and up to date during editing. | Validation / editor | P | P | — | — | — | P | P |
| F28 | Expand the Schema validation summary to inspect individual issues in the current draft. | Editor | O | O | — | — | — | O | O |
| F29 | Jump from a selected Schema validation issue to the affected part of the draft. | Editor | O | O | — | — | — | O | O |
| F30 | While the developer edits a Schema property, identify potentially relevant Library definitions, such as those with similar names. | Knowledge Backbone | P | P | — | — | — | P | P |
| F31 | Inspect a suggested Library definition alongside the Schema property it may suit before deciding whether to reuse it. | Editor / Library | O | O | — | — | — | O | O |
| F32 | Identify exactly which part of a Schema each Contextual Insight concerns, from a single value or text span to the entire Schema. | Knowledge Backbone | P | P | — | — | — | P | P |
| F33 | Signal available Contextual Insights in the Schema Editor without interrupting typing, shifting the JSON or obscuring validation errors. | Working surface | P | P | — | — | — | P | P |
| F34 | Show a brief summary of available Contextual Insights for the selected part of a Schema so the developer can judge their relevance. | Working surface | O | O | — | — | — | O | O |
| F35 | Let the developer investigate a Schema insight in detail and examine the supporting knowledge behind it. | Working surface | O | O | — | — | — | O | O |
| F36 | Group Contextual Insights from different sources by the exact Schema element they concern so the developer can consider them together. | Knowledge Backbone | P | P | — | — | — | P | P |
| F37 | Show a single indicator at each location in the Schema Editor even when several insights are available there. | Working surface | P | P | — | — | — | P | P |
| F38 | Let the developer move from a Schema insight indicator to a summary and then to supporting detail on demand. | Working surface | O | O | — | — | — | O | O |
| F39 | Let the developer describe what a Schema property should mean and find relevant Library definitions without knowing their names. | Query Aid / Backbone | O | O | T | T | T | O | O |
| F40 | Let the developer tell the Design Buddy in plain language what JSON the application needs the model to return. | Design Buddy | O | O | T | T | T | O | O |
| F41 | Have the Design Buddy propose an initial Schema from the developer’s description of the intended JSON output. | Design Buddy | O | O | T | T | T | O | O |
| F42 | Let the developer inspect a Schema proposed by the Design Buddy and ask questions about its design before accepting it. | Design Buddy | O | O | T | T | T | O | O |
| F43 | Let the developer refine a proposed Schema through discussion with the Design Buddy while the working draft remains unchanged. | Design Buddy | O | O | T | T | T | O | O |
| F44 | Apply a Design Buddy proposal to the Schema draft only when the developer accepts the whole proposal. Declining leaves the draft unchanged. | Editor | C | C | T | T | T | C | C |
| F45 | Let the developer work with the Design Buddy on a selected part of a Schema, such as a single property or nested object. | Design Buddy | O | O | T | T | T | O | O |
| F46 | Have the Design Buddy propose a structural change confined to the selected part of the Schema for the developer to review. | Design Buddy | O | O | T | T | T | O | O |
| F47 | Have the Design Buddy explain which Workbench capabilities could help with the current Schema task, such as Library acquisition or local references. | Buddy / Backbone | O | O | T | T | T | O | O |
| F48 | Have the Design Buddy use existing Workbench actions to carry out a Schema change the developer has approved. | Buddy / editor | C | C | T | T | T | C | C |
| F49 | Include the Design Buddy’s reasons for every proposed Schema change so the developer can assess the design choice. | Design Buddy | C | C | T | T | T | C | C |
| F50 | Let the developer expand or collapse the explanation that accompanies every Design Buddy proposal in the Schema Editor. | Working surface | C | C | T | T | T | C | C |
| F51 | Show which knowledge informed a Design Buddy Schema proposal and where it came from so the developer can check its basis. | Backbone / Buddy | C | C | T | T | T | C | C |
| F52 | Let the developer request a fresh Design Buddy review of the meaning of a selected Schema element or the whole Schema. | Design Buddy | O | O | T | T | T | O | O |
| F53 | Have the Design Buddy assess how well the Schema represents the Domain’s Capability, Purpose, Scope and Boundaries using available contextual knowledge. | Design Buddy | C | C | T | T | T | C | C |
| F54 | Have the Design Buddy explain why a Schema design may be unsuitable, even when the review offers no proposed change. | Design Buddy | C | C | T | T | T | C | C |
| F55 | Export native Workbench Asset content with its Asset Type, definition version and originating Workbench build version for provenance. | Asset interchange | O | O | — | — | — | O | O |
| F56 | Import native Workbench content into an existing Asset draft while retaining the destination Asset’s identity. | Asset interchange | — | — | — | — | — | E | — |
| F57 | Check whether the imported definition version falls within the Asset Type’s supported range. The originating Workbench build is informational. | Asset interchange | — | — | — | — | — | E | C |
| F58 | Run the normal Asset validation checks on imported content and show issues the developer can repair in the draft before sealing. | Editor / validation | — | — | — | — | — | E | — |
| F59 | Require explicit confirmation before a native Workbench import replaces the entire contents of an Asset draft. | Asset interchange | — | — | — | — | — | C | — |
| F60 | Leave the existing Asset draft untouched if a native import fails JSON syntax or definition compatibility checks. | Asset interchange | — | — | — | — | — | E | — |
| F61 | Open a compatible sealed Asset revision read-only in its usual editor so the developer can inspect it before deciding whether to clone it. | Generic editor | O | O | — | — | — | O | E |

F32–F38 and F47–F51 have broader Workbench applicability; F55–F61 concern generic Asset capabilities, not just Schema. F20 was proposed as a natural extension of counts. Existing cloning, creation and lifecycle capabilities are prerequisites rather than newly numbered features. The matrix deliberately retains overlaps (e.g. F14–F16 and F03/F17) for Phase 2 synthesis. J7 optional editing capabilities apply after cloning, not to sealed content.

## 7. Deferred and cross-cutting studies

### Delta

A dedicated study is needed for identifying change, meaningful representation, alignment, visualisation and interpretation. Use cases include local refactoring, Buddy proposals, Asset revisions, Library-origin comparisons, Experiment configuration and outcomes, analysis findings and reflexive improvement. A correct raw diff may communicate change poorly. Read-only aligned before/after review is provisionally desirable; no interactive merge or partial acceptance in A3 from this discussion.

### Lifecycle and Workflow

The spaces between activities should be as informed and vibrant as activities themselves. Explore readiness, uncertainty, downstream Asset usage, experimental outcomes, historical context and temporal relationships. Live Timeline, GitGraph and Gantt are candidate visualisations, not lifecycle changes. This is a separate design study, not a Schema Editor wizard requirement.

### Visual playground

Explore contextual indicators at different sites and grains, precise span highlighting, gutter markers, split panels and progressive disclosure. Preserve content and layout; do not prescribe iconography or algorithms before experimentation.

### Explicitly deferred

Library-initiated push; dedicated external JSON/JSON Schema/OpenAPI conversion pending Buddy evidence; partial proposal acceptance; native merge; category visibility switches (rejected, not a backlog item); historical semantic review annotations (not required). No automatic refactoring, Library synchronisation or proposal application.

## 8. Phase boundary and review

The next phase reviews and synthesises the catalogue into `a3-stage1-schema-editor-feature-list.md`: consolidate duplicates, distinguish atomic and glue capabilities, establish ownership/placement and dependencies, and agree scope. Only after that review produce `a3-stage1-schema-editor-implementation-plan.md` with increments and validation criteria. Implementation, refinement, validation and joint signoff complete Stage 1.

This capture is based on the requirements discussion, not a fresh inspection of the project baseline. It does not change existing code, lifecycle rules or implementation priorities. The matrix applicability and candidate providers are editorial synthesis for joint review; unresolved implementation choices remain open.
