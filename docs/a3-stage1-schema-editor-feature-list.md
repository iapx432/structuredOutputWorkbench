# A3 Stage 1 — Schema Editor — Feature List

**Phase:** 2 — Feature Review and Synthesis  
**Status:** Proposed synthesis for joint review; layered delivery annotations added; not an implementation plan  
**Date:** 19 December 2026  
**Source:** [Stage 1 Requirements Capture](a3-stage1-schema-editor-requirements-capture.md), accepted by the developer.

## 1. Purpose

Translate the captured requirements into a coherent set of capabilities, without losing the reasons for them. The 61 captured feature identifiers (F01–F61) remain stable source references. The identifiers below identify synthesised capabilities, not implementation order, modules or separate tools. Each description stands independently.

Stage 1 is the Schema Editor initiative. Phase 2 establishes feature scope, responsibility, placement and logical dependencies; Phase 3 will establish implementation increments and validation criteria. No implementation or signoff is implied by this document.

## 2. Design boundaries

- The developer owns the Schema design. Inline structures, unused definitions and different construction sequences are legitimate. Observation must not silently become intervention.
- Save preserves syntactically valid unfinished work; seal accepts validated content. Unresolved references are permitted in drafts but not sealed revisions.
- A Schema belongs to its Domain, not an Experiment. Experiments pin exact sealed revisions. Library acquisition creates independent local content, not a runtime dependency.
- Knowledge density must not dictate visual density. Contextual information must be subtle, obvious and non-invasive without category visibility switches.
- Design Buddy proposes; developer decides; editor applies. Explainability is collapsible out of the box. Semantic review is advisory, not a sealing requirement.
- Reuse multipurpose participants and common Asset capabilities. A feature is not necessarily a new tool.

## 3. Synthesised feature catalogue

**Classification:** A = atomic user-facing capability; G = glue composing capabilities; P = passive awareness; S = shared supporting capability. These classifications are proposed design aids, not architectural implementation contracts. Dependencies refer to capabilities needed to fulfil the described behaviour, not a delivery schedule.

### 3.1 Schema construction and local references

| ID | Standalone capability description | Class | Proposed provider / working surface | Capture references | Logical dependencies | Delivery layer(s) |
|---|---|---|---|---|---|---|
| SC01 | Construct and edit inline Schema properties, including nested objects and arrays, without requiring reusable definitions or references. | A | Schema Editor | F01–F02 | AS01, VA01 | L1 |
| SC02 | Create and edit named reusable definitions within a Schema independently of constructing the properties that may reference them. | A | Schema Editor | F03, F17 | AS01, VA01 | L1 |
| SC03 | Set a Schema property's `$ref` to an existing local reusable definition. | A | Schema Editor | F04 | SC02 | L1 |
| SC04 | While constructing a Schema property, create a new local reusable definition and set the property's `$ref` to that definition without losing the current editing context. | G | Schema Editor | F18 | SC02, SC03 | L1 |
| SC05 | Identify repeated structural patterns within a Schema and subtly highlight candidate occurrences for reuse without changing the Schema or implying that repetition is a defect. | P | Structural discovery / Schema Editor | F05, F09 | KI01, KI02 | L1 + L5+ (extension) |
| SC06 | Navigate between Schema locations containing matching structural patterns to investigate potential reuse. | A | Schema Editor | F10 | SC05 | L1 |
| SC07 | Convert developer-selected repeated Schema structures into references to a named local definition, after previewing and explicitly approving the proposed changes. | G | Schema Editor | F06–F07 | SC02, SC03, SC05, RV01 | L1 |
| SC08 | Expand a selected Schema `$ref` into independent inline content while leaving the original definition and its other references unchanged. | A | Schema Editor | F08 | SC01, SC03 | L1 |
| SC09 | Display the number of references to each local Schema definition, including zero, without treating unused definitions as invalid. | P | Schema Editor | F19 | VA01 | L1 |
| SC10 | Navigate from a local Schema definition to the locations that reference it. | A | Schema Editor | F20 | SC09 | L1 |
| SC11 | Rename a local Schema definition and atomically update every affected local reference so that the rename preserves referential integrity. | A | Schema Editor | F21 | SC02, SC03 | L1 |
| SC12 | Delete a local Schema definition during draft editing, including a referenced definition, while exposing any resulting unresolved references through normal validation. | A | Schema Editor | F22–F23 | VA01, VA02 | L1 |

SC07 and SC08 support movement towards and away from abstraction. Expansion is a structural inverse, not a general Undo mechanism. Structural equality does not prove conceptual equivalence. Refactoring must preserve the developer's intended structure; unsupported or recursive reference expansion needs explicit handling rather than silent approximation (open design detail).

### 3.2 Library publication and acquisition

| ID | Standalone capability description | Class | Proposed provider / working surface | Capture references | Logical dependencies | Delivery layer(s) |
|---|---|---|---|---|---|---|
| LI01 | Publish a copy of a named local Schema definition to the Domain Library without removing or modifying the original definition or its references. | A | Schema Editor / Domain Library | F11 | SC02, Library storage | L1? |
| LI02 | Browse and preview reusable definitions available in the Domain Library from the Schema editing context before deciding whether to acquire them. | A | Library discovery / Schema Editor | F12–F13, F31 | Library storage | L1? |
| LI03 | Acquire a reusable definition from the Domain Library into the local Schema as an independently owned editable copy, including acquisition before property construction. | A | Schema Editor / Domain Library | F14–F15 | LI02, SC02 | L1? |
| LI04 | While defining a Schema property, acquire a reusable definition from the Domain Library into the local Schema and set the property's `$ref` to the local copy. | G | Schema Editor | F16 | LI03, SC03 | L1? |
| LI05 | Discover potentially relevant Library definitions while editing a Schema property and make the opportunity visible without interrupting or changing the developer's work. | P | Knowledge Backbone / Schema Editor | F30–F31 | LI02, KI01, KI02 | L3 + L5+ |
| LI06 | Find Library definitions by their intended meaning, not merely their names, in response to an explicit developer enquiry. | A | Ada / Knowledge Backbone (candidate allocation) | F39 | LI02, Library discovery | L3 + L4 |

Publication and acquisition are copy operations. No automatic synchronisation or continuing ownership by the Library. Provenance is desirable for future knowledge discovery, but its representation remains open. Name collisions and definitions with local dependencies require a reviewed copy policy; no silent overwrite or dangling reference creation by an acquisition operation is assumed. Library-initiated push is deferred.

### 3.3 Validation and Asset lifecycle

| ID | Standalone capability description | Class | Proposed provider / working surface | Capture references | Logical dependencies | Delivery layer(s) |
|---|---|---|---|---|---|---|
| VA01 | Continuously validate the current Schema draft against its applicable native content contract, including unresolved references, and produce diagnostics associated with affected locations. | S | Asset-type validation | F23, F27, F58 | Authoritative content definition | L1 |
| VA02 | Present a compact continuous Schema validation summary, highlight affected locations, expose individual diagnostic details and navigate directly to the associated content. | P/A | Schema Editor / shared diagnostic presentation | F23–F24, F27–F29 | VA01 | L1 |
| AS01 | Persist syntactically valid Schema draft content even when incomplete or structurally invalid, preserving the developer's work without requiring repair before leaving the editor. | S | Generic Asset lifecycle | F25 | Asset persistence | L1 |
| AS02 | Seal a Schema draft only after successful authoritative validation, preserving the resulting immutable revision and its established version and provenance metadata. | S | Generic Asset lifecycle / asset-type validation | F26 | AS01, VA01 | L1 |
| AS03 | Export native Asset content with its asset type, content definition version and Workbench build version as descriptive interchange metadata. | A | Generic Asset interchange | F55 | Asset content and metadata | L1 |
| AS04 | Import compatible native Asset content into an editable draft as an explicitly confirmed whole-content replacement, preserving the Asset identity and leaving the existing draft untouched if syntax or compatibility checks fail. | A | Generic Asset interchange | F56–F57, F59–F60 | AS01, content compatibility contract | L1 |
| AS05 | Validate imported native Asset content using the same diagnostics and sealing requirements as content constructed directly in the editor. | S | Generic Asset interchange / validation | F58 | AS04, VA01, VA02, AS02 | L1 |
| AS06 | Inspect a compatible sealed Asset revision in the normal content editor in read-only mode, including navigation of its definitions and references where applicable. | A | Generic Asset editor / lifecycle | F61 | Content compatibility contract, editor rendering | L1 |

AS03–AS06 are generic across Asset types, with Schema as the first consumer. The native envelope contains `assetType`, `definitionVersion`, `workbenchBuildVersion`, `content`; compatibility depends on definition version, not build version. Existing Asset creation, one-draft policy, cloning and derivation provenance are prerequisites, not new requirements invented here. Sealed revisions cannot be edited; J7 editing occurs only after cloning. The exact persistence gesture and handling of transient invalid JSON text remain to be reviewed; the requirements guarantee persistence of syntactically valid drafts.

### 3.4 Contextual knowledge delivery

| ID | Standalone capability description | Class | Proposed provider / working surface | Capture references | Logical dependencies | Delivery layer(s) |
|---|---|---|---|---|---|---|
| KI01 | Associate discovered contextual knowledge with an identifiable target locality, from a text span or property value to a definition, relationship, collection or whole Schema, independently of its presentation site. | S | Knowledge Backbone | F32 | Locality resolution | L3 |
| KI02 | Aggregate multiple contextual insights at a presentation site into a single subtle indicator, keeping opportunities visually distinct from validation diagnostics and preserving editor content and layout. | P | Knowledge Backbone / working surface | F33, F36–F37 | KI01 | L5+ |
| KI03 | Reveal compact summaries of contextual insights associated with a selected indicator and progressively disclose their individual details without overwhelming the working surface. | A | Shared insight presentation | F34, F38 | KI02 | L5+ |
| KI04 | Open a deeper investigation of contextual knowledge associated with a Schema locality while preserving access to the developer's working context. | A | Shared investigative presentation | F35 | KI03 | L5+ |

Physical placement remains a playground question: precise span highlighting, gutter markers, adjacent icons, panels and status-line summaries are candidates. No category visibility switches. Discovery algorithms are not selected by this feature list. Deterministic local structural discovery need not depend on an LLM or on completion of the full Knowledge Backbone.

### 3.5 Design Buddy and proposal review

| ID | Standalone capability description | Class | Proposed provider / working surface | Capture references | Logical dependencies | Delivery layer(s) |
|---|---|---|---|---|---|---|
| DB01 | Accept a natural-language description of intended structured output and propose an initial candidate Schema for developer inspection rather than automatically modifying the draft. | A | Design Buddy | F40–F41 | Relevant Domain context, proposal representation | L5+ |
| DB02 | Accept a developer enquiry at a selected Schema locality and propose a localised structural amendment informed by the surrounding Schema and relevant available knowledge. | A | Design Buddy | F45–F46 | KI01, proposal representation | L5+ |
| DB03 | Allow the developer to inspect, discuss and iteratively refine a candidate Schema or structural amendment before accepting or declining the complete proposal. | A | Design Buddy | F42–F43 | DB01 or DB02 | L5+ |
| DB04 | Discover existing Workbench capabilities relevant to the developer's design intent and explain how those capabilities can help, including Library acquisition and local references. | S | Design Buddy / Knowledge Backbone | F47 | Capability discovery, relevant context | L5+ |
| DB05 | Apply an explicitly accepted complete Design Buddy proposal to the editable Schema through existing Workbench capabilities, without silently changing content or requiring a specialised partial-acceptance editor. | G | Schema Editor / Design Buddy | F44, F48 | DB03, relevant editing capabilities, RV01 | L5+ |
| DB06 | Accompany Design Buddy proposals with collapsible explanations of the rationale, supporting knowledge and provenance, including relevant alternatives and implications where appropriate. | S | Design Buddy / shared explanation presentation | F49–F51 | Relevant proposal and supporting context | L5+ |
| DB07 | Perform a requested semantic appraisal of a Schema or selected locality against intended purpose, scope, boundaries and available knowledge, returning explainable observations without requiring a proposed amendment. | A | Design Buddy | F52–F54 | Relevant Domain context, DB06 explanation capability | L5+ |
| RV01 | Present a read-only preview of proposed Schema changes before developer approval, focusing on affected content and clearly communicating additions, removals and modifications. | S | Editor / candidate shared comparison visualisation | F07, F44; Q13 | Proposed change and current content | L1 + L5+ |

RV01 captures the required review of refactoring and the provisional desirability of aligned before/after proposal comparison. The broader Delta study remains open; no interactive merge or selective acceptance. A fresh semantic review is requested when needed; no requirement for historical review annotations. Experimental capture of Buddy behaviour is a separate concern. Proposal application must respect the current draft and normal validation; handling intervening edits is an open design question.

## 3A. Coordinated delivery matrix

**Stage | Layer | Brick** identifies a unit of delivery. A brick has a bounded responsibility, explicit dependencies, connection points, observable acceptance criteria, evidence and a signoff decision. Dependencies determine which brick can be undertaken next.

The complete catalogue remains the requirements-derived capability inventory. Layer annotations are a delivery projection, not a reduction of scope. Stage identifies the initiative, layer identifies the horizontal architectural capability, and phase identifies the design-cycle activity. A brick is a bounded, independently validatable unit of change selected from the intersection of horizontal layers and vertical capability slices. A feature may contribute to multiple bricks or layers; its identifier and original description remain stable.

| Layer | Architectural scope | Boundary |
|---|---|---|
| L1 | Editors and persistence | Establish application and graph models, declarative correspondence, abstract acquisition, origin resolution, concurrent independent requests, graph reads and writes, physical inspection, naming, grain alignment, integrity, lifecycle and editing behaviour. Exclude documentation integration, KBS and its consumers. |
| L2 | Documentation integration | Add contextual documentation and help across the established editing environment. |
| L3 | Knowledge Backbone Service (KBS) | Establish knowledge acquisition, discovery, context resolution, composition and provenance contracts. |
| L4 | Ada (Free Text Query) | First small read-only KBS consumer; validate explicit enquiry and knowledge retrieval/synthesis without draft mutation. |
| L5+ | Subsequent capabilities | Contextual Insights, Design Buddy and other consumers; ordering not yet agreed. |

**Allocation legend:** L1? is a candidate Layer 1 allocation requiring review of whether minimal Domain Library storage and access are within the editing/persistence boundary. A plus between layers denotes staged contributions, not simultaneous implementation. L5+ is intentionally unnumbered beyond Layer 4. All individual allocations are proposed for joint review. Layer 2 has no dedicated captured feature ID; documentation integration is an agreed architectural layer, not a fabricated Schema requirement.

### Layer 1 foundation decision · 20 December 2026

The [grain, acquisition and persistence record](a3.grain.md) explains why the common acquisition path belongs in Layer 1. The [graph boundary test strategy](a3.graph-boundary-tests.md) separates application round trips from physical inspection.

| Feature connection | Foundation needed in Layer 1 |
|---|---|
| AS01, SC01–SC04 | A unified Asset write with type-specific declared mappings and a lossless application read of the exact draft. |
| VA01–VA02, AS02 | Distinguish representability at save from full validation at seal. Preserve incomplete drafts and report incompatible writes. |
| AS04–AS06 | Resolve compatible definitions and exact revision identity across replacement, read-only inspection and subsequent cloning. |
| KI01, LI05–LI06, DB01–DB07 | Later consumers benefit from the concept catalogue, abstract getter and origin resolution. Their user-facing functions keep their existing delivery layers. |

Coordinate independent acquisition requirements now. Neo4j is the first concrete origin. KBS integration, Ada and other consumer implementations retain their later layers. Physical graph readers supply independent evidence. The choice of the first brick remains open.

### Candidate vertical slices within Layer 1

The earlier P1–P6 examples below group possible work for Phase 3. Their identifiers remain for traceability. A group may split into several bricks. The graph boundary can be validated before an editor exists.

| Candidate brick | Catalogue references | Candidate independently observable exit evidence |
|---|---|---|
| P1 — Asset foundation and inline construction | AS01, SC01, VA01, VA02 | Create a Schema draft, edit nested content, persist and reopen the same revision; incomplete valid-JSON content survives and diagnostics identify its locality. Verify graph identity, ownership and read/write grain. |
| P2 — Local definitions and references | SC02–SC04, SC09–SC12, VA01–VA02, AS01 | Create, reference, rename and delete definitions; verify atomic rename, reference counts, navigation, unresolved-reference diagnostics and persistence. |
| P3 — Local structural refactoring | SC05–SC08, RV01 (local preview), AS01 | Detect matching structures, preview selected conversion, accept or decline, expand a reference and verify persisted content and unaffected references. |
| P4 — Revision lifecycle and inspection | AS02, AS06, VA01–VA02 | Reject invalid sealing, seal valid content, inspect read-only, clone exact revision and verify immutability and provenance. |
| P5 — Native interchange | AS03–AS05, AS01, AS02, VA01–VA02 | Export and import compatible content; reject incompatible or malformed input without changing the draft; verify replacement and normal validation. |
| P6 — Explicit Library copy operations (conditional) | LI01–LI04, SC02–SC04, AS01 | If included in L1, publish and acquire independent copies, browse/preview and reference local copies; verify collision/dependency policy and absence of live dependencies. |

Brick boundaries, order, exact acceptance criteria and prerequisites will be agreed in Phase 3. Shared features may be exercised in several bricks without duplicating their implementation or losing their original scope. The implementation plan must coordinate these bricks with the full catalogue and record the layer, feature IDs, concrete change scope, prerequisites, validation evidence and exit decision for each brick. Passing one brick does not imply completion of its layer or the whole initiative.

### Cross-layer dependency interpretation

- SC05–SC07: Layer 1 local deterministic structural discovery, highlighting, navigation and explicit refactoring must not depend on KBS or general Contextual Insights. The original KI01/KI02 logical links describe the eventual shared contextual presentation; later integration is an extension, not a prerequisite to the local route.
- RV01: Layer 1 requires a comprehensible local refactoring preview. Later Buddy proposal comparison extends its use; a general Delta framework is not a Layer 1 prerequisite.
- LI01–LI04: explicit copy/browse operations are candidates for a minimal local Library capability, not semantic discovery. Their allocation is unresolved; if excluded, preserve the features for a later brick.
- LI05: KBS discovery and later passive contextual delivery are separate contributions. LI06: KBS discovery and Ada's explicit read-only enquiry are separate contributions.
- KI01 belongs to KBS locality association; KI02–KI04 are later contextual presentation/interaction capabilities. Basic editor diagnostics and local navigation do not depend on them.
- DB01–DB07 remain later consumer capabilities. Do not implement speculative service interfaces or placeholder integrations in Layer 1.

## 4. Journey coverage

This matrix groups capabilities by meaningful activity rather than repeating 38 rows across seven journeys. J3–J5 are experimental use cases, not guaranteed import capabilities. E = essential for the indicated direct route; O = optional; P = passive; C = conditional on choosing the relevant activity; T = test case; — = not specifically required.

| Capability group | J1 Idea | J2 Library | J3 JSON | J4 JSON Schema | J5 OpenAPI | J6 Native | J7 Earlier revision |
|---|---|---|---|---|---|---|---|
| SC01–SC04 direct construction | E | O | — | — | — | O | O |
| SC05–SC12 reuse and reference management | O/P | O/P | — | — | — | O/P | O/P |
| LI01 publication | O | O | — | — | — | O | O |
| LI02–LI04 acquisition | O | E (LI02–03); O (LI04) | — | — | — | O | O |
| LI05–LI06 contextual/explicit discovery | P/O | P/O | T | T | T | P/O | P/O |
| VA01–VA02, AS01–AS02 draft and validation | E | E | C | C | C | E | E after clone |
| AS03 export | O | O | — | — | — | O | O |
| AS04–AS05 native import | — | — | — | — | — | E | — |
| AS06 historical inspection | O | O | — | — | — | O | E |
| KI01–KI04 contextual delivery | P/O | P/O | T | T | T | P/O | P/O |
| DB01–DB07 collaborative design and review | O/C | O/C | T | T | T | O/C | O/C |
| RV01 proposed change preview | C | C | T | T | T | C | C |

The direct J1 route does not require definitions or Buddy assistance; SC02–SC04 are optional within that group. J7 requires the existing clone mechanism for editing. J3–J5 only require normal draft validation if a candidate is accepted into a draft. Passive awareness in read-only inspection must not offer mutation of sealed content.

## 5. Responsibility and placement

| Participant / capability area | Owns | Does not own |
|---|---|---|
| Schema Editor | Local construction, references, explicit mutations, local navigation and presentation | Library ownership, independent semantic judgement |
| Asset lifecycle and interchange | Draft persistence, sealing, revision identity, compatibility and native transfer | Schema-specific design choices |
| Asset-type validation | Formal diagnostics and sealing validity | Semantic appropriateness |
| Domain Library | Reusable material and discovery access | Acquired local copies or runtime Schema resolution |
| Knowledge Backbone | Context resolution, discovery, aggregation and provenance | Automatic design changes |
| Design Buddy | Candidate structures, appraisal, discussion and explainability | Authority to mutate a draft without acceptance |
| Ada (Free Text Query) | Explicit knowledge enquiries including semantic Library discovery | A separate dedicated tool for every search use case |
| Shared visualisations | Comprehensible presentation of knowledge and proposed changes | Analysis or acceptance decisions |

These are responsibility boundaries, not prescribed JavaScript modules or services. The same working surface can invoke several participants. Shared capabilities should be developed to meet demonstrated needs rather than implementing a speculative general-purpose framework.

## 6. Logical dependency view

| Capability foundation | Dependent feature families |
|---|---|
| Domain and generic Asset identity/revision persistence | SC, AS, Library acquisition destination |
| Authoritative Schema content definition and validator | SC construction, VA diagnostics, AS sealing and compatibility |
| Local definition/reference resolution | SC03–SC12, LI04, relevant proposal application |
| Domain Library content and access contract | LI01–LI06 |
| Addressable localities and contextual delivery | SC05 presentation, LI05, KI, localised Buddy enquiries |
| Relevant context acquisition and participant contracts | LI06, DB capabilities |
| Proposed change representation and review | SC07, DB05, RV01 |

These dependencies are logical, not an implementation sequence. In particular, the basic editor must not require the entire Knowledge Backbone, Design Buddy or broader Delta study to be operational. The extent of minimal local preview versus reusable Delta visualisation needs joint review.

## 7. Experimental and deferred scope

| Item | Disposition |
|---|---|
| Application JSON example | Design Buddy test case: distinguish observed instance from intended contract. |
| External JSON Schema | Design Buddy test case: investigate unsupported constructs and fidelity. |
| OpenAPI / Swagger | Design Buddy test case: investigate endpoint, request/response and component selection in context. |
| Library-initiated push | Deferred; Schema-led pull satisfies the requirement. |
| Dedicated external conversion | Deferred pending experimental evidence. |
| Partial proposal acceptance and native merge | Deferred; whole proposal acceptance and whole-content import suffice. |
| Delta | Separate design study; preserve need for comprehensible aligned comparison. |
| Lifecycle and Workflow | Separate design study including informed transitions, downstream usage, outcomes, Live Timeline, Gantt and GitGraph. |
| Contextual presentation playground | Explore subtle site-specific presentation before selecting visual treatment. |
| Category visibility switches | Rejected as compensation for intrusive presentation. |
| Automatic refactoring, Library synchronisation, automatic proposal application | Outside agreed behaviour. |
| Historical semantic review annotations | Not required; request fresh appraisal when needed. |

## 8. Phase 2 review points

The following are unresolved design matters, not new requirements or implementation commitments. Review them individually before Phase 3 where they materially affect scope.

1. Confirm the synthesised capability grouping and provider boundaries, particularly generic Asset infrastructure versus Schema-specific editing.
2. Establish the native Schema content definition and its supported reference semantics, including recursive references and expansion limits.
3. Establish Library definition copy semantics for name collisions and dependent definitions; confirm the minimum Library storage/access capability needed.
4. Confirm editor presentation and draft persistence interactions, including how transient syntactically invalid text is handled without losing valid persisted work.
5. Establish the minimum proposal/preview contract and stale-proposal handling, without designing a general merge mechanism.
6. Review the proposed layer allocations and brick boundaries, especially the minimum Library capability and local preview. Defer detailed later-layer design until its foundation is validated; retain all captured capabilities in the coordinated matrix.

## 9. Traceability and phase exit

All captured F01–F61 identifiers are represented in the catalogue. Some map to multiple capabilities because they describe both underlying behaviour and presentation; overlapping captured entries are intentionally consolidated. Q13's provisional comparison requirement is retained in RV01. No source requirements have been removed from the accepted capture document.

Phase 2 exits after joint review of feature descriptions, scope, placement, dependencies and the proposed delivery allocation relevant to the next layer. Later-layer detail remains open. Layer and brick exit criteria are separate from phase exit and overall initiative signoff. Phase 3 will produce `a3-stage1-schema-editor-implementation-plan.md`, including increments, validation evidence and signoff criteria. This synthesis does not claim implementation feasibility has been verified against the current code baseline.
