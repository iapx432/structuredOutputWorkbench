# A3 Design Notes

**Document scope:** Living A3 architecture, established from the agreed design material recorded before A3 began, with subsequent A3 decisions. A2 is sealed. Its existing application and terminal documentation are a read-only reference, not an implementation target. Earlier A2 implementation examples, experimental procedures and validator notes below are retained for their learning value; they do not describe implemented A3 features or prescribe a migration from A2. See [A3 README](../README.md) for the actual implementation baseline.

## Architecture Version 3 (A3) — foundational architectural direction

**Status:** Agreed architectural direction, recorded 2026-12-14. This section captures the intended architecture and its design constraints. It is not a transitional implementation roadmap; the A3 transition phases and sequencing are deliberately deferred. A2 is the sealed, runnable reference architecture. A3 is developed independently under `a3/`.

## A2 preservation boundary

A2 is sealed: its code, assets, configuration, documentation and operational characteristics must not be modified for A3. A3 takes the learnings, shared value, useful files and concepts from A2 into its own independent application and documentation under `a3/`. A2 is a live, runnable reference architecture with terminal documentation capturing its design and behaviour at the point when A3 began. No methodology has been agreed for migrating A3 into, over, replacing or removing A2 files; such changes are prohibited. Useful material may be copied into A3 and developed there, without altering A2.

## Workbench visual architecture and cross-cutting design

The Workbench's visual architecture must be derived from its activities and the scoped relationships between working contexts, using the lessons of A2. Preserve information density, hierarchical disclosure, self-explanation and the current activity's ability to acquire the screen space it requires. Keep the graph ownership/dependency model distinct from a working-context hierarchy or navigation route. Where a capability is meaningful at several levels, examine inherited context, additional selection and prerequisites rather than imposing a universal location.

[UIDesignPrinciples.md](UIDesignPrinciples.md) records the agreed principles, sequential feature/capability discovery process, candidate working contexts and interactive breadcrumb opportunity. The compact, horizontally scrollable header breadcrumb is now agreed and first implemented for Domain navigation; deeper localities and other workspace layouts remain to be discovered. The goal includes durable conventions that future fork developers can use to introduce a microscope or related facility without reinventing its surrounding Workbench. This is not a commitment to a generic plugin framework.

Cross-cutting decisions should be explored using concrete examples and alternatives before investment in one direction; record the underlying premises and decisions rather than silently choosing an architecture. The current design focus is tracked in [Workstreams.md](Workstreams.md).

## Contextual Insights — locality-centred knowledge (2026-12-18)

**Status:** Agreed cross-cutting vision, not an implemented capability or a prescribed generic framework. Discover the useful abstractions through concrete editor and instrument workflows. Begin with the basic Schema Editor; this vision must not become a prerequisite for its first working increment.

### From back-annotation to Contextual Insights

Electronic design back-annotation provides a useful engineering analogy: knowledge acquired downstream can be brought back to the point of design. In the Workbench, returning experimental knowledge to the Schema Editor is one manifestation of a broader capability. There is no privileged forward or backward direction. Any significant design or investigative locality may legitimately be the target of useful information from another related locality, and may itself be a source for others.

The governing question is: **What is knowable elsewhere in the Workbench that would be valuable to know here?** Start at a meaningful target locality and examine each potential incoming relationship for utility, in any direction and across scopes where the relationship is legitimate. The intention is a knowledge-rich engineering environment in which the user does not have to manually reconstruct information joins, repeatedly establish context or remember findings while switching between tools.

The architectural enablers are the existing commitments to explicit grain, graph-to-application granular alignment, immutable identities and revisions, and generic visualisations. The breadcrumb and logical path communicate working locality; related information is obtained through authoritative associations rather than inferred from visual navigation ancestry. These foundations enable information partitioning, traversal, logical symmetry between graph and application capabilities, and reuse of heterogeneous information at meaningful localities. Documentation and search are complementary sources of knowledge, drawing on A2's proven experience without modifying A2.

### Information vectors and discovery

For each candidate source-to-target relationship, establish the source, target, nature of the relationship, value of the information, source observation/measurement and result grain, intended target grain, acquisition or derivation method, provenance and suitable presentation. These are discovery characteristics rather than a prescribed storage schema or universal interface. Explicitly identify the evidence population and aggregation or mapping when crossing grains, revisions or Experiment scopes. A count must be intelligible in terms of what was counted; an association alone does not demonstrate causation.

The following is a starting inventory of possible incoming vectors to a Schema property. It is illustrative, not a committed capability list or evidence that any of these projections already exist:

| Source locality | Possible information of value at the target | Grain / qualification to establish |
| --- | --- | --- |
| Semantics, Ontology, Taxonomy and Guidance | Meaning, conceptual associations, classification vocabulary, interpretation instructions | Exact related definitions and revisions; distinguish deliberate association from inferred relevance |
| Text corpus and Unit Tests | Input expressions exercising the property; declared expectations and failure types | TextRevision, UnitTestRevision and applicable frozen population |
| Experiment executions and outcomes using the same Schema revision | Observed behaviour, counts by outcome/failure type, supporting evidence | Exact SchemaRevision and property locality, Execution/observation grain and eligible population |
| Other Experiments using the same Schema revision | Behaviour across controlled or differing experimental conditions | Distinguish experimental populations and conditions before pooling or comparison |
| Prior Schema revisions and their Experiments | Definition evolution, comparative evidence and historical interventions | Exact revision lineage and explicitly justified property correspondence |
| Findings, interventions and prior human judgements | What was discovered or proposed, earlier design decisions and their rationale | Exact finding/evidence/decision context; do not conflate proposals with accepted changes |
| Documentation and search | Explanation of concepts, responsibilities, methods and design rationale | Relevant document section and distinction between current A3 guidance and A2 reference |

Repeat the exercise for every meaningful design or investigative locality, rather than treating Schema as the only destination. A future instrument or visualisation may expose its results to other locations where they have value; a new editor may reuse existing information capabilities. This is an extensibility opportunity, not a commitment to remote plugins, a new persisted Insight node type, universal relationship traversal or an instrument-chain framework.

### Evidence, revision integrity and responsibility

An Insight may expose a descriptive property, an association, a deterministic measurement or aggregation, an observation, an analytical finding, a proposed intervention, prior human judgement or explanatory knowledge. Preserve the distinction between these categories and their provenance. Information availability does not imply a favourable or unfavourable judgement, causal explanation, or authority to act.

Knowledge about an immutable design revision may accumulate as more Experiments and instruments examine it. The design remains immutable; its associated knowledge evolves independently. Historical evidence belongs to the exact frozen experimental context and revisions that produced it. When inspecting a newer revision or draft, distinguish evidence about that target from evidence about an earlier one; do not silently transfer findings across same-named or changed content. How property occurrences, reused definitions and revision correspondence are identified remains concrete editor/graph design work.

The user owns design decisions. Contextual Insights must not silently edit an Asset, change a sealed Experiment, invent a criterion or convert a recommendation into a recorded conclusion. The graph and application retain authoritative data and deterministic computation; LLM reasoning may interpret and synthesise; the experimenter evaluates the significance and decides. Information, its provenance and visualisations remain independently accessible without requiring an LLM response.

### Design Buddy and knowledge-rich working localities

The desired experience includes a generic Design Buddy at significant design points. It can use the current locality and relevant Contextual Insights to obtain an LLM narrative that summarises available knowledge, explains implications and offers recommendations for the experimenter to assess. Its contextual synthesis should distinguish evidenced statements, hypotheses and recommendations, with meaningful links to the underlying observations, visualisations, related design localities and documentation/search wherever available. It is an optional design aid, not the authority on the design or a substitute for inspecting evidence.

For the visual direction, see [UIDesignPrinciples.md](UIDesignPrinciples.md#contextual-insights-and-the-design-buddy). For the evidence and visualisation boundary, see [AnalysisWorkspace.md](AnalysisWorkspace.md#contextual-insights-and-reusable-visualisations). The actual information acquisition interfaces, selection, invocation, refresh, LLM request context, snapshot/provenance, storage and UI behaviour remain to be established by practical use cases. No implicit LLM invocation, generic insight engine, provider dependency or schema migration is agreed by this vision alone.

### Workbench Knowledge Backbone

The [A3 design study](knowledge/WorkbenchKnowledgeBackbone.md) develops the relationship between experimental execution and assistance at the point of design. The former assembles a request under sealed conditions. The latter can assemble knowledge from the user's present task, documentation, permitted sources, accumulated evidence and earlier decisions. Each can itself become an object of investigation when its inputs and behaviour are captured at the appropriate grain.

The [Free Text Query Aid](knowledge/PointOfUse.md#the-free-text-query-aid) extends the open graph enquiry discussion to other sources. [Shared acquisition](knowledge/Acquisition.md) can serve that enquiry, the Design Buddy, Contextual Insights and specialist views while preserving their different responsibilities. [Tool isolation](knowledge/Isolation.md) and [experiments on the tools](knowledge/ToolExperiments.md) are central design questions. The study records opportunities and alternatives for discussion. It introduces no runtime dependency or change to graph ownership.

## Principal separation: experimenter-defined research and workbench-provided laboratory

A3 has a second, complementary architectural axis: **the experimenter defines what is good, bad, different, interesting or acceptable; the workbench provides the facilities to investigate and measure it.** This does not replace the graph-grain/application-grain principle below. It defines the boundary between research authority and laboratory machinery.

The **experimenter is the researcher**. The experimenter decides what matters for the application capability being investigated. They define the Text corpus, the Experiment-specific acceptance criteria, the acceptable combinations of output property values, the perspectives through which results should be examined, and the significance they attach to the evidence. The workbench must not invent those criteria, silently impose a universal quality hierarchy, or decide what an application ought to accept.

The **workbench is the laboratory**. It provides Domain and Experiment management, revision and sealing controls, execution orchestration, model/provider integration, test evaluation machinery, evidence and provenance capture, repeatability, comparisons, analytical tools, microscopes and reports. It makes the experimenter's definitions executable and inspectable. It does not become the researcher or take ownership of the research conclusions.

This changes the engineering objective. We do not need to make every experimental configuration produce an outcome that the workbench itself considers meaningful. We need the laboratory facilities to work reliably: the intended configuration must be executed, the right tests must be applied to the right inputs, observations and outcomes must be recorded at the correct grain, and the evidence must be available for inspection and comparison.

The central quality contract is therefore **explicit test-vector compliance**, not a general-purpose workbench judgement about whether an LLM behaves well. A test vector records an experimenter's declared acceptable combination of one or more output property values. A Unit Test may define one or several acceptable combinations, including combinations that express required relationships between properties. The workbench evaluates the declared criterion and records the result; the experimenter determines its application significance.

The distinction is developed in [ExperimentQuality.md](ExperimentQuality.md), which defines the conceptual relationship between Domain-owned Texts, Experiment-specific corpus assignments, Unit Tests, Groups, inclusion, evaluation and sealing. The test graph representation and exact authoring/evaluation syntax remain implementation design work.

### Unit Test evaluator boundary: MVP and extension direction

The initial Unit Test MVP uses a deliberately small, declarative expression:

```text
schema.property.attribute = "value"
```

The built-in evaluator performs exact string equality against a logical Schema reference resolved using the ExperimentRevision's pinned SchemaRevision and each applicable Execution's response evidence. It records a `PASS` or `FAIL` observation at Execution grain and produces one Unit Test verdict: `FAILED` if any applicable observation fails, otherwise `PASSED` when all applicable observations pass. This is not a statistical evaluation. The built-in parser must not use `eval()`, and evaluation is read-only.

The evaluator is replaceable behind a function contract conceptually equivalent to `evaluateUnitTest(expression, experimentContext)`. The workbench supplies the read-only frozen context and handles orchestration, lifecycle, persistence and provenance. The evaluator parses the expression, applies its own conversion/comparison semantics and returns the standard state/verdict/result. A different evaluator may support a richer expression such as numeric comparison (`schema.confidence.value > 0.9`) without requiring the workbench to implement that language.

Evaluator identity/version and content integrity must be recorded with each evaluation. Independently developed JavaScript modules, including CDN-hosted evaluators with their own dependencies, are a future extension possibility. Dynamic loading, evaluator registries and remote-code trust controls are deliberately outside the MVP. The immediate objective is a useful built-in equality evaluator and a clean extension boundary, not a general-purpose rule engine or programming language.

### Execution, Schema Validation and Unit Test responsibility boundaries

The execution/evaluation path has three distinct responsibility sub-scopes:

1. **Execution** owns the responsibility to deliver and capture an LLM request/response, successfully or unsuccessfully. It records operational success or failure.
2. **Schema Validation** owns the responsibility to determine whether captured structured output complies with the exact SchemaRevision requested by the ExperimentRevision. It reports `VALID` or `INVALID`; it does not judge semantic acceptability.
3. **Unit Tests** own the responsibility to judge the content of schema-valid structured output against experimenter-defined assertions. Unit Tests do not evaluate LLM request/response failures or schema-invalid output.

A successful Experiment Execution, for workflow/reporting purposes, is a completed and captured execution whose structured output passes Schema validation. An LLM request/response failure is an operational Execution failure. A captured response that fails Schema validation remains evidence and is inspectable, but is excluded from Unit Test evaluation. It is not a failed Unit Test. Coverage reporting distinguishes total captured Executions, schema-valid eligible Executions, schema-invalid exclusions and Unit Test verdicts over eligible evidence.

Unit Tests are optional before the first Experiment run. Test construction can be validated without evidence; no verdict exists without eligible evidence. The intended user experience is live feedback while a test is designed when suitable evidence is available, and automatic evaluation when new eligible evidence is captured. Formal persisted UnitTestEvaluation records remain bound to an exact sealed UnitTestRevision and frozen evidence population; the implementation must avoid turning every intermediate edit into a permanent evaluation record. The exact distinction between transient design feedback and formal evaluation persistence remains open.

### Analysis instruments and visualisations

Analysis is not one universal stage with a common precondition set. Each Analysis instrument has its own purpose, evidence requirements, operating thresholds and output contract. Evidence that is insufficient for one instrument may still be useful to another. The Workbench should expose the evidence and make instrument-specific availability and limitations understandable; it must not impose a universal quality gate before instruments can inspect evidence.

An Analysis instrument is a first-class, independently invocable Workbench capability. It stands alone and consumes experimental evidence directly. For now, instruments do not consume other instruments' outputs and do not form instrument-to-instrument chains. Each run produces a separately identifiable result; a later run does not overwrite an earlier result. The result retains the instrument identity and definition version, references the evidence examined and preserves the produced output. A heavyweight immutable invocation framework and exhaustive execution-environment snapshot are not required unless a concrete instrument demonstrates their value.

Instrument determinism is represented by `isDeterministic: true | false`. `true` is an absolute guarantee: identical evidence, instrument definition/version, configuration and execution environment produce identical results. If that guarantee cannot be made, the instrument is probabilistic. This property informs whether rerunning against unchanged evidence has value and whether new evidence can trigger another run. Findings and Interventions use LLM analysis and are probabilistic; deterministic instruments must honour their stated guarantee. Unit Test evaluation is expected to be deterministic for the same sealed test definition and eligible frozen evidence population, assuming the evaluator implementation and execution environment are unchanged.

The current Analysis instrument rack is `PROPERTIES → OUTCOMES → FINDINGS → INTERVENTIONS`. This is the structure of the existing rack, not a universal pipeline template for future instruments. The Schema Evidence Map is a separate special-purpose instrument with its own preconditions, which remain to be formalised. Visualisations are not instruments: they are the experimenter's eyes, presenting and exposing evidence and analysis results through views, inspectors, microscopes and reports.

The instrument's own definition determines its requirements and meaningful conclusions. There is no universal minimum evidence contract, and the Workbench does not assume that all instruments require well-formed or complete evidence. These principles and the current instrument set are detailed in [AnalysisWorkspace.md](AnalysisWorkspace.md).

### UnitTest identity and revision target shape

A UnitTest is a stable identity owned by one stable Experiment and evolves through independently sealed UnitTestRevisions. It is not owned by a Text/corpus assignment or by an ExperimentRevision. The ownership relationship from Experiment to UnitTest is authoritative; ownership should not be represented by competing duplicated fields.

The stable UnitTest identity contains `unitTestId`, immutable `testKey`, `originator`, `createdAt` and `createdBy`. The `testKey` is unique within the Experiment and never changes after creation. The UI may generate it from the initial title by converting spaces to dashes and applying the agreed key normalisation, then check uniqueness. Later title changes are revision changes, not key renames. `originator` identifies the contributing team/person and is distinct from `createdBy`; the UI should default it from the current operator/team where possible, otherwise from a configured `admin` fallback.

Each UnitTestRevision contains `unitTestRevisionId`, `unitTestId`, `version`, `title`, `description`, `expression`, `evaluatorId`, `evaluatorVersion`, `contentHash`, `lifecycleStatus` (`draft`/`sealed`), creation provenance (`createdAt`, `createdBy`) and sealing provenance (`sealedAt`, `sealedBy`). Version is allocated on sealing. A sealed revision is immutable. Changes to the test definition create a new revision; the stable UnitTest identity and `testKey` remain unchanged. A possible `enabled` flag for future de-scoping is deferred and is not part of the present target shape.

A UnitTestEvaluation binds one exact sealed UnitTestRevision to one exact ExperimentRevision and one frozen Execution population. In the MVP the evaluator examines the whole relevant frozen population of schema-valid Executions, applying the simple expression independently to each eligible Execution. Captured schema-invalid Executions remain inspectable but are excluded from the Unit Test population. The UnitTestRevision evolves independently of the ExperimentRevision, so a new test revision may evaluate the same already-captured evidence without rerunning the Subject. A completed evaluation is not repeated; only an operationally failed evaluation may be retried with its attempt history preserved.

The evaluation instance has its own identity, operational `state` (`pending`, `running`, `failed`, `completed`) and aggregate `verdict` (`PASSED`, `FAILED`, `NOT_EVALUABLE`, or null until completion). Each retry is an independently identifiable, append-only EvaluationAttempt belonging to the same UnitTestEvaluation. EvaluationObservations belong to an individual attempt. Each observation references its source Execution and logical evidence reference, and may retain `expectedValue` plus an immutable `observedValue` snapshot of exactly what the evaluator examined. The snapshot is deliberately copied for evaluation provenance; the source Execution remains the canonical evidence. Observations from a failed attempt remain diagnostic history. The successful completed attempt supplies the authoritative observations supporting the final verdict. `NOT_EVALUABLE` is a legitimate test outcome when evidence cannot be assessed; an evaluator crash or other inability to execute is an operational failure. Detailed target properties are specified in [ExperimentQuality.md](ExperimentQuality.md).

## Core decision: align application grain with graph grain

A3 is founded on the principle that **the conceptual grain of the application should align with the conceptual grain of the graph**. The graph is composed of entities (nodes) and meaningful associations (relationships). The application should be composed of corresponding granular capabilities for working with those entities and relationships.

At the entity level, the recurring application pattern provides the appropriate getters, setters, viewers, validation and entity-specific behaviour. At the relationship level, it provides corresponding ways to retrieve, create or change (where permitted), inspect and render the association and its properties. Node and relationship semantics describe what those units mean. The intention is a stable, repeatable interface pattern that can be copied and specialised locally when a node type, relationship type or its behaviour is added or changed.

This is not simply a naming convention. The boundaries of application functionality should follow the boundaries of the conceptual facts represented in the graph. A change to one entity or relationship should normally remain local to the corresponding implementation and its declared semantics, rather than requiring edits to a central hierarchy manager or unrelated application components.

## Domain interpretation assets: taxonomy and ontology

A3 brings **taxonomy and ontology into the first-class Domain interpretation asset model**. They are complementary rather than interchangeable, and both can be selected as versioned assets by an `ExperimentRevision` in the same way as schema, semantics and guidance.

- **Taxonomy** describes recognised domain vocabulary and the interpretive significance of terms. It can capture domain-specific senses, classifications, contextual relevance, functional roles and the effects conveyed by terms or expressions. It should help the interpreter recognise vocabulary that is known within the Domain but orthogonal to the current question, rather than misreading it, over-interpreting it or allowing familiar everyday meanings to interfere. Recognition does not automatically mean deletion: the system should be able to distinguish a term that was recognised and judged irrelevant from a term that was never considered. Taxonomy may also describe the particular significance of action words and other terms whose use changes how an utterance should be interpreted.
- **Ontology** describes the conceptual world in which the question is being interpreted: its scope, nature, purpose and level of abstraction; the kinds of entities, actors, events and processes in that world; and the properties and relationships through which they can be understood. It gives the interpreter a model of what exists in the relevant domain and how those things can relate and interact.

Taxonomy helps the interpreter understand the language it encounters; ontology helps it understand the world that the language describes. Interpretation may use them together and iteratively: resolving a term can depend on the ontology, while understanding an ontological relation can depend on the domain-specific meaning of a term.

These are descriptions of the intended responsibilities, not final data structures or a prescribed interpretation sequence. Their internal representation, relationship patterns and authoring tools remain design work. In particular, the Domain ontology is not the same thing as `entityGraph.json`: the ontology describes the application domain being interpreted; `entityGraph.json` describes the workbench's own persisted graph vocabulary and structure. They must not be conflated.

## (Graph : Application : LLM : User) Interaction Overview

```mermaid
sequenceDiagram
    autonumber

    participant Graph as Graph (Neo4j)
    participant App as Application
    participant LLM as LLM
    actor User

    Note over App: Load entityGraph.json<br/>Describes graph entities, relationships and semantics

    App->>Graph: Read Domain, Experiment and asset graph
    Graph-->>App: Return entities, relationships and revisions
    App->>App: Build application context and available views

    rect rgb(0, 50, 50)
        Note over App,LLM: Question Analysis

        User->>App: Press [Run Question Analysis]

        App->>Graph: Resolve A2 ad-hoc Question execution context
        Graph-->>App: Return Question and Experiment configuration

        App->>App: Prepare StructuredOutput request

        App->>LLM: Submit StructuredOutput request<br/>(Thinking enabled)
        activate LLM
        LLM-->>App: Return structured result and thinking
        deactivate LLM

        App->>App: Extract and validate outcomes
        App->>Graph: Persist Execution, outcomes and provenance
        Graph-->>App: Confirm persistence

        App->>App: Refresh relevant entity visualisations
    end

    rect rgb(50, 50, 0)
        Note over App,LLM: Findings Analysis

        User->>App: Press [Run Findings Analysis]

        App->>Graph: Read outcomes and supporting evidence
        Graph-->>App: Return outcomes, executions and provenance

        App->>App: Transform outcomes into analysis input

        App->>LLM: Submit Findings Analysis request
        activate LLM
        LLM-->>App: Return findings and intervention proposals
        deactivate LLM

        App->>App: Extract and validate findings
        App->>Graph: Persist findings, assessments and interventions
        Graph-->>App: Confirm persistence

        App->>App: Refresh relevant entity visualisations
    end

    Note over Graph,LLM: Further interaction paths and analysis stages can be added using the same participants and sequence structure.
```

## Graph-authoritative structure; application-supplied behaviour

The Neo4j graph is the sole authority for persisted entity identity, relationships and structural associations. Application code must not maintain a parallel hierarchy, duplicate child collections, prescribe expected parent/child positions, or encode an independent structural model. Entity-aware code is expected; structure-prescriptive code is not.

The application discovers entities and their associations from the graph. Navigation follows relationships returned by the graph rather than a hard-coded traversal sequence. A structural tree is a projection of graph relationships, not a second object model. A containment tree, association/reference view, entity Inspector and other visualisations are different projections over the same graph facts.

The application supplies behaviour: entity-specific rendering, relationship-specific presentation, editing commands, validation, lifecycle operations and interaction. A renderer may understand the meaning of a relationship type and choose an appropriate presentation, but it must not assume that the relationship occurs at a fixed depth or position in a prescribed hierarchy. Following a relationship should allow the application to materialise the target entity's appropriate renderer and make that entity the current inspection context.

Higher-level operations that span multiple entities or relationships remain legitimate application behaviours. For example, sealing an ExperimentRevision may validate several associated assets and Text Revisions before committing a lifecycle transition. Such operations should be explicit behaviours composed over granular graph-aligned capabilities; they do not justify maintaining a parallel structural hierarchy.

## Granular and repeatable application interfaces

The intended recurring pattern is conceptually:

- **Entity capability:** identify/retrieve an entity, inspect its properties, apply permitted property changes, validate it, and render it according to its entity type.
- **Relationship capability:** discover/retrieve an association, inspect its type and properties, apply permitted association changes, validate it, and render it according to its relationship type and endpoint entities.
- **Composition:** combine these local capabilities for workflows that genuinely span multiple graph facts, while leaving the graph authoritative for which entities and associations exist.

This is an architectural direction, not a commitment to a particular class hierarchy, filename convention, CRUD API shape or code-generation mechanism. Names such as `{entityType}NodeCRUD` and `{relationshipType}RelationshipCRUD` are illustrative patterns only. The stable contract and local responsibility boundaries matter more than the naming.

## `entityGraph.json` — a declarative description of the graph

A3 introduces the concept of an `entityGraph.json` description for the graph vocabulary and its local semantics. It can describe node/entity types, their properties, relationship types, endpoint meanings, relationship properties and the semantics of those associations. Descriptions should be sufficiently local and explicit to help both application capabilities and an LLM understand what a node or relationship represents.

**`entityGraph.json` describes the graph; it is not the graph.** It is declarative and non-authoritative. It may be a projected base pattern or model description. It does not establish that any particular entity exists, that a relationship instance is present, or that the live graph conforms to every described possibility. Actual identities, instances, associations and persisted values are established only by querying the graph. The description must not become a competing schema authority or a hard-coded traversal plan.

The following illustrative fragment makes the intent concrete. It is an example of the kind of information that could be described, not a final JSON contract or a complete graph schema:

```json
{
  "nodeTypes": {
    "ExperimentRevision": {
      "label": "ExperimentRevision",
      "description": "A versioned experimental definition. A sealed revision fixes one interpretation scope, its runtime rules and its Text Revision population.",
      "properties": {
        "experimentRevisionId": {
          "type": "string",
          "description": "Stable identity of this particular ExperimentRevision."
        },
        "version": {
          "type": "integer",
          "description": "Sequential revision number assigned when this revision is sealed."
        },
        "status": {
          "type": "string",
          "description": "Lifecycle state; draft revisions are mutable and sealed revisions are immutable."
        },
        "contentHash": {
          "type": "string",
          "description": "Integrity hash of the canonical revision content, computed on sealing."
        }
      },
      "relationships": {
        "USES_ASSET_REVISION": {
          "direction": "outgoing",
          "target": "AssetRevision",
          "description": "Selects the exact sealed asset revision used in a functional role by this ExperimentRevision."
        },
        "INCLUDES_TEXT_REVISION": {
          "direction": "outgoing",
          "target": "TextRevision",
          "description": "Includes an exact sealed TextRevision in this revision's frozen Text Corpus."
        }
      }
    },
    "TextRevision": {
      "label": "TextRevision",
      "description": "An immutable sealed revision, or mutable draft, of the input text and author-maintained content of a Domain-owned Text.",
      "properties": {
        "textRevisionId": {
          "type": "string",
          "description": "Identity of this particular TextRevision."
        },
        "text": {
          "type": "string",
          "description": "The exact text supplied as interpreter input."
        },
        "version": {
          "type": "integer",
          "description": "Sequential revision number assigned when this TextRevision is sealed."
        }
      }
    }
  },
  "relationshipTypes": {
    "USES_ASSET_REVISION": {
      "description": "Associates an ExperimentRevision with an exact AssetRevision selected for a named functional role.",
      "source": "ExperimentRevision",
      "target": "AssetRevision",
      "properties": {
        "assetRole": {
          "type": "string",
          "description": "The functional slot this AssetRevision fulfils, such as schema, semantics, guidance or ontology."
        }
      }
    },
    "INCLUDES_TEXT_REVISION": {
      "description": "Records the participation of a TextRevision in an ExperimentRevision's Text Corpus.",
      "source": "ExperimentRevision",
      "target": "TextRevision",
      "properties": {
        "corpusRole": {
          "type": "string",
          "description": "The Text's role in this ExperimentRevision, such as Core, Extended or Outlier."
        },
        "assignmentRationale": {
          "type": "string",
          "description": "Why this TextRevision was assigned that role in this ExperimentRevision."
        }
      }
    }
  }
}
```

The example deliberately describes relationship semantics and relationship properties at the relationship type, while the actual `assetRole`, `corpusRole` and `assignmentRationale` values belong to individual relationship instances in Neo4j. The description can state possible endpoints and meanings without asserting that any such relationship currently exists.

How this description is authored or derived remains open. It could be maintained declaratively, projected from graph metadata, or produced through a combination of sources. Whichever mechanism is chosen, it must remain a description of the graph model rather than an alternative authority for graph facts.

## Grain as explicit graph semantics and an analytical contract

A3 treats grain as a first-class concern because an incorrect or ambiguous grain can invalidate the scientific basis of a measure or comparison even when the Cypher is syntactically valid and the returned numbers are arithmetically correct. Grain is therefore not merely a reporting preference. It is part of the meaning of the facts being queried and of the measures derived from them.

### Structural grain belongs in `entityGraph.json`

Every described node type should declare its **structural grain**: what one instance of that node represents, including the scope and boundaries of that unit. The description should be sufficiently explicit to distinguish the entity from nearby concepts that are easy to confuse, such as an individual execution versus a batch of executions, or a Text identity versus one immutable TextRevision.

Every described relationship type should also declare its **association grain**: what one relationship instance represents between its source and target entities. Where relevant, the description should explain the endpoint combination or other facts that identify an association, and which relationship properties qualify that particular association. A relationship's grain is not automatically the same as the grain of either endpoint.

An illustrative `entityGraph.json` fragment follows. The shape and field names are examples, not a final JSON contract:

```json
{
  "nodeTypes": {
    "Execution": {
      "label": "Execution",
      "description": "One individual invocation of the interpreter.",
      "grain": {
        "statement": "One Execution represents one interpreter invocation against one TextRevision within one ExperimentRevision.",
        "unit": "Individual interpreter invocation",
        "identityBasis": ["executionId"],
        "boundary": [
          "One submitted TextRevision",
          "One exact ExperimentRevision configuration",
          "One invocation and its own result, status and evidence"
        ],
        "notEquivalentTo": [
          "A batch or repeat group",
          "A Text definition",
          "A TextRevision",
          "An Experiment or ExperimentRevision"
        ]
      },
      "relationships": {
        "BELONGS_TO": {
          "direction": "outgoing",
          "target": "ExperimentRevision",
          "description": "Identifies the exact sealed experimental definition under which this invocation ran."
        },
        "EXECUTES_QUESTION_REVISION": {
          "direction": "outgoing",
          "target": "TextRevision",
          "description": "Identifies the exact TextRevision supplied as input to this invocation."
        }
      }
    },
    "ExperimentRevision": {
      "label": "ExperimentRevision",
      "description": "A numbered, sealed or draft revision of an Experiment definition.",
      "grain": {
        "statement": "One ExperimentRevision represents one specific experimental configuration, including its selected asset revisions, frozen TextRevision population and runtime rules.",
        "unit": "One experimental configuration revision",
        "identityBasis": ["experimentRevisionId"],
        "boundary": [
          "One singular interpretation asset scope",
          "One exact TextRevision population",
          "One set of runtime rules and execution behaviour"
        ],
        "notEquivalentTo": [
          "The logical Experiment across its lifetime",
          "An individual Execution",
          "A batch of Executions"
        ]
      }
    }
  },
  "relationshipTypes": {
    "BELONGS_TO": {
      "source": "Execution",
      "target": "ExperimentRevision",
      "description": "Associates an individual Execution with the exact ExperimentRevision under which it ran.",
      "grain": {
        "statement": "One relationship instance represents the membership of one Execution in one ExperimentRevision.",
        "unit": "One Execution-to-ExperimentRevision association",
        "endpointBasis": ["Execution.executionId", "ExperimentRevision.experimentRevisionId"],
        "qualifiers": []
      }
    },
    "EXECUTES_QUESTION_REVISION": {
      "source": "Execution",
      "target": "TextRevision",
      "description": "Records which exact TextRevision was supplied to an individual Execution.",
      "grain": {
        "statement": "One relationship instance represents the use of one TextRevision as the input to one Execution.",
        "unit": "One Execution-to-TextRevision input association",
        "endpointBasis": ["Execution.executionId", "TextRevision.textRevisionId"],
        "qualifiers": []
      }
    },
    "INCLUDES_TEXT_REVISION": {
      "source": "ExperimentRevision",
      "target": "TextRevision",
      "description": "Records the participation of a TextRevision in an ExperimentRevision's frozen Text Corpus.",
      "grain": {
        "statement": "One relationship instance represents one TextRevision membership assignment in one ExperimentRevision.",
        "unit": "One ExperimentRevision-to-TextRevision membership assignment",
        "endpointBasis": ["ExperimentRevision.experimentRevisionId", "TextRevision.textRevisionId"],
        "qualifiers": [
          "corpusRole",
          "assignmentRationale"
        ]
      },
      "properties": {
        "corpusRole": {
          "type": "string",
          "description": "The role assigned to this TextRevision in this ExperimentRevision, such as Core, Extended or Outlier."
        },
        "assignmentRationale": {
          "type": "string",
          "description": "Why this particular membership was assigned its role."
        }
      }
    }
  }
}
```

The example distinguishes the grain of a node instance from the grain of a relationship instance. It also shows that relationship properties such as `corpusRole` qualify a particular membership association; they are not intrinsic properties of the TextRevision itself. `identityBasis`, `endpointBasis` and `qualifiers` are descriptive guidance, not a declaration that Neo4j has a separate relationship identity or a database-enforced uniqueness constraint. Actual identity and cardinality rules must be specified and enforced by the graph model and application where required.

The structural grain description is **descriptive metadata**, not a substitute for the graph and not proof that live data obeys the stated boundaries. It informs LLM reasoning and application tooling, while tests and inspection against the connected graph establish whether the persisted model and data conform.

### Three distinct uses of grain

A3 distinguishes three related concepts:

1. **Structural grain** — what one node or relationship instance represents. This is described per node type and relationship type in `entityGraph.json`.
2. **Observation / measurement grain** — the unit represented by each observation and the grouping at which a particular measure is calculated. This is query-specific; it is not generally a fixed property of the graph entity type.
3. **Analytical / result grain** — the unit at which measurements are aggregated, compared and returned. This too is query-specific and may be different from both the observation unit and the measurement unit.

A query can legitimately cross several structural grains. For example, an individual Execution may be the observation unit; repeated Executions may contribute to a measure for an ExperimentRevision-and-TextRevision pair; and those TextRevision-level measures may then be compared and summarised at ExperimentRevision grain. Each transition must be explicit. Aggregating directly from Execution to ExperimentRevision without accounting for TextRevision can pool unlike Texts and produce a misleading measure.

### Natural-language graph query: mandatory Grain Declaration

The LLM-assisted query console must require the LLM to return a **Grain Declaration** as part of its structured query proposal, before the application executes the proposed Cypher. The declaration is not private reasoning or a request for a hidden chain of thought. It is an inspectable, testable contract describing the analytical units and transitions the proposed query claims to use.

At minimum, the declaration should identify:

- **Structural grains used:** the node and relationship types from `entityGraph.json` that the query relies on, and the role each plays.
- **Observation unit:** what one raw observation represents (for example, one Execution).
- **Measurement grain:** the key/grouping at which each measure is calculated (for example, one ExperimentRevision × TextRevision).
- **Aggregation grain:** any further roll-up of those measurements, including how multiple lower-grain values are combined.
- **Comparison grain:** the unit on which alternatives are compared, including any matched population or common cohort requirement.
- **Result grain:** what one returned row or result item represents, and the key expected to distinguish one result from another.
- **Population and denominator:** which entities or observations are included, which are excluded, and the denominator or sample size relevant to each measure.
- **Measure definition:** the field(s), transformation, statistic, units or scale, direction of improvement and treatment of missing/invalid values. The declaration must distinguish a proposed measure from one that is actually defined and accepted.
- **Baseline and assumptions:** the comparison baseline, filters, scope choices and unresolved decisions. Ambiguities that materially change the result must be exposed for user resolution rather than silently guessed.

The Grain Declaration should reference the structural grain descriptions in `entityGraph.json` rather than restating them inconsistently. The exact response schema is not yet fixed, but an illustrative fragment is:

```json
{
  "grainDeclaration": {
    "structuralGrainsUsed": [
      {
        "ref": "nodeTypes.Execution.grain",
        "role": "observationUnit",
        "meaning": "Each observation is one interpreter invocation."
      },
      {
        "ref": "relationshipTypes.BELONGS_TO.grain",
        "role": "scopeAssociation",
        "meaning": "Connects each invocation to its exact ExperimentRevision."
      },
      {
        "ref": "relationshipTypes.EXECUTES_QUESTION_REVISION.grain",
        "role": "inputAssociation",
        "meaning": "Identifies the exact TextRevision used by each invocation."
      }
    ],
    "observationGrain": {
      "unit": "Execution",
      "key": ["executionId"]
    },
    "measurementGrain": {
      "unit": "ExperimentRevision x TextRevision",
      "key": ["experimentRevisionId", "textRevisionId"],
      "description": "Repeated Execution observations for the same Text within the same ExperimentRevision contribute to one measurement."
    },
    "comparisonGrain": {
      "unit": "Matched TextRevision across ExperimentRevisions",
      "populationRule": "Use only TextRevisions present in every ExperimentRevision being compared."
    },
    "resultGrain": {
      "unit": "ExperimentRevision",
      "key": ["experimentRevisionId"],
      "description": "One summary result per compared ExperimentRevision."
    },
    "measure": {
      "field": "timeDescription",
      "definitionStatus": "requires-user-selection",
      "candidateDefinitions": [
        "Exact-value disagreement across repeated executions",
        "Normalised-value disagreement across repeated executions",
        "A separately defined semantic-dispersion measure"
      ]
    },
    "baseline": {
      "status": "unresolved"
    },
    "unresolvedDecisions": [
      "Select the operational definition of timeDescription variability.",
      "Identify the baseline ExperimentRevision or comparison rule."
    ]
  }
}
```

This example deliberately does not select a variability statistic or baseline on the user's behalf. For a textual field such as `timeDescription`, exact-value disagreement, normalised-value disagreement and semantic dispersion are different measures and can produce different conclusions. The query must not claim a reduction until the operational measure, eligible population and baseline are sufficiently defined.

### Query execution and result explanation are controlled by the declaration

The intended query path is:

1. The application supplies the relevant `entityGraph.json` description and the permitted graph-query capabilities to the LLM.
2. The LLM interprets the natural-language request and returns a Grain Declaration, measure specification, assumptions/unresolved decisions and proposed Cypher as a structured proposal.
3. The application checks that referenced node and relationship types exist in the supplied description, that the proposal is within read-only query permissions and resource limits, and that required decisions have been resolved. The application may request user clarification or approval before proceeding.
4. The application executes the permitted query against the connected graph and retains the exact query, declaration, parameters, execution context and returned records as investigation provenance.
5. The application checks declared result keys and expected grain properties against returned records where mechanically possible. It should detect, for example, duplicate rows at a declared unique result grain, missing expected grouping keys, or a mismatch between declared and observed population counts. These checks are evidence of consistency, not a universal proof that arbitrary Cypher implements the intended statistic.
6. The result viewer and LLM explanation must state what one row represents, the observation and measurement units, aggregation/comparison grain, population, sample sizes/denominators, measure definition, baseline, and material exclusions or limitations. Measures must not be presented without their units and grain context.
7. The user can inspect the declaration, generated Cypher, actual records and provenance, and navigate from a measure to the underlying graph entities and observations.

A declaration is an explicit statement of intended analytical behaviour, not proof that the query obeys it. The application must not accept the LLM's declaration as validation of its own query. Independent checks and tests are required to compare the declared grain with the actual query behaviour and returned data. Where such checks cannot be made reliably, the limitation must be visible rather than implied away.

### Explicit grain tests and validation

A3 should support explicit, repeatable tests of both the graph's structural grain and the LLM query process. These tests require a connected Neo4j environment and controlled fixture data or a known test dataset. They are not executable in a passive design discussion without that environment; the architectural requirement is that the test cases and mechanisms can be created and run when the application is connected.

The test suite should include at least:

- **Structural cardinality tests:** verify graph invariants described by the model, such as one `BELONGS_TO` target and one `EXECUTES_QUESTION_REVISION` input per Execution, and that the referenced TextRevision belongs to the frozen population of that Execution's ExperimentRevision.
- **Relationship-grain tests:** verify that membership and input associations have the expected endpoints and that relationship properties are attached to the association, not accidentally attributed to an endpoint entity.
- **Observation and grouping tests:** use fixtures with multiple TextRevisions and repeated Executions to prove that observations are grouped at the declared measurement grain and not pooled across unlike questions.
- **Comparison-population tests:** verify matched-cohort rules, baseline selection, exclusions and denominators across the ExperimentRevisions being compared.
- **Result-grain tests:** verify the expected uniqueness and cardinality of returned result keys, including negative tests in which an omitted grouping dimension creates duplicates or an over-aggregation produces fewer results than expected.
- **Measure tests:** use known fixture values to verify the selected variability calculation, treatment of missing/invalid outputs, normalization and direction of improvement.
- **LLM declaration tests:** give controlled natural-language questions to the LLM and compare its declared structural, observation, measurement, comparison and result grains against an expected test specification. Then execute its proposed query and verify the result against known fixture outcomes.
- **Regression tests:** rerun the same investigation cases when the model, prompt, `entityGraph.json` description or query-generation code changes, retaining the versions and results needed to explain a changed outcome.

Tests should include deliberately misleading or incomplete cases: uneven repeat counts, different TextRevision populations, missing values, duplicate associations, a changed result grain, or an ambiguous baseline. The expected outcome may be a correct calculation, a visible warning, a request for clarification or a safe refusal to calculate; silently producing a plausible number is not an acceptable pass condition.

The test design should distinguish **unit tests** from **connected integration tests**. Unit tests can validate the Grain Declaration contract, references to `entityGraph.json`, required declaration fields, measure-specification completeness, result-key definitions and deterministic grain-checking helpers without a live Neo4j connection. Tests that establish whether persisted nodes and relationships obey structural invariants, whether generated Cypher returns the correct population, and whether actual aggregation respects the declared grain require a connected Neo4j environment and controlled data. LLM behaviour tests also require the configured model/provider to be available; their prompts, model identity/configuration, expected declarations, generated Cypher and observed results should be retained so that regressions can be investigated. A test suite should make these environment dependencies explicit rather than presenting an offline test as proof of live graph behaviour.

This makes grain reasoning an observable and experimentally testable capability of the workbench. It also gives the user a way to validate that a natural-language investigation has respected the scientific unit of analysis, rather than relying on a persuasive LLM explanation.

## LLM-assisted, non-prescribed graph investigation

A3 is intended to support a human query console in which a user can ask an open-ended question about the persisted graph. The application can provide `entityGraph.json` to an LLM together with a controlled graph-query interface. The LLM uses the node, property and relationship semantics to reason about which graph facts are relevant and proposes a Cypher query. The application, not the LLM, controls validation, permissions, execution and access to Neo4j.

For example, a user might ask:

> Which revisions of experiment A produced the best reduction in variability of `timeDescription`?

The LLM could discover the Experiment/ExperimentRevision structure, identify the relevant execution and interpretation-result evidence, formulate a query and return the Cypher to the application. The application executes the permitted query and passes the records, entity identities and relationship context to the appropriate entity-aware visualisation capabilities. The user can inspect the generated Cypher and navigate from aggregate results to the underlying entities and evidence.

This is deliberately **non-prescribed analysis**: the application does not need a prebuilt report, named analysis function or bespoke UI for every question a user might ask. It supplies graph-aligned retrieval and visualisation capabilities; the question and the graph description guide the investigation. The LLM proposes the investigation, while the graph establishes the facts and the application governs execution.

The query path should initially be read-only and bounded by application-controlled permissions and resource limits. Generated Cypher should be visible and inspectable. Before execution, the LLM must provide the Grain Declaration described above; the application should require clarification or user approval for unresolved measure, population or baseline choices that materially affect the result. Results should preserve stable entity identities and provenance so that visualisations and explanations can be traced back to actual records. Every returned measure must explain its observation, measurement, aggregation/comparison and result grains, along with its population, denominator, measure definition and limitations. LLM explanations must remain distinguishable from query results. A declared grain is not proof of correct query behaviour: explicit tests against a connected graph and known data are required to validate the declaration and the result.

## Distinct responsibilities and analysis modes

A3 keeps four things distinct:

1. **Neo4j graph — authoritative facts:** actual node identities, relationship instances, properties, lifecycle states and persisted evidence.
2. **`entityGraph.json` — descriptive vocabulary:** descriptions of node and relationship types, properties and local semantics; not the graph instance and not authoritative evidence.
3. **Application — behaviour and controlled capabilities:** graph-aligned entity/relationship retrieval, mutation where permitted, validation, lifecycle operations, query execution, rendering, navigation and user interaction.
4. **LLM — reasoning and proposals:** interpretation of the human's investigative question, use of the descriptive vocabulary, proposal of Cypher and explanation of returned evidence. It does not create graph facts, authorise writes or establish results unsupported by returned records.

This creates two complementary analysis modes. **Experimental analysis** investigates interpreter behaviour using executions, findings, evidence and controlled comparisons. **Exploratory graph investigation** asks questions of the graph's structure and contents without requiring the application to have anticipated the question. Exploratory investigation may produce hypotheses that are subsequently tested through the experimental process; it does not replace or silently redefine that process.

## Schema Evidence Map — source spans, taxonomy occurrences and intersections

**Status:** An initial application implementation has been added as an A2-compatible investigative facility, 2026-12-14. It is an operational prototype of a capability intended to become a major part of the A3 investigative workspace. Its current limitations are recorded explicitly below; it is not yet a graph-persisted A3 evidence model.

The Schema Evidence Map investigates the relationship between the Text's source text, the evidence spans identified by an LLM for each Schema Property, and independently detected taxonomy vocabulary occurrences. It is a separate LLM task, not another rendering of the original structured interpretation.

### LLM property-evidence mapping

The input is frozen from the most recently completed successful Schema-mode Question Analysis batch: the exact Question text and resolved Experiment snapshot, including its Schema, Semantics and model configuration. The mapping request is composed separately and asks the LLM to return zero or more exact, contiguous, verbatim excerpts from the Question for every top-level Schema Property. A property may have no supporting text, one span or several spans. The request includes the Schema definitions and Semantics property meanings, but does not include taxonomy content. It is not conditioned on the structured interpretation values produced by the original Question Analysis.

The application executes the same composed mapping request sequentially for a user-selected repeat count (default 5; permitted range 1–50). Each request has its own Protocol entry, response, raw output and performance information. The model profile, provider options and JSON Schema response constraint are taken from the frozen source Experiment. A Stop request takes effect after the current model request completes. This is a repeated annotation process over one fixed Question and asset snapshot; it is not a repeat of the original Question Analysis execution.

Only exact excerpts that occur as unique substrings of the original Question are resolved to character offsets by the application. Excerpts not present verbatim are recorded as invalid. An excerpt that occurs more than once is marked ambiguous rather than assigned to an arbitrary occurrence. Offsets are JavaScript UTF-16 string offsets and refer to the unchanged original Question text.

### Repeated-span support and visualisation

For each Schema Property, the map records the number of usable mapping responses in which each source character is covered by an accepted evidence span. The text renderer uses this per-character support frequency to vary highlight opacity. A property summary also reports the number of responses containing evidence, the most common exact span set, and ambiguous or rejected excerpts.

Per-character support frequency is a descriptive stability signal, not a formal inter-annotator reliability coefficient and not Krippendorff's alpha. It must not be labelled or interpreted as such. Formal span/property agreement measures, including whether an appropriate use of Krippendorff's alpha can be defined for these observations, remain a separate statistical design question.

### Taxonomy HITs and FINDS

The application independently scans the original Question against the exact taxonomy asset pinned by the source Experiment, if one is present. This is a display-oriented occurrence scan, not the Experiment's configured taxonomy retrieval strategy and not an additional LLM request.

The initial `lexical-occurrence` v1 rules are:

- `canonicalName` values are matched as case-insensitive whole phrases;
- `synonyms` values, when present, are matched as case-insensitive whole phrases;
- non-stopword content tokens from `description` are matched as case-insensitive exact whole words;
- `form` and other non-vocabulary metadata are not searched; there is no stemming, lemmatisation or vector similarity.

A **HIT** is one occurrence and character range in the Question. A **FIND** is one taxonomy term that matches that occurrence. The same HIT can have multiple FINDS, including matches arising from different fields or different taxonomy terms. Matches for the same term and source occurrence are grouped, with their matched fields and values retained. This makes ambiguity and vocabulary overlap inspectable rather than collapsing every occurrence to one presumed concept.

The map request does not receive the taxonomy. Taxonomy HITs/FINDS are calculated independently by the application and displayed alongside the LLM property spans. Therefore an intersection is an observed overlap between two independently produced annotations; it does not establish that the taxonomy caused or influenced the LLM's span choice.

### Taxonomy/property intersection

For every taxonomy HIT and Schema Property, the map reports how many usable mapping responses contain an evidence span that overlaps the HIT, and how many contain a span that fully contains the HIT. This exposes cases such as a `Street` taxonomy occurrence being inside the `locationName` evidence span for a postal address. It also exposes cases where a vocabulary occurrence is not associated with any Schema Property, or is associated with different properties across responses.

Overlap is descriptive evidence only. It does not determine whether a taxonomy match is relevant to the current sense of a word, whether a property extraction is correct, or whether taxonomy influenced the LLM. Those questions require controlled experiments and human interpretation. In particular, a word occurring in a postal address can match a taxonomy synonym without the address occurrence being used in the domain-concept sense represented by that synonym.

### A2 implementation boundary and next evidence

The current map is session-local: its aggregate model is rendered in the Analysis workspace and each mapping request is visible in the Protocol inspector, but the map runs and aggregate are not yet persisted to Neo4j or included in a portable Domain package. The map is available after a successful Schema-mode Question Analysis and uses that batch's frozen Experiment snapshot. It does not yet compare maps across different Questions, Experiments, taxonomy revisions or retrieval strategies.

The immediate purpose is to inspect real Questions and observe span stability, taxonomy HIT/FINDS multiplicity and property intersections before deciding the durable graph representation, formal agreement statistics, cross-Experiment comparisons or integration with wider evidence analysis. Tests of the pure mapping, offset resolution, HIT/FIND grouping, intersection calculations and request composition run locally; live LLM behaviour still requires a connected application/provider environment.

## Architectural consequences

- No parallel application hierarchy or duplicated child-ID collections.
- No globally prescribed traversal paths or fixed-depth assumptions.
- Entity and relationship functionality is granular, locally defined and consistently patterned.
- Structural and visual views are projections over graph facts, not separate models.
- Graph semantics, including explicit structural grain for node and relationship types, are available as descriptions that can be consumed by application capabilities and LLM-assisted investigation.
- LLM-generated investigations declare their observation, measurement, aggregation/comparison and result grains, and explain measures in those terms.
- Grain declarations are treated as proposals to be checked, not self-validating proof; connected-environment tests validate structural invariants, query behaviour and expected results.
- Domain taxonomy and ontology are first-class interpretation assets, distinct from the workbench's `entityGraph.json` description.
- Higher-level workflows compose granular capabilities without taking structural authority away from the graph.
- Adding or changing a graph concept should normally require localised implementation and description changes, not broad changes to unrelated application code.

The amount and sequencing of refactoring required to reach A3 may be substantial and will be addressed in a separate transitional roadmap. No A3 migration phases or implementation sequence are defined here.

---

## Domain, Asset, Text and Experiment identity model

**Status:** Conceptual identity and ownership direction. The Domain capability definition and the Text terminology replace the earlier Question-centric design language. A2 code and terminal documentation use `Question` / `QuestionRevision`; earlier diagrams and implementation examples retain that terminology as historical context. A3 implements its own generic Text model when that capability is introduced; no migration of A2 is implied. The Asset identity, revision and Asset Type Registry direction is agreed conceptually; the schema-driven editor and persistence workflow remain to be implemented and proven. Exact Neo4j labels, relationship cardinalities, identifier-generation rules, constraints and transaction design remain to be specified.

### Graph schema evolution and administrative boundary

**Agreed A3 implementation rule:** Graph schema management is administrative, separate from normal execution of the Workbench. No operational repository or feature may initiate schema changes.

The opening screen connects to the fixed A3 database and checks its schema read-only; explicit **Apply graph migrations** is the convenience administration point. The migration collection is numbered by consecutive variable-width integer filename prefixes, starting at 0. The highest available migration determines the required version. Migration 0 exclusively establishes the metadata infrastructure (`A3GraphMetadata` and its unique key) and requires an empty graph. All non-empty databases must contain exactly one valid A3 metadata node with the correct identity and an integer applied version. Missing, invalid or duplicate metadata and failed verification of a recorded schema are database consistency errors: report the error, stop, and refer the inconsistency to the DBA. No automatic repair, deletion or downgrade is permitted.

Every subsequent migration is idempotent, ordered numerically and verified before the client migration runner records its successful version. The Cypher script defines the server-side changes; the client owns sequencing, completion verification, version advancement and reporting. Failure stops the sequence, and partial changes can be retried by explicitly reapplying the outstanding migration after checking the persisted state. Migration-level atomicity is not assumed. Previously applied migrations remain immutable. Only a verified schema whose applied version equals the highest available version allows entry into the operational Workbench. Verify metadata infrastructure and the current version’s expected schema; earlier migration postconditions may have been superseded by later migrations.

The practical migration catalog, statement conventions and acceptance checks are recorded in [A3 README](../README.md#graph-schema-lifecycle).

### Physical and lexical identity; navigable locality

**Agreed:** Every named entity has immutable physical identity (GUID where the entity has one) and immutable lexical identity (the name within its owning scope). Deactivation preserves both identities and reserves the name; reactivation retains them. Descriptions may evolve under lifecycle rules. Changing a name means a new entity identity rather than renaming an existing one. This supersedes earlier mutable-name decisions. Stable names protect experimental integrity and the human-readable record, not just navigation. In the present A3 application, Domain name immutability is enforced in the UI and the operational repository without changing the graph schema. The existing controlled deletion policy is unchanged; permanent deletion is distinct from deactivation and the name is no longer reserved by a deleted node. The future treatment of historical paths after deletion/reuse requires explicit design.

Working-context locality can address graph entities and deeper content within an immutable revision without requiring additional graph nodes. The breadcrumb is a visual representation of that locality. We intend to support both copyable logical paths (lexical identity) and physical paths (immutable identity), and paste/navigation by either. Fully qualified paths include the `structuredOutputWorkbench/a3/` namespace. Path encoding, content-relative identity, resolution and copy/paste behaviour remain to be agreed. Stable paths also permit flat entity packages using a reversible, collision-free filename encoding; neither that encoding nor a package format is approved yet. This pertains to entity packages, not project-relative source patches.

### Domain identity and capability boundary

A **Domain** represents a bounded application capability with a coherent interpretation purpose. Its boundary is determined by the requirements of that capability, not automatically by the boundaries of a wider business domain, product, application or platform. A Domain is not merely a container for assets that happen to be technically or organisationally related.

The Domain definition records the reasoning for the partition:

| Property | Meaning |
| --- | --- |
| `domainName` | An immutable human-readable name, unique within the Workbench Domain Registry across all lifecycle states. |
| `capability` | The specific application capability the Domain exists to support. |
| `purpose` | What the Domain is intended to interpret, determine or enable. |
| `scope` | The responsibilities and requirements that belong within it. |
| `boundaries` | What is deliberately outside its responsibility, including responsibility passed to another capability. |
| `context` *(optional)* | The wider application, product or business setting in which the capability exists. |

The first five properties are required in the Domain definition; `context` is optional. Domain creation should help the experimenter decide whether a distinct capability warrants a separate partition, rather than simply collecting metadata after the decision has already been made. `domainId` is an application-generated, immutable GUID. `domainName` is unique within the Workbench Domain Registry; it is the immutable lexical identity, complementary to the physical GUID.

A Domain may contain multiple Schemas and other interpretation assets when they support the same coherent capability. Conversely, two capabilities may deserve separate Domains even when they belong to the same application or classical business domain. Related Domains may use a shared Context or an explicit association; this does not require a parent Initiative or a Domain hierarchy. The guiding test is whether the Texts, assets and Experiments make sense together when considered in relation to the capability they support.

A Domain has an application-generated immutable GUID in `domainId` and is the outermost unit of unique containment, packaging, transport and isolation. Its `domainName` is unique within the Workbench Domain Registry. It owns its Asset, Text and Experiment identities. It does not maintain a collection of child IDs merely to describe membership. Each directly owned identity records its immediate parent relationship to the Domain; ancestry is derived by graph traversal.

The intended containment pattern is:

- Text → Domain
- Schema / Semantics / Guidance / Ontology / Taxonomy and other asset identities → Domain
- Experiment → Domain
- Text Revision → Text
- Asset Revision → its logical asset identity
- Experiment Revision → Experiment
- Execution → exact Experiment Revision
- Unit Test identity/revisions and Group/Test Strategy definitions → their Experiment
- Unit Test instance → its exact Unit Test revision and frozen Experiment evidence population; one aggregate verdict supported by data-grain observations
- Execution-level evaluation and analysis records → their immediate owning execution or analysis record, as appropriate

Ownership relationships are distinct from dependency relationships. For example, an Experiment belongs to a Domain, but its use of an exact Asset Revision and its inclusion of an exact Text Revision are dependency/participation facts, not ownership.

A child identity belongs to one Domain. Cross-Domain reuse is by explicit import or clone, with provenance, rather than by silently sharing or transferring the original identity. Removing an ownership relationship must not disguise historical provenance.

### Domain lifecycle and retention

A Domain has an operational lifecycle separate from the draft/sealed lifecycle of its constituent assets and other versioned definitions:

- `draft`: a birth-cycle state for a new or cloned Domain whose required descriptive properties and/or composition may be incomplete. A draft Domain is not available for normal operational work.
- `active`: the Domain has passed its activation integrity checks and is available for normal work.
- `inactive`: a previously active Domain has been deliberately removed from normal work. It remains fully inspectable and read-only, and may be reactivated.
- permanent deletion: an explicit end-of-life operation, available only after deactivation.

A new or cloned Domain starts as `draft`. Transition to `active` requires the mandatory Domain properties (`domainName`, `capability`, `purpose`, `scope` and `boundaries`) to be populated, together with Domain identity, ownership and composition integrity checks. `context` remains optional. Activation does **not** require every constituent Asset or Text revision to be sealed, nor does it require an Experiment to be runnable. Draft assets may remain in an active Domain while they are being developed. Experiment readiness and Start are separate gates: an Experiment may only pin exact sealed revisions for its required dependencies.

An inactive Domain remains an inspection surface for all retained information, including assets and revisions, Texts and revisions, Experiments and revisions, Test Strategies, Executions, Unit Test evaluations, attempts, observations, analyses and associated evidence. Inactive is not a deletion state and is not a promise of indefinite retention. Reactivation restores normal working capability.

Permanent deletion requires the Domain to be inactive, a preview of the Domain and its owned data to be removed, and explicit user confirmation. The Workbench should offer an optional export before deletion, but export is not mandatory. No automatic expiry or mandatory retention period is specified. Deletion removes the Domain and its Domain-owned graph data, including historical experimental evidence; it must not leave orphaned owned records. This supports deliberately disposable training and sandpit Domains as well as normal retirement.

### Domain cloning

Cloning creates a new, independent Domain as a fresh starting point for another experimental life. It copies reusable configuration and structure, not experimental history.

The cloned Domain receives:

- A new application-generated `domainId` GUID.
- A new unique `domainName`, defaulted by appending `-copy` to the source name. If that name already exists, the UI may generate a collision-safe suffix such as `-copy-2`, `-copy-3`, and so on. The source `domainId` and `domainName` must never be reused.
- `draft` status.
- Blank required descriptive properties (`capability`, `purpose`, `scope` and `boundaries`) and blank optional `context`, for the new owner to define the cloned capability's purpose and boundary.

The clone includes the reusable Domain composition: Assets, Text definitions, Experiment definitions/configurations, UnitTest identities and definitions, Groups and their membership/inclusion relationships. Copied entities receive new identities in the cloned Domain. Relationships within the copied composition are remapped to those new identities; there are no shared ownership links or live dependencies back to the source Domain. Copied definitions are reset to draft as appropriate, including copied Assets and Texts, Experiment configurations, UnitTest revisions and Group revisions. The cloned Domain must be reviewed and its constituent definitions independently sealed before they can be used in a started Experiment.

For each Asset, the default source content is its latest sealed revision at the time the clone is created. The user may select a specific source revision for an individual Asset instead. The word `latest` is resolved at clone time to an exact source revision and retained as clone provenance; it is not stored as a live reference. Copying the complete historical Asset revision chain is an optional advanced choice, not the default. Regardless of source selection, the copied Asset in the new Domain has a new identity and starts as a draft; it does not retain a dependency on the source Asset.

The clone does not copy experimental history or evidence. In particular, it excludes Executions, UnitTestEvaluations, EvaluationAttempts, EvaluationObservations, AnalysisRuns, findings, interventions and other result/evidence records. The intended result is a Domain with the reusable structure and definitions of the source but no record of any experiment having been run in the clone.


### Asset identity and revision model

An **Asset** is the stable, Domain-owned identity for one interpretation asset, regardless of its concrete type. Schema, Semantics, Guidance, Ontology, Taxonomy and future interpretation assets use the same identity/revision pattern. The `assetType` identifies the concrete type; type-specific structure and validation belong to the Asset Type definition and the revision's content, not to a different generic identity shape for every type.

The stable Asset identity has the following target properties:

| Property | Responsibility |
| --- | --- |
| `assetId` | Application-generated, immutable GUID. Stable identity of the Asset. |
| `assetType` | Immutable, language-neutral machine key identifying the Asset Type. The key is a code/registry binding, not a display label. Changing type requires a new Asset identity. |
| `assetName` | Immutable lexical identity, unique across **all Asset Types within the owning Domain**, including inactive Assets. Physical references use `assetId`. |
| `description` | Identity-level explanation of the Asset's purpose. It is not revision content and may be blank while the Asset is first being drafted, but must be non-empty before the first AssetRevision can be sealed. |
| `status` | Asset availability: `active` or `inactive`. A new Asset starts `active`. This is separate from the lifecycle of an individual AssetRevision. |
| `createdAt`, `createdBy` | Asset identity creation audit. |
| `updatedAt`, `updatedBy` | Audit of the latest change to the Asset identity, such as its name or description. This is aggregate identity audit, not field-by-field history. |

The generic Asset identity does not carry type-specific metadata beyond its type, name and description. Its type-specific data lives in `AssetRevision.content`. The registry supplies the human-readable type label; a translated/display label is not duplicated on the Asset identity. When an Asset is copied as a new identity, its name defaults to the source name with `-copy` appended; uniqueness collisions are resolved with a further suffix.

Asset deactivation is an availability decision, not a revision operation. An inactive Asset is excluded from new experimental configurations but remains resolvable through historical ExperimentRevisions and their evidence, and remains available for inspection. Reactivation restores availability for new use. Inspection does not imply permission to create or edit a draft: an inactive Asset must be reactivated before draft creation or editing. There is no individual Asset deletion operation; permanent removal occurs through deletion of its owning Domain. The lifecycle of an AssetRevision is only `draft` or `sealed`; there is no `deactivated` or `inactive` draft state.

An Asset has a sequence of `AssetRevision` records. Each revision has its own application-generated immutable `assetRevisionId`, its parent Asset identity, revision `version`, JSON `content`, canonical `contentHash`, `definitionVersion`, `lifecycleStatus`, and creation/update/sealing audit. Its lifecycle is `draft` or `sealed`:

- There is at most **one outstanding draft revision per Asset**. It is the next proposed revision, not a branch or a parallel working copy.
- The revision version is a monotonically increasing integer scoped to its Asset and is allocated when the revision is sealed. Versions are never reused. A draft represents the next revision in sequence; it does not create a second versioning scheme. This `AssetRevision.version` sequence is separate from the Asset Type's `definitionVersion` sequence: both use the same integer convention, but one versions content under an Asset identity and the other versions the application definition for an Asset Type.
- A successful full content validation is required before sealing. Sealing computes the canonical content hash, assigns the next revision version, records sealing provenance and makes the revision immutable.
- The hash covers the canonicalised JSON `content` only. It excludes identity, version, lifecycle and audit metadata.
- The generic lifecycle treats `content` as an opaque JSON object. The Asset Type definition owns its internal structure and validation.
- Draft saves are persisted to Neo4j as they are made. Draft update audit fields change on save; the UI should make saving, saved and save-failed states observable. There is no separate unsaved local draft as the authoritative copy.
- A sealed revision's content and metadata are immutable. Changing content creates a new draft revision.

The `AssetRevision` target audit fields are `createdAt`, `createdBy`, `updatedAt`, `updatedBy`, `sealedAt` and `sealedBy`. `definitionVersion` records the Asset Type definition used to create and maintain the draft and is retained on the sealed revision. It is the sole Asset Type/validator provenance version; there is no separate `validatorVersion` field.

### Asset draft workflow

Creating an Asset creates its stable identity and initial draft AssetRevision atomically, starts the Asset as `active`, and opens the Draft Editor. The creation interaction asks only for `assetType`, `assetName` and `description`; the application generates the IDs and the initial type-specific draft content. The Asset Type's starter content is used when no sealed source revision exists.

For an existing Asset, `New Draft Revision` starts from the latest sealed revision. The user can instead select any earlier sealed revision through `Clone This One`. A compatible source revision is copied without transformation and the new draft records a `DERIVED_FROM` relationship to the exact selected sealed revision. If an outstanding draft already exists, replacing it requires an explicit confirmation; the old draft is discarded and replaced. Drafts do not form a history or branch structure. The new draft remains the one outstanding next revision of the same Asset identity.

An Asset's stable identity, including `assetType`, survives successive revisions. The Asset name is immutable. Its description can change without creating a new AssetRevision because it describes the logical Asset, not the content of a particular revision. The description must nevertheless be present before the first revision is sealed, so a sealed Asset has an explained purpose.

### Asset Type Registry and schema-driven content editor

The Asset Type Registry is part of the **self-contained Workbench application**. It is centrally maintained with the application code, version-controlled and shipped with the Workbench. It is not Domain-owned data, is not user-invented at runtime, and is not an external plug-in or remote implementation framework. A Domain stores the stable `assetType` key and the Asset's content; it does not carry copies of editor definitions, validators or executable implementations.

Each registry entry has a stable machine identifier (`assetType`) and a human-readable label supplied by the registry. It defines the type's starter content, content definition, validator and any type-specific editor handling. The registry definition is a cohesive unit: changes to its content structure, validation, controls, UI extensions or starter content are changes to that Asset Type definition.

The editor is schema-driven; it is **not a raw JSON editor**. The user edits fields and controls, and the Workbench constructs the JSON content. The agreed starting point is one authoritative JSON Schema Draft-07 definition per Asset Type, used both to generate the common editor and to validate `AssetRevision.content`. The Workbench uses Ajv 8 with the validator vendored locally; there is no runtime CDN dependency. The editor schema mechanism is distinct from an experimental Schema Asset that the user may create and test.

The common editor supports the JSON data types `string`, `number`, `boolean`, `object` and `array`, including nested objects and arrays. The definition can specify required and optional fields, enumerated values, and ordinary constraints such as length, range, pattern and cardinality. Definitions also supply human-readable field labels and descriptions/help. Narrow Asset-Type UI extensions may choose controls or progressive presentation and provide explicit add/remove interactions for nested arrays and typed map/dictionary structures. Validation runs on every field edit, without a planned debounce. The status line exposes the current result (for example, `[Schema: VALID]` or `[Schema: INVALID]`); sealing performs the authoritative full validation.

Ordinary objects are closed by default: arbitrary undeclared properties are not universally accepted. A named map/dictionary is an explicit structure declared by the type definition, not an unrestricted `additionalProperties` escape hatch. Empty optional fields are omitted from generated JSON unless the definition explicitly permits or requires `null`; absence and `null` remain distinct. Defaults are minimal and technical only, such as an unambiguous empty collection. The editor must not invent semantic values or interpretation decisions. Unsupported JSON Schema keywords or custom extensions are rejected rather than silently interpreted.

### Asset Type definition versioning and compatibility

Each Asset Type has its own independent, monotonically increasing integer `definitionVersion`. This uses the Workbench's common versioning convention; it is not semantic versioning. Changing one Asset Type does not increment another. **Every change** to an Asset Type definition increments its version, including presentation-only changes. The version identifies the complete registry definition: content schema, validator, UI extensions/controls and starter content.

Each definition also declares `compatibleFromVersion`, the lowest earlier definition version whose content the current definition can safely clone. Compatibility is a continuous inclusive range:

```text
compatibleFromVersion <= revision.definitionVersion <= current definitionVersion
```

There are no compatibility lists or per-version exceptions. Compatibility is an engineering guarantee: the current definition must be able to open, edit, validate and save content created under every definition version in that range **without transforming the existing content**. If a definition change breaks that guarantee for an earlier version, `compatibleFromVersion` moves forward. Compatibility is not permission to migrate data.

Every AssetRevision, including a draft, records the `definitionVersion` under which it was created. If an older draft is inside the current compatibility range and is opened and saved using the newer editor, its `definitionVersion` advances to the current definition version on that first save. This does not create a new AssetRevision or consume another Asset revision number. Recording the current definition avoids leaving the draft unnecessarily near the end of the compatibility window. A changed validator is part of a changed definition and therefore increments `definitionVersion`; a separate validator version is unnecessary.

When a sealed source revision is within the compatibility window, the current editor clones its JSON content as-is. If it is older than `compatibleFromVersion`, the current editor cannot clone it: the user receives a message and a blank draft in the current content shape. No data conversion, migration code, migration history or legacy editor is introduced.

An outstanding draft can also become incompatible after a Workbench update. The current editor cannot safely open or continue that content. The UI offers a download of the draft's original JSON; when the user proceeds, the incompatible draft is discarded and replaced with a **new AssetRevision identity**, fresh creation audit and blank content from the current Asset Type definition. The downloaded JSON is the preservation mechanism outside the Workbench. The old content is not retained as a hidden draft, reinterpreted, or migrated. This is an intentional boundary: migration and the associated product-lifecycle responsibilities are outside this project's scope.

A historical sealed revision may be visually inspected only when the Workbench's existing visualisation mechanisms can render its content faithfully. If they cannot, the Workbench says that the revision cannot be visualised. Building a legacy visualisation framework solely to render incompatible old content is not required.

The first working schema-driven editor will be used to judge the practical effort of compatibility testing. A representative fixture-based test may be useful, but an elaborate compatibility test framework is not a precondition and is deliberately deferred until the editor exists. The Workbench is an engineering workbench for investigation and learning, not a commercial product promising indefinite support for every historical content shape.

### Domain release and package distinction

A separate Domain Release identity/model is **not required for the initial implementation**. A release operation builds the next Release Package, whose deliverable is the selected asset content. Its release identifier is the `major.minor.build` value; it is not a separately evolving Domain-owned identity with its own revision chain. Whether previous Release Packages are retained, whether an earlier package can be rebuilt from a retained snapshot, and how a Release Package relates to a Domain Package remain open.

A **Domain Package** serves a different purpose: it is the portable representation needed to import a Domain into another Workbench. Its exact contents, manifest, compatibility/capability reporting and export profiles remain open and are deliberately deferred. A browser-based Workbench can assemble a ZIP in JavaScript and offer it as a browser download; the implementation may use a locally vendored ZIP library. This is a delivery mechanism, not a decision about the package's content contract.

### Text identity and revision identity

A **Text** is a generic, Domain-owned input definition. `Question` is too domain-specific for the workbench's generic model: a Text may be a question in one application, but it may be an instruction, request, utterance, message or another form of input in a different capability.

A Text is a stable logical identity owned by exactly one Domain. Its content and author-maintained description are represented by separate Text Revision entities owned by that Text. The conceptual identity split is:

- `textId`: stable identity of the logical Text within its Domain.
- `textRevisionId`: identity of one particular revision.
- `version`: human-readable, monotonically allocated revision number for that Text, assigned when the revision is sealed.
- `contentHash`: integrity fingerprint of the canonical revision content, recorded on sealing.

A Text Revision can be a mutable draft. Once sealed, it is immutable. A change to sealed content creates a new draft revision based on the prior sealed revision; it does not alter the sealed revision. Experiments reference the exact sealed Text Revision, never an abstract Text or a mutable “latest” pointer.

The initial Text content is deliberately small: `text`, optional `purpose` and optional `authorNotes`. Character/word counts and content hashes are computed by the application rather than hand-authored. Corpus role, complexity, relevance and other Experiment-specific classifications do not belong intrinsically to the Text. Whether further descriptive or analytical measures add value should be decided from evidence rather than added speculatively to the initial identity model.

### Experiment identity and scope

An Experiment has a stable `experimentId` and belongs directly to one Domain. It represents a logical experimental identity. Each numbered, reproducible configuration is represented by an `ExperimentRevision` owned by that Experiment. One ExperimentRevision has one singular interpretation-asset scope; A/B/C comparisons are made between separate Experiments, each with its own singular scope. Successive configurations of the same logical Experiment are represented by successive ExperimentRevisions.

Each ExperimentRevision carries its own [Objective](TestStrategy.md#why-this-revision-exists) (proposed property `objective`, plain text). It records what the researcher seeks to establish with this particular configuration, including the first baseline. The Experiment retains its continuing purpose. The objective is editable in draft and immutable once sealed. Change descriptions, acceptance criteria and conclusions remain distinct. Every ExperimentRevision requires a non-blank Objective before sealing, including automatically provisioned revisions.

An ExperimentRevision is assembled as a mutable draft. Its definition includes exact references to sealed revisions of all versioned interpretation assets and other versioned dependencies required by the experiment, including any versioned model profile or execution configuration selected as part of that definition. Its Text Corpus consists of references to exact sealed Text Revisions. Corpus membership and the role assigned to each Text belong to the ExperimentRevision-to-TextRevision association, not to the Text itself. Initial roles are Core, Extended and Outlier; the role and any assignment rationale may differ between ExperimentRevisions that use the same Text Revision.

The Experiment's Test Strategy is an Experiment-scope evaluation mechanism, not a property of an individual Text/corpus assignment or ExperimentRevision. A stable UnitTest is owned by the Experiment and evolves through sealed UnitTestRevisions. A UnitTestEvaluation binds one exact sealed revision to one exact ExperimentRevision and one frozen Execution population. The MVP built-in evaluator examines every Execution in that population independently and produces one aggregate Unit Test verdict. Each EvaluationAttempt owns its EvaluationObservations, which reference canonical Execution evidence and retain immutable snapshots of observed values. Operational `state` is separate from the aggregate `verdict`; `NOT_EVALUABLE` is a legitimate outcome, while evaluator execution failure is operational. Groups organise tests into experimenter-chosen perspectives and may be orthogonal, overlapping or deliberately composed through explicit inclusion. A test's originator is distinct from its Group membership. The complete conceptual contract, including evaluation, attempt and observation structures, is in [ExperimentQuality.md](ExperimentQuality.md).

**Sealing an ExperimentRevision freezes the experimental conditions.** Sealing validates, versions and freezes its exact asset-revision selections, Text Revision population, per-Text corpus roles, subject/model/runtime configuration, relationship properties and other experimental rules. It does not freeze the future evolution of the Experiment's Test Strategy. The Test Strategy, Unit Test revisions and Group composition are revisioned independently so that the experimenter can refine an evaluation criterion and apply a new sealed test revision to already-frozen response evidence without repeating model execution or changing the ExperimentRevision. A changed Subject configuration or Stimulus population requires a new draft ExperimentRevision; a changed evaluation criterion requires a new Unit Test revision. Drafts and abandoned ExperimentRevision drafts do not consume revision numbers. The first successfully sealed ExperimentRevision is v1; subsequent sealed revisions receive the next sequential integer within that Experiment identity.

The sealed ExperimentRevision has an inspectable manifest or equivalent integrity fingerprint. It must never retain a mutable reference such as “latest version”; every experimental dependency is pinned to a specific revision or frozen definition. Repeated executions of a sealed ExperimentRevision use that same frozen experimental configuration. Each Execution additionally retains the actual provider, model tag, parameters, request/runtime details and execution provenance observed on that run. The evidence population used by a UnitTestEvaluation must itself be frozen and identifiable. Each evaluation binds one exact UnitTestRevision to one exact ExperimentRevision and that population. In the MVP the population is the whole relevant frozen set of schema-valid Executions; captured schema-invalid Executions are excluded. The built-in evaluator checks each eligible Execution independently, producing one observation per eligible Execution and one Unit Test verdict. The evaluation's operational `state` is distinct from its `verdict`; `result` carries the detailed observations and evidence. UnitTestRevisions evolve independently of ExperimentRevisions and do not alter the experimental configuration or captured response evidence.

The existing project manifest represents an Experiment configuration with a stable `id` and a `version` (for example, `guidance-isolation` v9). The graph model preserves that distinction as a stable `Experiment` identity and separately identified `ExperimentRevision` nodes. Each Execution belongs to the exact sealed ExperimentRevision under which it ran, never merely to the logical Experiment or to a mutable draft. New drafts are created from a selected prior sealed revision where appropriate; the exact copy-forward policy for every association and runtime rule remains to be specified.

### Reproducibility and local graph hierarchy

Replay, reproducibility and later root-cause analysis depend on preserving exact references, not on relying on the current state of an asset or reconstructing historical scope from mutable configuration.

Each entity records its immediate containment parent only. Full Domain/Experiment ancestry is derived by graph traversal. Dependency edges are separate and point to exact immutable revisions or frozen definitions. For example, an Experiment belongs to a Domain and owns its ExperimentRevisions; an ExperimentRevision uses a particular Schema Revision and includes a particular Text Revision. The Experiment's Test Strategy separately identifies sealed Unit Test and Group definitions; a Unit Test instance points to the exact test revision and frozen evidence population it evaluates, and records one aggregate verdict with the supporting data-grain observations. The Text Revision remains owned by its Text, and the Text remains owned by its Domain.

### Relationship-first graph modelling

The graph is relationship-centred. Nodes provide identities and descriptions of entities; relationships express meaningful facts about how those entities are connected. Relationships are active parts of the domain model, not merely structural links between otherwise self-contained nodes.

The graph follows three complementary relationship dimensions:

- **Vertical — ownership and containment:** `OWNS` connects an owning identity to its immediate child identity. The immediate Domain-owned identity categories are Asset, Text and Experiment. Vertical ownership can continue below those entities where an entity genuinely owns independent descendants; for example, an Experiment owns UnitTest and Group identities. Do not add a new direct Domain child category speculatively; introduce one when a real capability requires it, following the same identity and ownership pattern.
- **Horizontal — revision history:** `HAS_REVISION` connects a stable logical identity to its revisions. Revision history is separate from vertical ownership. Asset, Text and Experiment identities have their respective revision entities; UnitTest and Group identities follow the same pattern within an Experiment.
- **Semantic cross-links — dependency and participation:** specifically named relationships connect entities across the ownership and revision axes, for example an ExperimentRevision using an exact AssetRevision or including an exact TextRevision. These relationships do not transfer ownership and do not replace revision history.

This gives the graph a consistent shape: vertical traversal answers who owns what; horizontal traversal answers how an identity has evolved; semantic cross-links answer which exact entities or revisions participate in a particular configuration or activity. Visualisation and read-model grain should align with these relationship meanings rather than flattening them into an ambiguous hierarchy.

The immediate Domain-owned identity categories are therefore:

```cypher
(:Domain)-[:OWNS]->(:Asset)
(:Domain)-[:OWNS]->(:Text)
(:Domain)-[:OWNS]->(:Experiment)
```

The same generic ownership relationship is used for further direct containment where appropriate, such as:

```cypher
(:Experiment)-[:OWNS]->(:UnitTest)
(:Experiment)-[:OWNS]->(:Group)
```

Stable identities connect horizontally to revisions using the generic revision relationship:

```cypher
(:Asset)-[:HAS_REVISION]->(:AssetRevision)
(:Text)-[:HAS_REVISION]->(:TextRevision)
(:Experiment)-[:HAS_REVISION]->(:ExperimentRevision)
(:UnitTest)-[:HAS_REVISION]->(:UnitTestRevision)
(:Group)-[:HAS_REVISION]->(:GroupRevision)
```

These are the agreed conceptual relationship conventions. Exact Neo4j labels, uniqueness constraints, cardinality enforcement and transaction design remain implementation details to specify.

**Model a fact at the lowest level where it is true.** When a fact describes the nature, context, role, qualification, provenance or rationale of an association between two entities, prefer a property on that relationship rather than placing it on either endpoint.

For example, a Text's corpus role is not an intrinsic property of the Text or its revision. It describes that revision's participation in a particular ExperimentRevision, so it belongs to the ExperimentRevision-to-TextRevision association:

```cypher
(:ExperimentRevision)
    -[:INCLUDES_TEXT_REVISION {
        corpusRole: "Core",
        assignmentRationale: "..."
    }]->
(:TextRevision)
```

The same principle applies to an Experiment's use of an Asset Revision: the relationship carries the functional role or slot that revision fulfils in that Experiment. A derivation relationship may carry the transformation or rationale. An assessment relationship may carry the assessment type, outcome and evidence basis. Each relationship's properties must be justified by its semantics.

Use a node when the thing has an independent identity, lifecycle or needs to participate in further relationships. Use a relationship when the fact is inherently about the association between its endpoints. A relationship may be promoted to an association node if it genuinely acquires its own identity, lifecycle, audit history or relationships; do not introduce such nodes pre-emptively merely because a relationship has several properties.

This convention complements the localised hierarchy rule: containment relationships identify immediate ownership, while dependency and other semantic relationships express use, participation, derivation, assessment and provenance.

### Experiment dependency relationships and cardinalities

**Agreed conceptual dependencies:** an ExperimentRevision uses exact sealed Asset Revisions and includes exact sealed Text Revisions. A stable Experiment owns UnitTest and Group identities. A UnitTest has an immutable `testKey` and an independently evolving sequence of UnitTestRevisions; it is not owned by a Text/corpus assignment or ExperimentRevision. A UnitTestEvaluation binds one exact sealed UnitTestRevision to one exact ExperimentRevision and one frozen Execution population. In the MVP, the built-in evaluator checks each Execution independently and records one observation per Execution plus one overall verdict. The evaluation's operational `state` is distinct from that verdict. The precise graph representation of Test Strategy, UnitTests, Groups, inclusion, evaluation instances, attempts and observations remains to be designed; the conceptual scope and lifecycle are defined in [ExperimentQuality.md](ExperimentQuality.md).

For versioned assets, use one generic relationship type and express the functional role on that relationship:

```cypher
(:ExperimentRevision)-[:USES_ASSET_REVISION { assetRole: "schema" }]->(:AssetRevision)
(:ExperimentRevision)-[:USES_ASSET_REVISION { assetRole: "semantics" }]->(:AssetRevision)
(:ExperimentRevision)-[:USES_ASSET_REVISION { assetRole: "guidance" }]->(:AssetRevision)
(:ExperimentRevision)-[:USES_ASSET_REVISION { assetRole: "ontology" }]->(:AssetRevision)
(:ExperimentRevision)-[:USES_ASSET_REVISION { assetRole: "taxonomy" }]->(:AssetRevision)
```

For each functional `assetRole`, an ExperimentRevision uses at most one Asset Revision. A role may be optional; when required by the Domain/configuration contract, it must have exactly one selected revision before sealing. Every referenced Asset Revision must be sealed and pinned by exact identity. There is no mutable `latest` reference.

### Execution identifies its Text Revision input

One **Execution** represents one invocation of the interpreter against one Text Revision. A batch or repeat operation creates multiple individual Executions; it does not make one Execution represent multiple Texts.

The conceptual graph relationships are:

```cypher
(:Execution)-[:BELONGS_TO]->(:ExperimentRevision)
(:Execution)-[:EXECUTES_TEXT_REVISION]->(:TextRevision)
```

The Execution belongs to one exact sealed ExperimentRevision, which provides the frozen Subject configuration, runtime rules and Text Corpus. The second relationship identifies the exact Text Revision supplied as input to that particular Execution. Unit Test definitions are not attached to this input relationship; they are Experiment-scope evaluations of captured response evidence. An Execution has exactly one `EXECUTES_TEXT_REVISION` relationship. The Text Revision must already be included in the frozen corpus of the ExperimentRevision to which the Execution belongs.

The input relationship records what the interpreter was asked to process; it does not imply successful completion. A failed or interrupted Execution retains the relationship because the attempted input is still important evidence. Execution state and lifecycle facts belong on the Execution.

### Ad-hoc input

The initial model excludes unregistered ad-hoc input. Every Execution receives a sealed Text Revision included in its ExperimentRevision's frozen corpus. A future Ad-hoc convenience action must not create a second kind of Execution or bypass the Text Bank. It should create a Domain-owned Text and Text Revision, construct and seal an appropriate ExperimentRevision including that revision, and then use the ordinary one-Text Execution path. The exact derivation/provenance model remains open.

## What we should never ask an LLM to do

**Do not make an LLM the authority for deterministic operations, exact data handling, enforcement, or facts that belong to an authoritative system.** The LLM is used to interpret meaning and produce bounded proposals. The application and its dependable services own operations whose correctness can and should be established by code, controlled data, or an authoritative source.

This is a responsibility boundary, not a prohibition on discussing these subjects with an LLM. The model may identify the information needed, explain a result, or propose an action. It must not be the component whose unverified answer determines the canonical value or authorises the action.

| Responsibility | Do not delegate authority to the LLM | Application / service responsibility |
| --- | --- | --- |
| Deterministic conversion and calculation | Exact arithmetic, unit/currency conversion, coordinate transforms, date arithmetic, timezone offset calculation, or other repeatable transformations where a deterministic implementation is available | Apply a tested algorithm/library to the interpreted inputs and authoritative context; retain inputs, outputs and method/version provenance |
| Identity and exact references | Creating persistent IDs, foreign keys, candidate IDs, graph relationship IDs, or inventing/matching opaque identifiers | Generate IDs, resolve references against known records, enforce referential integrity and preserve exact identity |
| Validation and acceptance | Deciding that its own response is valid, that evidence is sufficient, or that a proposal may be persisted | Validate schema, types, invariants, evidence references and business rules; enforce all-or-nothing acceptance gates |
| Scope and authority | Choosing or silently expanding an Experiment, execution population, analysis scope, user permissions or available actions | Resolve and freeze scope; apply access controls; require the appropriate user or system authorisation |
| Persistence and side effects | Writing directly to canonical stores, changing configuration, or treating a proposed action as completed | Control transactions, persistence, retries, idempotency and observable side effects |
| Authoritative or current facts | Guessing external state, live availability, current prices, official rules, or facts that are answerable from a designated source | Retrieve from the configured authoritative source, identify freshness and provenance, or report that verification is unavailable |
| Exact transport and preservation | Reconstructing opaque values, silently normalising exact user text, fabricating quotations, or asserting that an excerpt is an exact source match | Preserve raw values where required; perform deterministic serialization and transport; verify exact excerpts and canonical representations |
| Metrics and aggregation | Inventing counts, totals, rates, comparisons or statistical conclusions from ungoverned samples | Calculate from defined populations and declared grains; expose measure definitions, denominators and limitations |

The model can still contribute semantic judgement where judgement is genuinely required: extracting intent, classifying ambiguous language, identifying candidate meanings, explaining evidence and proposing possible changes. Those outputs remain proposals or interpretations until the application validates them and, where appropriate, a human accepts them.

### Preferred responsibility split

1. **LLM — interpret:** identify the meaning expressed by the user, preserve relevant source language, and return bounded structured components with uncertainty made explicit.
2. **Application — resolve and enforce:** supply runtime context, perform deterministic transformations, validate results, own identities and scope, and control persistence and actions.
3. **Authoritative service — establish external facts:** provide maintained reference data or live facts where the application cannot establish them locally.
4. **Evidence layer — retain provenance:** preserve the original input and model response alongside the normalized result, the context and data versions used, validation outcomes, and any unresolved ambiguity.

A deterministic component does not automatically remove uncertainty. If its inputs are insufficient, its reference data are stale, or the value falls into a case with multiple valid interpretations, it must return an explicit unresolved/ambiguous result or request clarification. It must not silently choose an answer merely to complete the pipeline.

## Example: temporal interpretation and timezone conversion

The current journey-interpreter semantics describe `time` as a UTC ISO 8601 value, while the reference-context asset supplies an IANA reference timezone. This asks the model to do two different jobs at once: interpret a natural-language time and calculate the canonical UTC instant. The A@5/B@6 experiment exposed the weakness in that boundary: both variants produced the same final value and `resolved` / confidence `1.0`, while B's thinking trace repeatedly questioned the applicable UK daylight-saving rule.

The proposed responsibility split is:

- The application supplies the applicable IANA timezone as part of the frozen interpretation context. The context-selection rule must establish whether this is the user's/reference timezone or another domain-specific timezone; the model must not guess the zone.
- The LLM interprets the phrase and returns the local wall-clock date/time in that context, without performing local-to-UTC arithmetic and without appending `Z` or inventing a numeric offset.
- The application uses a deterministic timezone implementation and its maintained IANA timezone data to convert the local date/time into a canonical UTC instant.
- The application records the applied timezone, resolved offset, timezone-data/runtime version where available, and conversion status as provenance alongside the raw model interpretation and normalized UTC value.
- A nonexistent local time (a daylight-saving gap) or a repeated local time (a daylight-saving overlap) is not silently resolved. The application marks it ambiguous/invalid according to the contract and requests clarification or applies an explicitly approved domain policy.
- Future legislation cannot be predicted by either the LLM or a timezone database. The application can only resolve using the timezone rules available in the data version it actually used; that version and the resulting provenance must remain inspectable.

Conceptually, the boundary looks like this:

```text
User phrase
    |
    v
LLM interpretation
    local date/time (no UTC offset)
    + original time description
    |
    |  app-supplied IANA timezone context
    v
Application timezone resolver
    local wall time + IANA zone + timezone data
    |
    +--> resolved UTC instant + offset + provenance
    |
    +--> ambiguous / nonexistent / unresolved result
         (no silent guess)
```

For the example `Friday 12 March 2027 at 14:30`, the model should identify the local date and clock time. The application should apply the `Europe/London` context and determine the applicable offset for that date. The final UTC result is an application-produced normalized value, not an LLM-calculated value.

## Example: text-bounded extraction versus entity enrichment

A second responsibility boundary appears in `locationType`. A question such as `Please arrange a visit to Oxford` explicitly supplies the place name, but it does not state that Oxford is a city. Returning `City` requires the model to enrich the name using its learned world knowledge or an external taxonomy. That is a different task from extracting the user's wording.

The preferred contract is:

- Extract `locationName` from the question; do not geocode, canonicalise, identify or enrich the named entity.
- Populate `locationType` only when the user explicitly states a type descriptor associated with the place. `the city of Oxford` states `City`; `Oxford` alone does not state a type and produces `null` / `missing`.
- Do not infer a type from a familiar name, from an example mapping (such as London to City), or from an unstated taxonomy. Do not use a journey role such as `Destination` as a substitute for a real-world type.
- Treat examples as mappings from input wording to output, not as a catalogue of facts about named entities. Every non-null example type must be supported by a type descriptor in that example's input.
- Keep the boundary between extraction and enrichment explicit. A later application/service may optionally enrich a name using a map or authoritative taxonomy, but that is a separate operation with its own provenance and failure modes; it is not silently performed by the LLM.

More generally, a property should state whether its value is (a) directly extracted from the question, (b) produced by a simple, explicitly permitted formatting transformation, (c) semantically interpreted from the wording, or (d) enriched from an external source. The LLM's default output contract should not silently promote (a) or (b) into (d).

**Schema representation:** schema v3 represents `locationType` as an open string or null so an explicitly stated descriptor such as `Shop` can be returned without a closed taxonomy. The prompt contract still requires the descriptor to appear in the user's wording; open vocabulary does not authorize inference or enrichment.

### Controlled experiment D@8: text-bounded property extraction

D@8 (`guidance-isolation` v8) is a controlled successor to C@7. It retains the local-wall-time handoff and tests the additional rule that `locationType` is returned only when a type descriptor appears in the user's wording.

| Asset | D@8 version | Change |
| --- | ---: | --- |
| Guidance | v4 | Add a general text-bounded extraction contract and prohibit implicit entity enrichment |
| Semantics | v4 | Define values as directly extracted or explicitly formatted; define `locationType` as text-explicit |
| Examples | v2 | Remove implicit London/Stonehenge type mappings; add paired bare-name and explicit-type examples |
| Schema | v3 | Change only `locationType` from a closed enum to an open string or null so explicitly stated descriptors such as Shop can be returned |
| Reference context | v2 | Unchanged; retains the C@7 local-time context |
| Model profile | v4 | Unchanged |

The core paired test questions are:

- `Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.` → `locationType.value = null`, status `missing`.
- `Please arrange a visit to the city of Oxford on Friday 12 March 2027 at 14:30.` → `locationType.value = City`, status `resolved`.

Both core questions must preserve the same `locationName` and C@7 local `time.value` (`2027-03-12T14:30:00`). An additional control, `Please arrange a visit to the shop at Oxford on Friday 12 March 2027 at 14:30.`, must return `Shop` because the type is explicitly stated. Run each question separately with Schema mode, Core corpus and Repeat=3. D@8 does not add map/taxonomy lookup or implement application-side UTC normalization. See [A2 reference: TextBoundedExtraction-D8-Test.md](../../docs/TextBoundedExtraction-D8-Test.md) for the live procedure and acceptance checks.

### Controlled experiment C@7: local wall-time handoff

The first controlled test of this boundary is now defined by `guidance-isolation` Experiment v7 (C@7). It leaves A@5 and B@6 immutable and keeps the model profile v4, schema v2, examples v1 and question set v1 unchanged.

The coordinated asset versions are:

| Asset | C@7 version | Purpose |
| --- | ---: | --- |
| Guidance | v3 | Explicitly prohibit model-side clock/calendar transformations and specify the local wall-time output format |
| Semantics | v3 | Define `time` as local wall-clock data, not a UTC instant; define confidence/status within that boundary |
| Reference context | v2 | Supply the IANA timezone only; omit current clock values and the previous instruction to resolve relative dates |

The C@7 `time.value` contract is:

- A complete, explicitly supplied absolute calendar date and clock time is formatted as timezone-naive ISO 8601 `YYYY-MM-DDTHH:mm:ss`.
- Seconds default to `00` when the user provides hours and minutes only.
- No `Z`, UTC offset or timezone abbreviation is appended. The value is local wall time in the application-supplied reference IANA timezone, not a UTC instant.
- If a complete absolute date and clock time are not explicitly present and would require calendar calculation, `time.value` is null with `incomplete` status; `timeDescription` preserves the original phrase.
- If the user explicitly names a timezone different from the reference timezone, the model does not convert it; it returns an ambiguous result requiring clarification because this schema has no separate timezone member.
- The LLM does not calculate UTC offsets, convert between timezones, apply/derive DST rules, calculate relative dates, validate weekday/date combinations, calculate durations or transform range boundaries.

Reference context v2 contains only the application-selected IANA `timeZone`. It deliberately omits `currentUtcTime` and `currentLocalTime`; otherwise its v1 instructions would continue to ask the LLM to resolve relative dates and times using clock/calendar calculations.

**Initial controlled question:** `Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.` In Schema mode with Core corpus and Repeat=1, the expected local handoff is `2027-03-12T14:30:00`, without `Z` or an offset, while `timeDescription` preserves `Friday 12 March 2027 at 14:30` exactly.

C@7 does **not** implement or invoke application-side local-to-UTC conversion. It tests only whether the LLM returns the agreed local value and handles uncertainty correctly. The resulting execution should be checked for the exact prompt/context snapshot, structured value, thinking trace and provider metrics before Findings or Intervention Analysis is run. The full live procedure is recorded in [A2 reference: TemporalHandoff-C7-Test.md](../../docs/TemporalHandoff-C7-Test.md). A later application-normalization change will require its own deterministic implementation and tests.

### Controlled experiment E@9: restore the reference clock for relative interpretation

E@9 (`guidance-isolation` v9) follows D@8 and restores the complete runtime clock context that existed in Reference Context v1. The removal of `currentUtcTime` and `currentLocalTime` in v2 was a deliberate part of C@7, but it also removed information required to interpret expressions such as `in 20 minutes`. E@9 isolates that consequence by restoring the reference clock and explicitly authorising its use for relative interpretation.

| Asset | E@9 version | Purpose |
| --- | ---: | --- |
| Reference context | v3 | Restore `currentUtcTime`, `timeZone` and derived `currentLocalTime` as one frozen batch snapshot |
| Guidance | v5 | Permit relative expression resolution to local wall time while continuing to prohibit UTC/offset/DST conversion |
| Semantics | v5 | Define relative-duration resolution, date-only partial values and the local-time boundary |
| Examples | v3 | Retain the location demonstrations while removing the former `tomorrow → incomplete` temporal behaviour |
| Schema | v3 | Retain D@8 open-text locationType representation |
| Model profile | v4 | Retain Qwen 3.5 4B v4 and its existing parameters |
| Question set | TestQuestions v1 | Store the four controlled relative-time questions |

The application resolves `currentUtcTime`, `timeZone` and `currentLocalTime` once at the beginning of a submitted batch; the values remain fixed across repetitions in that batch. `currentLocalTime` is formatted by the application from the captured instant and IANA timezone. Each of the four questions is run as a separate batch, so each batch has its own reproducible context snapshot.

E@9 deliberately permits the LLM to resolve expressions such as `in 20 minutes` or `in two hours` to a local wall-clock datetime using `currentLocalTime`. Date-only expressions such as `next Friday` or `Saturday this week` may return a date-only `YYYY-MM-DD` value with `incomplete` status because the question supplied no clock time. The LLM must not invent a clock time.

The no-UTC-conversion boundary remains unchanged: no `Z`, numeric offset or timezone abbreviation; no UTC-offset arithmetic; no timezone conversion; and no DST conversion. The application-side local-to-UTC normalizer remains unimplemented and is not exercised by E@9.

This is a deliberate experiment, not a reversal of the general deterministic-responsibility principle. It tests whether reference-clock-assisted relative interpretation is a reasonable LLM responsibility in this structured-output context, or whether relative arithmetic should instead be delegated to a deterministic application service. The result should inform that responsibility decision rather than settle it in advance.

Run all four TestQuestions separately in Schema mode, Core corpus and Repeat=3. Capture the exact prompt, the three reference-context values, structured output, thinking trace and provider metrics. Evaluate each output against the `currentLocalTime` captured with that execution, not against the time at which the result is later inspected. See [A2 reference: TemporalReferenceClock-E9-Test.md](../../docs/TemporalReferenceClock-E9-Test.md) for the live procedure and evaluation criteria.

### Status of this design direction

The LLM-side local-wall-time handoff was exercised in C@7, and D@8 retained it while testing text-bounded location extraction. E@9 now separately restores the reference clock and tests relative expression resolution to local wall time. E@9 does not implement application-side UTC normalization and does not settle whether relative-time arithmetic ultimately belongs to the LLM or a deterministic application capability.

---

# Validators — A2 reference

The following historical validator design is retained as reference material, not an A3 implementation specification.

## Behavior

| Type | Behavior |
| --- | --- |
| Base type | Statically implemented and associated with base types. |
Semantic | Statically implemented and associated with semantic types. |
Contextual | Statically implemented algorithms with configurable context dependencies. |

## Registry and Contextual Resolver

The registry describes validator identity, implementation and context bindings.
A context resolver supplies the actual values.
Validators do not access context storage directly.
Contextual validation can operate across multiple properties or composed objects.

## Externalisation Refactor

| Stage | Deliverable | Exit condition |
| --- | --- | --- |
| 1 | External asset files | All current definitions represented |
| 2 | Asset loading and resolution | Correct versions loaded |
| 3 | External request composer | Matches existing request |
| 4 | Parity testing | No unexplained request differences |
| 5 | External execution mode | Successful end-to-end operation |
| 6 | Behaviour comparison | Results and metrics understood |
| 7 | Internal implementation retirement | External path becomes authoritative |

## Extensions

| Stage | Deliverable | Exit condition |
| --- | --- | --- |
| 1 | `./assets/semantics/journey-interpreter.v1.ontology.json` | Add an ontology reference. A world model and semantic inter-relationships |
| 2 | `./assets/semantics/journey-interpreter.v1.semantics.json` | Add a new "representation" property to the semantic "propertyMeanings", for example: `"representation": "timeDescription.standard.v1"` |
| 3 | `./assets/standards/journey-interpreter.v1.standards.json` | Add a new standards file type which describes the required ways in which common semantic properties should be expressed.<br>See Example Standard below |
| 4 | remote externalisation | allow the use of url's to define the location of an asset.  See notes below |

## Example Standard
This type of file defines the required way in which common semantic types should be represented.

File: `./assets/standards/journey-interpreter.v1.standards.json`

```{
  "id": "timeDescription.standard",
  "version": 1,
  "purpose": "Define the preferred human-readable representation of interpreted time.",

  "instructions": [
    "Express the temporal interpretation naturally.",
    "Prefer 'tomorrow afternoon at 5:17'.",
    "Do not combine AM or PM with morning or afternoon.",
    "Preserve the intended temporal meaning."
  ],

  "examples": [
    {
      "input": "5:17 tomorrow afternoon",
      "expected": "tomorrow afternoon at 5:17"
    }
  ]
}
```

## Remote Externalisation

### Concept
Remote externalisation, as in not "in-project" external but "remote url" external so the assets are loaded from a url/cdn etc. and then we could simply have a UI which allows the urls to be entered and the assets fetched.

### Notes
Asset identity should remain independent of asset location.

For example, an experiment continues to reference:

journey-interpreter.v1.schema

The asset resolver could obtain it from a local project folder, a remote URL or a CDN without the experiment needing to know where it lives.

The UI could then manage asset sources and their URLs.

I'd add three considerations to that future task: version integrity, content hashing and remote availability. We want reproducible experiments even when assets are hosted elsewhere.
