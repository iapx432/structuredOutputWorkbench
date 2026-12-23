# Application Support Envelope and Corpus Classification

## Status

**Runtime implementation: execution provenance and corpus-aware analysis populations.** Question-set validation, explicit interactive classification, execution-record propagation, Neo4j persistence, population selection and Findings/Intervention Analysis isolation are implemented. Downstream resilience labels and decision controls remain incremental follow-up work.

## Purpose

The workbench needs to distinguish questions that belong to the application's intended operating domain from questions deliberately used to probe its boundaries. Without that separation, unusual or unsupported questions can distort the evidence used to refine schema, semantics, guidance, ontology and examples.

Every question therefore carries an explicit `corpusClass`. The classification travels with the question into every execution and remains available to downstream analysis and reporting.

The classification is metadata about the test population. It is not an interpretation result, a model confidence value or a finding disposition.

## Corpus classes

The permitted values are deliberately small and fixed:

| `corpusClass` | Meaning | Intended use |
|---|---|---|
| `core` | A representative question within the central, routinely supported application domain. | Primary asset-development and baseline evaluation population. |
| `extended` | A valid question within the declared support envelope, but involving a less common, more demanding or explicitly extended supported case. | Selective asset development, coverage expansion and evaluation. |
| `outlier` | A deliberately selected question outside the current intended support envelope. | Resilience, boundary and failure-mode testing. Not ordinary asset-development evidence. |

`extended` remains inside the support envelope. `outlier` is outside it. This distinction is more important than question complexity: a difficult but supported question is not automatically an outlier.

The application support envelope defines what the application is intended to support. Corpus classes describe how individual questions relate to that envelope and how their evidence may be used.

## Question asset contract

`corpusClass` is a mandatory property on each question entry in a question-set asset. It is not a property of the question set as a whole because one set may contain questions from several classes.

Illustrative question-entry fragment:

```json
{
  "corpusClass": "core"
}
```

The complete question-entry schema will retain the question's existing identity and text fields and add this property. This document does not prescribe or rename those other fields.

Rules:

- The value must be exactly `core`, `extended` or `outlier`.
- There is no implicit default. A missing or invalid value is a classification error and must not silently become `core`.
- Classification is assigned deliberately when authoring or curating the question asset. It must not be inferred from model output, a finding, or whether an execution succeeds.
- A question's other characteristics (for example noisy, ambiguous, routine, short or complex) are independent of `corpusClass`.
- A question's classification is not, by itself, an instruction to the interpretation model. It is population and provenance metadata; it should not be added to the normal interpretation prompt unless a separately designed experiment explicitly needs to study that effect.

### Interactive questions

The current baseline question-set asset has `questionSource: "interactive"` and an empty `questions` array. The application currently accepts a question through the UI and repeats it for the requested batch count. Until predefined question entries are implemented, an interactive question must receive an explicit corpus class before execution. The UI must not guess one or silently assign a default.

Each repetition of one question within a batch inherits the same question identity and `corpusClass`.

## Asset-development and resilience populations

The workbench has two distinct experimental purposes. They must not be conflated merely because both execute the same current assets.

### Asset development

The development population is used to decide whether the interpretation assets should change.

- Include every Core execution in the selected schema scope as the principal baseline. An asset-development run requires at least one Core execution; Extended questions cannot substitute for the Core baseline.
- Include extended questions selectively and deliberately. Record which extended questions were selected; do not treat the entire extended class as automatically included.
- Exclude outliers from the asset-development population.
- Use findings and interventions from this population to identify proportionate changes to schema, semantics, guidance, ontology, examples or model configuration.

In this context, “training the assets” means developing and evaluating the external interpretation assets. It does not mean fine-tuning or training the underlying language model.

### Resilience testing

The resilience population deliberately exercises the current application and assets with outlier questions.

The purpose is to assess whether the system handles unsupported or boundary inputs safely and observably. Relevant evidence includes application exceptions, malformed or unusable output, validation failures, broken references, data corruption, uncontrolled failures, timeouts and misleading handling of unsupported requests.

An outlier may legitimately produce an interpretation that is incomplete or outside the intended capability. That outcome alone does not establish that the assets are defective. Resilience testing asks whether the application fails safely and makes its limitations visible; it does not silently expand the support envelope.

## Rules for asset-change decisions

Outlier findings must remain visible and traceable, but they must not be treated as ordinary evidence for changing the interpretation assets.

1. An outlier-only observation must not, by itself, generate an asset-change decision for the supported domain.
2. Outlier-derived findings and interventions must be labelled as resilience evidence and kept separate from asset-development candidates, rankings, counts and rates.
3. A genuine application defect remains actionable even when exposed by an outlier. For example, an exception, corrupted persisted value, invalid reference or unsafe failure path should be recorded and addressed as an application robustness issue.
4. A suggestion to add support for an outlier's domain behaviour is a support-envelope decision, not an automatic asset correction. It requires an explicit decision that the capability is now intended to be supported.
5. If the support envelope changes, update its definition and curate/version the affected question asset entries deliberately. Do not retrospectively rewrite the class recorded on historical executions.
6. Evidence from core and selected extended questions can support asset changes. Outlier evidence may trigger review of the support envelope or application robustness, but it must not be pooled into the asset-development evidence by default.

A repeated outlier failure may be important. Repetition increases the strength of the resilience observation; it does not, on its own, convert the question into supported-domain evidence.

## Execution and analysis provenance

The class must travel with the question throughout the experiment lifecycle.

The first runtime increment now provides an explicit `Corpus class` selector for interactive question entry. There is no preselected class. The banner explains the selected population, and the application refuses to start a batch until one of the three valid values is selected. The selector is held constant for the duration of a repeated-execution batch. The selection is bound to the exact question text: editing the question invalidates the selection, and completing a batch clears it before the next question.

Question-set asset resolution validates that `questions` is an array and that every entry is an object with a valid, explicit `corpusClass`. The validator intentionally does not prescribe other question-entry fields. The current baseline asset remains an empty interactive set, so predefined question selection is not yet implemented.

At execution time, preserve at least:

- the question-set asset identity and version, where applicable;
- the question's stable identity within that asset, where applicable;
- the question text used for the execution;
- the exact `corpusClass` assigned to that question;
- the question source (`interactive` for the current UI), and question ID where the question is selected from an asset;
- the experiment and interpretation-asset references already captured by the execution.

The corpus class must be available on the persisted execution record, not merely held in a transient UI control. This keeps the classification queryable after the browser session has ended. If the current graph representation stores question identity separately from the execution, preserve the relationship and the class on the question record as well; the execution must still retain or resolve to the exact classification used at execution time.

For derived findings, patterns, candidates, interventions and analysis runs, retain sufficient source provenance to recover the corpus class of every contributing question/execution. A derived entity supported by more than one class must not be assigned one misleading inherited class. Its class composition must remain explicit.

The classification is an immutable execution-time snapshot. New execution records use record schema version 2 and retain `corpusClass`, `questionSource`, optional `questionId`, and question-set ID/version in their context. Neo4j persistence writes these as properties on the `Execution` node. The class is not written onto the text-hash `TestCase` node, because the same question text could legitimately be classified differently in a later question-set version; the execution is the historical classification snapshot. Correcting a question's classification in a later question-set version affects future executions and does not silently relabel prior evidence.

## Run population and reproducibility

Every asset-development or resilience analysis run captures its actual population, not merely a broad label such as “all questions”. The persisted `AnalysisRun`, `AnalysisScope` and `InputSnapshot` identify:

- the analysis purpose (`asset_development` or `resilience_test`);
- the included corpus classes;
- the exact question/execution population or immutable input snapshot;
- the question-set identity/version(s);
- the experiment and relevant asset versions;
- the model profile and analysis configuration already required for reproducibility;
- the selection rule and any deliberate selection of extended questions.

An asset-development run must reject or exclude outlier inputs. A resilience run must label its results as resilience evidence. Mixed-class selection is permitted only for an explicit cross-class comparison; the run must retain the class membership of each input and report results stratified by class.

Repeated analysis runs intended to measure stability must use the same frozen question/execution population and selection rule. A changed population is a different experiment, not a repeat of the same one.

## Analysis and measurement guardrails

Corpus class is a first-class analysis dimension.

- Findings Analysis and Intervention Analysis must use an explicitly selected, reproducible population rather than implicitly combining every execution attached to a schema.
- Asset-development synthesis must not admit outlier findings through a later aggregation or grouping step after the execution-level filter has been applied.
- Resilience findings must remain independently inspectable and must not alter asset-development issue counts, intervention rankings or stability metrics.
- Counts, rates and distributions must be reported by corpus class unless an explicit cross-class comparison is requested.
- Any quantitative result must retain its declared grain and denominator. A mixed-class total must not conceal a change in population composition.
- Unclassified legacy records must remain `unclassified` until reviewed. They are excluded from asset-development populations by default; they must not be guessed to be core or outlier.

A future comparison may intentionally place core, extended and outlier populations side by side. That comparison must show the class and population on each side, rather than present a pooled result as if all questions belonged to one operating domain.

## User-interface behaviour

The corpus class must be visible wherever the user selects, executes or analyses a question population.

The UI should present a persistent class banner or equivalent prominent indicator:

- **Core** — identifies the principal supported population.
- **Extended** — explains that the question is supported but belongs to the extended domain and may be selectively included in asset development.
- **Outlier** — uses a clear warning treatment and states that results are for resilience/boundary testing, not ordinary asset-change decisions.

For an outlier population, the UI must explicitly discourage asset changes based solely on those results. Findings and interventions should carry a visible resilience label. The UI must not present outlier-derived interventions as normal asset-development recommendations without an explicit support-envelope review.

The banner is not merely decorative. The selected purpose governs both Findings Analysis and Intervention Analysis. The Analysis workspace filters its property/outcome/finding view to the same selected population, so the displayed evidence and any subsequent synthesis share the same scope.

## Implementation sequence

The design should be implemented in controlled increments:

1. Add the mandatory `corpusClass` property and enum validation to question-set entries; require explicit classification for interactive questions.
2. Carry question identity and `corpusClass` into every execution and persist the execution-time snapshot.
3. Add explicit population selection and persist the exact population and analysis purpose with each run. **Implemented.**
4. Make Findings Analysis and Intervention Analysis population-aware, preventing outlier leakage into asset-development synthesis. **Implemented.**
5. Add the persistent class banner and resilience-specific labels and decision guardrails. **The analysis-purpose banner and explicit Outlier warning are implemented; downstream entity labels and any stronger decision controls remain future work.**
6. Add regression coverage for missing/invalid classification, propagation through repeated batches, historical immutability, unclassified legacy records, population selection, class-stratified measures and prevention of outlier influence on asset-development results. **Population-isolation and exact-scope tests are implemented; class-stratified comparison/read models remain future work.**

The graph schema and repository changes should be designed only after the current persistence path has been inspected for the exact question, batch and execution identities. This document defines the required behaviour without prematurely prescribing new graph labels or relationships.

## Current implementation boundary

Implemented:

- the `core` / `extended` / `outlier` enumeration and strict validation;
- mandatory `corpusClass` validation for every question-set entry during experiment asset resolution;
- an explicit, no-default corpus-class selector for interactive question entry;
- a class-specific execution banner, including the Outlier warning;
- mandatory classification before a question batch can start;
- class selection bound to the exact question text, invalidated when the question changes, and cleared after a completed batch;
- identical class propagation across every repetition in the batch;
- immutable execution-record context and queryable `Execution` node properties for class, question source, optional question ID and question-set identity/version;
- an explicit Analysis purpose selector with no default: `asset_development` or `resilience_test`;
- asset-development population rules that include every Core execution and only explicitly selected Extended questions; selecting an Extended question includes all its saved repetitions;
- resilience population rules that include Outlier executions only;
- exclusion of unclassified historical executions from both populations, without inferring or rewriting their class;
- matching population filters for Findings Analysis, Intervention Analysis and the Analysis evidence view;
- persisted analysis purpose and population criteria, including exact selected execution IDs, in `AnalysisRun`, `AnalysisScope` and `InputSnapshot` provenance; Findings assessments are linked back to their Findings Analysis run;
- a persistent Analysis-purpose banner that explicitly warns against changing interpretation assets based solely on Outlier results;
- regression coverage for Core + selected Extended inclusion, Outlier isolation, unclassified exclusion, exact execution scope and explicit-purpose gating.

Not yet implemented:

- selecting predefined question entries directly from the question-set asset; interactive questions remain supported;
- downstream resilience labels on every Finding, Candidate, IssueGroup and InterventionProposal;
- stronger workflow controls that distinguish application robustness fixes from support-envelope/asset changes beyond the current persistent warning and population separation;
- class-stratified comparison/read models for deliberate side-by-side analysis of Core, Extended and Outlier populations.

The Analysis workspace still selects one stored `Schema` node, but its evidence and both analysis workflows now operate only on the explicitly selected corpus population within that schema. Asset development includes all Core executions and only the Extended questions selected in the UI. Resilience testing includes Outliers only. Historical executions created before corpus classification remain unclassified and excluded; no migration or inferred classification is applied to them.
