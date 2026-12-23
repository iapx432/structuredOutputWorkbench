# A3 Workflow

**Status:** Intended A3 operating model, not a statement of implemented functionality. A2 is a sealed reference. See [A3 README](../README.md) for the current implementation baseline.

## Purpose

This document describes the intended user journey through the structured-output Workbench: from creating a Domain around a target structured output, through building the interpretation assets, to the first Experiment run and subsequent investigation.

The workflow is a guided path, not a rigid wizard or a one-way pipeline. The Workbench should make the intended route understandable and support its gates, while allowing the experimenter to revisit earlier design decisions, create alternative revisions, expand the Text corpus and investigate captured evidence in different ways.

This is the operating model and user-facing workflow. Detailed identity, graph, evaluator and persistence decisions remain in [DesignNotes.md](DesignNotes.md), [ExperimentQuality.md](ExperimentQuality.md) and [AnalysisWorkspace.md](AnalysisWorkspace.md).

## Workflow and working context

The journey described here is not a navigation hierarchy or a prescription of one screen per stage. Experimental authoring, execution, inspection, comparison, graph exploration, analysis and review have different information and workspace needs. Some activities may inherit a narrow Experiment or Execution context; others may require a broader Domain or several selected evidence populations. The Domain is a useful orientation point for entering the experimental context, but that does not prescribe a permanent Domain menu or layout.

The cross-cutting feature/capability and scope-discovery matrices in [UIDesignPrinciples.md](UIDesignPrinciples.md) examine these needs before settling the visual architecture. Preserve the ability to revisit earlier work, jump to relevant peer contexts and inspect deeper evidence without displaying the entire hierarchy simultaneously.

## The experimenter and the laboratory

The experimenter is the researcher. They define the target output, the meaning of its properties, the interpretation behaviour they want to investigate, the experimental Texts, and what is good, bad, different, interesting or acceptable. They decide which questions matter and interpret the significance of the results.

The Workbench is the laboratory. It provides Domain and Asset management, editors and import, versioning and sealing, Experiment configuration, execution orchestration, structural validation, Unit Test evaluation, evidence capture, analysis instruments, visualisations and reports. It makes the experimenter's definitions executable and inspectable; it does not invent acceptance criteria or become the researcher.

The central user journey is therefore not simply “create an Experiment and press Run”. The experimenter begins with an intended structured output and progressively establishes a stable interpretation contract and a testable experimental frame.

## Workflow at a glance

```mermaid
flowchart TD
    D[Create Domain] --> DD[Describe Domain capability]
    DD --> DA[Activate Domain]
    DA --> S0[Create target Schema Asset]
    S0 --> SI{How will Schema content be supplied?}
    SI -->|Interactive construction| SB[Build properties in editor]
    SI -->|Import existing JSON| IMP[Parse and validate imported content]
    IMP -->|Valid JSON syntax| SB2[Populate the same Schema draft]
    IMP -->|Invalid JSON syntax| REJ[Reject import; leave draft unchanged]
    SB --> SV[Validate and seal Schema revision]
    SB2 --> SV
    SV --> SEM[Define Semantics for every Schema property]
    SEM --> REV[Review Schema and Semantics together]
    REV -->|Schema needs revision| SNEW[Create revised Schema and review Semantics]
    SNEW --> SEM
    REV -->|Ready to proceed| G[Create Guidance for exact Schema and Semantics revisions]
    G --> GS[Validate and seal Guidance]
    GS --> E[Create first Experiment]
    E --> T[Create/select Domain Texts and pin Text revisions]
    T --> COR[Assign Experiment-specific corpus roles]
    COR --> UT[Optionally define Unit Tests and Groups]
    UT --> RUN[Run Experiment]
    RUN --> EX[Capture Execution]
    EX --> VAL[Schema Validation]
    VAL -->|Valid| UTE[Evaluate applicable Unit Tests]
    VAL -->|Invalid| VFAIL[Retain validation failure; exclude from Unit Tests]
    UTE --> INV[Investigate evidence with available instruments and visualisations]
    VFAIL --> INV
    INV --> NEXT[Review and refine assets, Texts, tests or experimental scope]
    NEXT --> RUN
```

The diagram shows the normal first-build route. It does not imply that every Analysis instrument must run, that Analysis follows one mandatory sequence, or that a successful Unit Test verdict is required to complete an Experiment run.

## 1. Create and activate the Domain

A Domain represents a bounded application capability, not merely a folder of related assets. The experimenter creates a Domain and describes its `domainName`, Capability, Purpose, Scope and Boundaries; Context is optional. These descriptions establish why the capability warrants its own coherent interpretation environment and what it does not attempt to cover.

A new Domain starts in `draft`. The Workbench checks the required descriptive properties and Domain identity/composition integrity before allowing activation. The normal build-up workflow treats activation as the gateway to creating the Domain's first Asset:

`Create Domain → Describe Domain → Activate Domain → Create first Asset`

This is a workflow gate, not a requirement that every future Asset or Text already exists. An active Domain can be developed incrementally. Domain lifecycle, cloning, inactivity and deletion are defined in [DesignNotes.md](DesignNotes.md).

## 2. Establish the target Schema

The experimenter begins with the structured output they want the capability to produce. The Schema is the central definition on which the remaining interpretation assets depend. The Workbench must support two legitimate entry routes.

### 2.1 Interactive construction

The experimenter creates the required output properties through the Schema Asset editor, property by property. For example, a simple `LocationAndTime` target might begin as:

```json
{
  "locationName": "string",
  "locationType": "string",
  "time": "string",
  "timeDescription": "string"
}
```

The user edits fields and controls; the Workbench constructs the JSON content. The user is not expected to author raw JSON as the normal editing experience.

### 2.2 Import existing JSON content

The experimenter may already have a JSON structure created elsewhere, including programmatically. The Workbench should allow that content to be imported as another way of supplying the content of the same Schema Asset.

Both routes converge on exactly the same result: **one ordinary Schema Asset draft**, with the same identity model, editor, validation, revision lifecycle and sealing rules. There is no separate imported-Asset type or import-only lifecycle. All roads lead to the same canonical Asset representation.

Import handling distinguishes two cases:

- If the file is not valid JSON syntax and cannot be parsed, reject the import and leave the existing draft unchanged.
- If it is valid JSON but fails the Schema Asset content definition, populate the draft and expose the validation failures so the user can correct the content in the normal editor. It cannot be sealed until valid.

The initial import scope is the native content structure of a Schema Asset. The Workbench does not silently translate arbitrary JSON documents or other schema standards into that structure. Import must not silently reshape or repair the user's content.

The Asset identity is created through the normal Asset creation mechanism (including `assetType`, `assetName` and `description`); import supplies or replaces the draft content. The Asset Type Registry and editor contract are described in [DesignNotes.md](DesignNotes.md).

### 2.3 Seal the central definition

The first Schema revision must be validated and sealed before the normal workflow proceeds to Semantics. This is a deliberate gate: downstream assets and application logic rely on a stable central definition. It reduces avoidable code, logic and interpretation uncertainties while the initial workflow is being established.

The Schema can be revised later. A sealed revision is never edited in place; a new revision is created and the relationship to Semantics and Guidance is reviewed deliberately.

## 3. Define Semantics and review the Schema

Semantics describes what each Schema property means in the interpretation domain. Every property in the target Schema requires an explicit semantic definition before the Semantics stage is considered complete. An apparently obvious property is not exempt: its meaning should be deliberate rather than assumed.

Semantics is closely related to the Schema and supplies its understandability. Defining it can expose weaknesses in the Schema before the experimenter invests heavily in Guidance. For example, the exercise may reveal ambiguous property meaning, overlapping properties, missing distinctions, or concepts that cannot be defined precisely because the Schema is poorly designed.

The normal sequence is therefore:

`Schema → Semantics → Schema/Semantics review → Guidance`

The review is a genuine feedback point. If the Schema needs to change, create a new Schema revision and review or revise Semantics against that exact revision. Do not alter the sealed Schema or silently carry forward an unexamined semantic relationship.

A SemanticsRevision describes exactly one SchemaRevision. The relationship is version-specific. Semantics is also shared interpretive knowledge throughout the Workbench, not merely prompt material: Analysis property inspection should expose the meaning; Workbench LLM-assisted design and experimentation interactions may use it as context; and natural-language querying may use it to understand the experimenter's vocabulary. Any such use must resolve the Semantics revision associated with the relevant Schema revision.

## 4. Define Guidance

Guidance instructs the model how to perform the interpretation using the target Schema and its defined meanings. A GuidanceRevision references exactly one SchemaRevision and exactly one SemanticsRevision. It must be reviewed when either dependency changes.

The initial interpretation contract is therefore a precise versioned combination:

```text
SchemaRevision @n
    └── SemanticsRevision @m (describes SchemaRevision @n)
            └── GuidanceRevision @p (uses both exact revisions)
```

The first Experiment uses the sealed combination. The user may later create alternative or revised combinations, but an ExperimentRevision must pin the exact revisions it uses.

## 5. Create the first Experiment and its Text corpus

Once the initial Schema, Semantics and Guidance revisions are sealed, the experimenter creates the first Experiment.

Text Definitions belong to the Domain, independently of Experiments. The experimenter can select existing Domain Texts or create new ones. The ExperimentRevision pins the exact Text revisions it uses and assigns Experiment-specific corpus roles, such as Core, Extended or Outlier. A Text's role is not intrinsic to the Text; the same Text revision may have a different role in another Experiment.

Record the [Objective of this revision](TestStrategy.md#why-this-revision-exists) while assembling the draft. What should we learn from this configuration? Revisit that question for each successor. Sealing preserves what the researcher intended before seeing the results.

The first Experiment does not need a large or complete corpus. **One Text is sufficient to begin.** The experimenter can run a single Execution, inspect the result and progressively add Texts and repeat executions as the investigation develops.

## 6. Define Unit Tests and Groups (optional before the first run)

Unit Tests express experimenter-authored acceptance criteria for the content of valid structured output. They are optional before the first Experiment run. The Workbench must not make Unit Test authoring a mandatory barrier to obtaining the first execution evidence.

The test editor should provide feedback while a test is being designed. It can validate the expression and its references even before evidence exists. If suitable evidence is available, the Workbench should evaluate the test against it and show the resulting pass/fail observations. Without evidence, no verdict can be given.

A useful distinction is required between:

- **Test construction validity:** whether the test definition is syntactically and structurally usable.
- **Evidence availability:** whether there is eligible, schema-valid Execution evidence to examine.
- **Evaluation verdict:** the result produced only when the test has actually been evaluated against evidence.

The desired experience is responsive evaluation when tests are edited and automatic evaluation when new eligible evidence arrives. The formal persisted `UnitTestEvaluation` model remains bound to an exact sealed UnitTestRevision and frozen evidence population. The implementation should avoid creating permanent evaluation records for every intermediate keystroke; the precise boundary between live design feedback and formal evaluation records remains an implementation detail to resolve.

Unit Tests and Groups belong to the Experiment-level Test Strategy, not to individual Text assignments. Groups provide experimenter-defined perspectives and composition; they do not impose universal severity or quality semantics. See [ExperimentQuality.md](ExperimentQuality.md).

## 7. Run the Experiment: three distinct responsibilities

The execution and evaluation path has three separate responsibility scopes. They must not be collapsed into one generic “success” or “failure”.

### 7.1 Execution

Execution owns the responsibility to deliver and capture an LLM request/response, successfully or unsuccessfully. The operational outcome is whether the request/response completed and the result was captured.

### 7.2 Schema Validation

Schema Validation owns the responsibility to determine whether captured structured output complies with the exact Schema requested by the ExperimentRevision. It reports `VALID` or `INVALID`; it does not judge whether the values are semantically acceptable.

### 7.3 Unit Tests

Unit Tests own the responsibility to judge the content of schema-valid structured output against experimenter-defined assertions. They do not judge an LLM request failure or schema-invalid output.

The intended pipeline is:

```text
LLM Request / Response
       |
       +-- request/response failure --> Execution FAILED; no Schema Validation or Unit Test evaluation
       |
       +-- response captured --------> Schema Validation
                                           |
                                           +-- INVALID --> retain evidence; exclude this Execution from Unit Tests
                                           |
                                           +-- VALID ---> eligible for Unit Test evaluation
```

For this workflow, a **successful Experiment Execution** means a completed and captured execution whose structured output has passed Schema validation. The content of that valid output is then the subject of Unit Test evaluation. A Unit Test verdict is the experimenter's judgement expressed through the test definition.

An LLM request/response failure is an operational Execution failure. A captured response that fails Schema validation is a validation failure. Neither is a failed Unit Test. Schema-invalid Executions remain captured and inspectable, but are not evaluated by Unit Tests.

Reporting should preserve coverage and exclusions explicitly: total captured Executions, schema-valid Executions eligible for Unit Tests, schema-invalid Executions excluded, and Unit Test pass/fail results over the eligible evidence. This prevents a high pass rate over a small eligible subset from concealing substantial structural failure.

When a new Experiment run produces eligible evidence, applicable Unit Tests should be evaluated automatically. If no Unit Tests exist, the Experiment can still run and produce evidence for later investigation and test design.

## 8. Analysis: instruments, not one universal pipeline

The Workbench should not assume that all Analysis has one universal set of preconditions or must follow a fixed sequence after Execution, Schema Validation and Unit Tests. Those three scopes have clear responsibilities in the execution/evaluation path. Analysis is different: each investigative instrument has its own purpose and operating requirements.

The experimenter opens a batch or other evidence population and makes its available records inspectable. Some evidence may be incomplete or unusable for a particular purpose; that does not make it universally useless. Each instrument determines what it needs, what it can examine, and what conclusions its inputs support. The Workbench should communicate instrument-specific availability and limitations rather than impose a universal pre-analysis quality threshold.

The current instrument rack is:

`PROPERTIES → OUTCOMES → FINDINGS → INTERVENTIONS`

This is the existing rack's internal investigative structure, not a universal architecture that every future instrument must adopt. Findings and Interventions use LLM analysis and are probabilistic: repeated runs over the same evidence may produce different outcomes. The rack remains a single investigative facility for now; no general instrument-to-instrument pipeline or chaining framework is being designed.

The **Schema Evidence Map** is a separate special-purpose instrument. It has its own purpose and preconditions, which have not yet been fully formalised. It should not be treated as merely another visualisation.

Visualisations are the experimenter's eyes. They present, navigate and expose evidence and analysis results; they are not themselves Analysis instruments. Examples include property/outcome/finding visualisations, comparison views, inspectors and microscopes.

Analysis instrument definitions should identify whether they are deterministic or probabilistic through `isDeterministic: true | false`. `true` is an absolute guarantee: given identical evidence, instrument definition/version, configuration and execution environment, the instrument produces identical results. If that guarantee cannot be made, it is probabilistic. This classification informs whether rerunning against unchanged inputs has value and whether new evidence can automatically trigger a run.

Instruments stand alone for now. They consume experimental evidence directly; they do not consume another instrument's outputs or form instrument chains. A later capability comparable to MATLAB-style composition would be a separate deliberate design decision.

An instrument run produces a separately identifiable result. Re-running does not overwrite a prior result. The result retains its instrument identity and definition version, references the evidence it examined, and preserves its output. The Workbench does not need a heavyweight immutable invocation framework or exhaustive environment snapshot until a real instrument demonstrates that such machinery is necessary.

The instrument decides its own preconditions, evidence quality thresholds and meaningful outputs. There is no universal minimum evidence contract for every instrument. The current instrument set and its specific operating requirements are described in [AnalysisWorkspace.md](AnalysisWorkspace.md).

## 9. Iterate and review

The first successful run is a milestone, not the end of the workflow. The experimenter may:

- Add Text definitions or revise existing Texts, then pin new Text revisions into a new ExperimentRevision.
- Expand the corpus and repeat population.
- Revise Unit Tests or Groups and evaluate new definitions against already captured eligible evidence where their scope permits.
- Examine schema validation failures separately from Unit Test failures.
- Run or repeat suitable Analysis instruments.
- Inspect visualisations and evidence at their native grain.
- Reconsider Schema, Semantics or Guidance and create new sealed revisions.
- Create another Experiment to compare a deliberately changed experimental dimension.

The workbench preserves evidence and makes differences visible. The experimenter decides what to change and whether the evidence supports that decision.

### Knowledge returning to the point of design

Iteration should eventually make accumulated knowledge available in the relevant design locality, rather than require the experimenter to reconstruct it manually after leaving Analysis. The Schema Editor is a repeated destination during learning and refinement: while editing a new draft or inspecting a sealed revision, an experimenter may want relevant observations, earlier revision differences, test results, analytical findings, previous interventions and explanatory documentation. Other design surfaces have their own potentially useful incoming information vectors.

This is the [Contextual Insights](DesignNotes.md#contextual-insights--locality-centred-knowledge-2026-12-18) vision, with an optional Design Buddy for LLM synthesis and recommendations. Distinguish evidence for the selected revision from older or otherwise different experimental contexts. Changes remain the experimenter's deliberate actions and require the normal draft/revision and sealing rules. The basic Schema authoring workflow must work before these richer facilities exist; they are not gates to the first run.

## Reference documents

- [DesignNotes.md](DesignNotes.md) — foundational architecture, Domain/Asset/Text/Experiment identity, versioned interpretation dependencies and responsibility boundaries.
- [ExperimentQuality.md](ExperimentQuality.md) — Unit Test definitions, Groups, evaluation instances, attempts, observations and controlled comparisons.
- [AnalysisWorkspace.md](AnalysisWorkspace.md) — current Analysis rack, Schema Evidence Map, instrument/visualisation distinction and analysis evidence.
- [Workstreams.md](Workstreams.md) — current design and implementation priorities.
- [A2 reference: GraphReadModels.md](../../docs/GraphReadModels.md) — graph model and read-model reference.
