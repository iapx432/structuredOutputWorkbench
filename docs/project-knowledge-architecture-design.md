# Project Knowledge Architecture Design

**Audiences (provisional):** Project architects, researchers, developers, documentation contributors  
**Status:** Open design enquiry · 26 December 2026

[Research Strategy](research/README.md) · [Grain](a3.grain.md) · [Stereopsis](research/stereopsis.md) · [First README investigation (IRIS-3)](development/team/iris/completed/WorkItem-3.md)

## Purpose

Establish the architecture of the knowledge held by the Structured Output Workbench project: what knowledge we need, how it is composed, where it belongs, how people find it and how they can establish whether it is reliable for the purpose at hand.

Paul proposed audience declarations on documents, overlapping stakeholder lenses, an all-documentation view and curated routes for each audience. Rowan's investigation, IRIS-4, will supply evidence about the existing documentation and challenge possible boundaries. This document is the place to reconcile that evidence and make design choices together. It does not prescribe the eventual audience taxonomy, folder layout or documentation changes.

This architecture concerns **knowledge about the project and its application**, including guides, design, research and contributor knowledge. The [Workbench Knowledge Backbone](knowledge/WorkbenchKnowledgeBackbone.md) concerns knowledge that the application acquires and presents to an experimenter at the point of a decision. They may intersect, for example in contextual help, but they are not the same design problem.

## Four independent questions

| Dimension | Question | Example |
|---|---|---|
| Knowledge | What does this piece of knowledge establish, and with what scope and authority? | The conditions for safely applying a graph migration. |
| Composition | Which facts and relationships must be understood together? | A recovery procedure and its exclusion conditions. |
| Location | Where is the authoritative material maintained? | A versioned repository document beside related design or implementation. |
| Audience and navigation | Who needs the knowledge, for what purpose, and how do they reach it? | A developer following a migration guide; a database administrator recovering a failed migration. |

The working hypothesis is that these dimensions should not be conflated. A stakeholder can need several classes of knowledge; one knowledge item can serve several audiences. A file can contain several meaningful units, and a guide can connect knowledge from more than one folder.

```mermaid
flowchart LR
    U["Application User Guide"] --> C["Shared concept and terminology"]
    D["Developer Guide"] --> C
    R["Researcher's Guide"] --> C
    U --> T["Operational procedure"]
    D --> K["Design contract and verification"]
    R --> E["Research method and evidence"]
    T --> C
    K --> C
    E --> C
```

The diagram is illustrative, not a proposed final hierarchy. The arrows represent discovery or prerequisite relationships, not file ownership or copied text.

## Candidate knowledge families for review

These are questions and possible content boundaries, not agreed directories or audience types.

| Family | What should it let a reader do? | Boundary to examine |
|---|---|---|
| Application User Guides | Find, operate and understand the Workbench's instruments and workflows. | Separate current operational instructions from planned functionality; preserve conditions and recovery routes. |
| Developer Guides | Build, extend, test and maintain a capability responsibly. | Distinguish implementation instructions from architectural contracts and historical reasoning. |
| Application architecture and design | Explain the concepts, invariants, contracts and decisions that constrain implementation. | Determine the authoritative home for application, persistence, UI and cross-cutting design knowledge. |
| Research and experiment guides | Design, repeat, assess and interpret experiments. | Distinguish how to use an instrument from how to reason about its evidence. |
| Installation and administration | Establish and maintain a safe, compatible operational environment. | Identify overlapping user, developer and administrator needs; no unsafe assumptions about authority to perform an action. |
| Shared reference | Resolve terminology, conventions, common rules and examples. | Establish where a definition lives and how other documents use it without conflicting versions. |
| Project and collaboration | Contribute, participate in Stereopsis and exchange work through the IEP. | Preserve role-owned correspondence and separate a historical enquiry from a current shared decision. |
| Historical and experimental records | Reconstruct what was known, proposed, tested or implemented at a particular revision. | Preserve date, revision, provenance and context; distinguish archived material from current guidance. |

A guide may be a document, a curated index or a combination of task-oriented explanation and links into canonical material. We need to decide which form is appropriate from actual use, not from its name.

## A knowledge boundary test

For any candidate separation, identify the claim or decision a reader needs to understand, its conditions, definitions, qualifying relationships, evidence and exceptions. Ask whether someone reaching that material directly can make the intended decision, including deciding not to act or recognising insufficient information.

For example, the current [root README](../README.md#graph-schema-lifecycle) includes operational connection instructions, graph migration contracts and recovery constraints. A future Application User Guide might focus on opening the laboratory and identifying when it cannot continue. A Developer Guide may explain migration definitions and tests. An administration guide may explain safe recovery. All can need the same facts about what a migration does and when it is permitted.

A split that keeps every sentence but separates an instruction from a precondition can damage understanding. Equally, an intact document whose details obscure a warning can already fail. We should compare the reader's decision against the intended contract, not assume the existing document is correct. A shared authoritative explanation, linked from several guides, may keep the relationship intact; a concise local qualifier may still be necessary at the point of action.

Rowan's [IRIS-4 query and response at handoff 3](https://github.com/iapx432/structuredOutputWorkbench/blob/449948fa5c84fc8e2f85a515a3eb506fc72d1ba24813a63a58578f86dc84d566/docs/development/team/iris/to-rowan/WorkItem-4.md#rowan--query-before-assessing-document-boundaries) proposes a way to investigate this. The link is pinned because the queue is transient. The completed Work Item will become the continuing record when the enquiry closes.

## Design decisions to make

| Decision area | What must we establish? |
|---|---|
| Knowledge model | Which knowledge types and semantic grains are useful? Which can be reused or discovered independently? |
| Audience taxonomy | Which questions and responsibilities distinguish audience types? How are overlapping interests, plural declarations, icons and an all-documentation view represented? |
| Guide architecture | What constitutes a complete guide or learning route? When should we compose existing knowledge, write a task-specific explanation, or split a document? |
| Physical organisation | What belongs at the root, under `docs/`, beside source or a proof of concept, or in a historical archive? How do we preserve paths, links and ownership when relocating material? |
| Shared knowledge | Where is the canonical statement of a definition, rule, contract or fact? What may be derived for another audience, and how will dependent material remain consistent? |
| Authority and lifecycle | How are implemented, agreed, proposed, superseded and historical claims distinguished? Who maintains them, how do we establish currency, and what triggers review when a dependent capability changes? |
| Discovery and presentation | How do curated indexes, glossary, direct links, search, audience indicators and, later, application help work together? What required context must remain visible regardless of the selected lens? |
| Validation | How can we check links, claims, scope and semantic usefulness independently? How do we measure gaps and test whether a reader can make a correct decision? |

The A2 preservation boundary and IEP ownership rules remain unchanged. Existing folder names and documents are evidence for the review, not necessarily the shape of its outcome.

## Review and implementation sequence

1. **Observe.** Receive Rowan's IRIS-4 inventory, sample assessments, candidate taxonomy and worked navigation example. Capture scope, baseline, evidence and limitations. Keep immediate verified factual corrections separate from restructuring.
2. **Integrate.** Bring Paul, Rowan and Iris's perspectives together. Record where they agree and where a different boundary or missing relationship changes the reader's understanding. Add further enquiries as necessary.
3. **Design.** Establish candidate knowledge families, authority, audience lenses and guide composition before committing physical locations. Compare alternatives with representative user journeys and negative cases.
4. **Validate.** Prototype a small cross-section, including shared reference material, a developer path and an application user path. Check direct entry, changing lenses, the complete view, traceability, currency and correct action or abstention. Distinguish structural checks from evidence of a reader's understanding.
5. **Adopt.** Agree decisions through Stereopsis. Plan and review relocations, links, metadata and icon work in manageable changes. Define maintenance checks so the resulting asset remains fit for purpose.

## Incoming evidence and findings

| Investigation | Contribution to this design review | State |
|---|---|---|
| IRIS-3 | Independent reading of the root README; stale paths and distinctions between dependencies, priorities and assignments. | Completed; see the linked record above. |
| IRIS-4 | Inventory, audiences, document boundaries, semantic damage, curated navigation and repair proposals. | Open; await Rowan's findings. |

When a finding arrives, record its source, observation, implication for the design and unresolved questions. Link the primary evidence rather than duplicating the Work Item. If the evidence changes a proposal, preserve why. Decisions can be recorded here or linked to a more detailed design study as this architecture grows.

**No folder changes, audience definitions, or new guide boundaries are approved by this initial document.** Its first purpose is to give the team's investigation a shared architectural destination.
