# A3 Analysis workspace

**Document scope:** A3 conceptual Analysis direction and reference material carried forward from A2. A3 does not yet implement the Analysis workspace. The A2 instrument rack, controls, persistence and operational descriptions below are learning material, not an approved A3 layout, schema or implementation specification. [A3 README](../README.md) records the implemented baseline.

## Purpose

The A2 reference Analysis workspace exposes four related layers:

1. **Interpretation properties** — the schema properties being interpreted.
2. **Observed outcomes** — persisted output and validation outcomes associated with those properties.
3. **Findings** — evidence-supported, execution-level interpretation issues produced by a separate LLM analysis of saved executions.
4. **Underlying issues and interventions** — a cross-execution synthesis which groups related findings into common problems and proposes possible responses. This layer also contains a **Finding accounting** group which explicitly classifies every distinct finding pattern in the synthesis.

The Sankey is a relationship view. Its flows show observed associations; they do not, by themselves, prove causation.

## Evidence, instruments and visualisations

The Analysis workspace is a laboratory bench. Experimental records are opened as an evidence population and made available for inspection. The Workbench does not impose one universal pre-analysis quality threshold. Different instruments have different purposes and therefore different evidence requirements. A record that cannot support one instrument may still be useful to another.

An **Analysis instrument** is an independently invocable capability that investigates experimental evidence for a particular purpose. Its own definition determines its inputs, preconditions, minimum evidence/content thresholds, procedure, limitations and outputs. The Workbench should explain whether a particular instrument can operate on the selected evidence and why, without treating the requirements of one instrument as universal.

Instruments stand alone for now. They consume experimental evidence directly; they do not consume another instrument's results or form instrument-to-instrument chains. Each run produces a separately identifiable result. A subsequent run creates another result rather than overwriting the earlier one. The result retains the instrument identity and definition version, references the evidence it examined and preserves its output. A heavyweight invocation framework and exhaustive environment snapshot are deliberately not assumed.

Each instrument is classified by `isDeterministic: true | false`:

- `true` means an absolute guarantee that identical evidence, instrument definition/version, configuration and execution environment produce identical results.
- `false` means the instrument is probabilistic; repeated runs against unchanged evidence may produce different outcomes.

This distinction informs whether repeating an instrument run has investigative value and whether new evidence may automatically trigger another run. Findings and Interventions use LLM analysis and are probabilistic. The classification belongs to the instrument definition, not to a particular result.

The A2 reference instrument rack is:

`PROPERTIES → OUTCOMES → FINDINGS → INTERVENTIONS`

This describes the current rack's investigative structure. It is not a generic pipeline that all future instruments must follow. The **Schema Evidence Map** is a separate special-purpose instrument with its own operating preconditions; those preconditions have not yet been fully formalised.

**Visualisations are not instruments.** They are the experimenter's eyes: they present, navigate and expose captured evidence and investigative results. Property/outcome/finding views, comparisons, inspectors, microscopes and reports belong to this presentation role. A visualisation may expose an instrument's output but does not thereby become an instrument.

There is no general-purpose instrument chaining or MATLAB-like composition capability in the current design. Such a capability, if ever wanted, would be a separate deliberate addition.

### From Interventions to Impacts and Proposals

The wider productive workflow envisaged during A2 extends the four-stage rack through **Impacts** and **Proposals**. The Impact view brings associated Interventions together at each affected Asset and exposes a proposed before-and-after change in context. A Proposal can bring selected changes together for a decision. A subsequent Experiment can measure what happened. The [A3 study of reflexive improvement](knowledge/ReflexiveImprovement.md) explores this journey for both Domain Assets and separately owned internal tools, including the distinction between early intervention suggestions and a release proposal supported by comparison evidence. This remains a design objective. The A2 reference below records the implemented analysis experience.

### Visual architecture and instrument workspace

A2 experience demonstrates that a growing instrument rack, controls, inspection areas and evidence can exhaust a fixed workspace. In A3, the chosen investigative activity should obtain the space it needs, without paying a permanent spatial cost for expanded ancestor contexts or unrelated controls. Evidence should remain accessible through hierarchical disclosure and meaningful summaries at its own grain, with wide or aligned visualisations given sufficient space for their purpose.

Examine each instrument's meaningful working context and prerequisites independently, including single Execution, Experiment-scoped and wider cross-Experiment inquiries; standalone graph exploration is also a legitimate capability. A shared navigation and explanatory convention could allow developers to introduce new microscopes and instruments without rebuilding the surrounding laboratory. These opportunities, the feature/capability inventory and the scope-discovery process are recorded in [UIDesignPrinciples.md](UIDesignPrinciples.md). No new instrument chain, fixed Analysis menu, panel structure or extension framework is implied.

### Contextual Insights and reusable visualisations

An instrument's result need not be accessible only within its own Analysis workspace. Where the relationship and grain are meaningful, results, measurements and supporting observations can be exposed to other working localities through [Contextual Insights](DesignNotes.md#contextual-insights--locality-centred-knowledge-2026-12-18). For example, an experimenter refining a Schema property may inspect outcome distributions, failure categories, relevant findings and prior interventions, then follow links to the exact evidence and visualisations. Cross-Experiment or cross-revision measures require explicit populations and justified correspondence; no attribution of causation follows merely from relevance.

Generic, grain-aligned visualisations are an enabling capability here: it should be possible to invoke or link an appropriate view at the point of utility, irrespective of the location that produced the information. Distinguish the evidence or instrument result from the view over it, and both from a Design Buddy's LLM synthesis. Contextual Insights does not imply that one instrument consumes another's outputs, modifies results or automatically executes instruments. Independent invocability and the existing instrument responsibility boundaries remain intact. See [UI Design Principles](UIDesignPrinciples.md#contextual-insights-and-the-design-buddy).

### The tools as experimental subjects

[Investigating the tools](knowledge/ToolExperiments.md) applies the experimental frame to a specific tool or stage of an enquiry. The investigator can distinguish a source selection error from an assembly, reasoning or delivery error by choosing an appropriate capture boundary. Use separately authorised, [owner-isolated cases](knowledge/Isolation.md) and preserve the existing distinction between evidence inspection and independent instrument execution. A result becoming discoverable elsewhere introduces no implicit instrument chain.

## Schema Evidence Map — A2 reference

The initial Schema Evidence Map is an independent, repeatable source-span annotation task available after a successful Schema-mode Question Analysis. It uses the exact Question and frozen Experiment snapshot from that batch, including its Schema, Semantics and model configuration. It does not reuse the LLM's structured interpretation values and does not supply taxonomy content to the mapping LLM.

The **Map repeats** control defaults to 5 and accepts 1–50 sequential requests. Every request is shown separately in the Protocol inspector. The same model profile, provider options, Question, Schema and Semantics are reused for every repeat. Stop takes effect after the current request completes.

For each top-level Schema Property, the LLM returns zero or more exact, contiguous excerpts from the Question. The application accepts only unique, verbatim source substrings and calculates their character offsets. Text that is not an exact substring is rejected; text occurring more than once is marked ambiguous rather than assigned to an arbitrary occurrence.

The property display overlays the accepted spans on the original Question. Per-character opacity represents the proportion of usable map responses that included that character in a span for that property. Property summaries also show how often evidence was returned, the most common exact span set, and ambiguous or rejected output. This support frequency is descriptive; it is not a formal agreement coefficient or Krippendorff's alpha.

When the source Experiment includes a taxonomy, a separate application-side `lexical-occurrence` v1 scan produces:

- **HIT** — one matched occurrence and character range in the Question;
- **FIND** — a taxonomy term matching that occurrence.

Canonical names and synonyms are matched as case-insensitive whole phrases. Unique non-stopword tokens of at least three characters in descriptions are matched as exact whole words. `form` metadata is not searched. One HIT can have multiple FINDS from different terms or fields. The scan is independent of the Experiment's configured retrieval strategy and is not sent to the mapping LLM.

The intersection table reports, for each HIT and Schema Property, how many usable mapping responses have a span that overlaps the HIT and how many have a span that fully contains it. An overlap is descriptive association, not proof of semantic relevance or causation. For example, `Street` in a postal address can match a taxonomy synonym for `road` while the LLM correctly identifies the complete address as `locationName`.

**A2 implementation boundary:** map runs and aggregates are displayed in the current browser session and individual requests remain inspectable in the Protocol inspector; they are not yet persisted to Neo4j. Cross-Question, cross-Experiment and cross-taxonomy-version comparisons, plus formal span/property agreement measures, remain future work. The current implementation is intended to produce inspectable evidence that can guide those design decisions.

## Semantics as shared interpretive context

A SemanticsRevision describes exactly one SchemaRevision. It supplies the intended meaning of each Schema property and is not merely an LLM prompt ingredient. The Analysis workspace should expose the semantic definition when a user hovers over or inspects a property. This lets the experimenter interpret a property and its observed outcomes against the intended meaning rather than relying on its name alone.

Workbench-assisted design, experimentation interactions and natural-language querying may also use the SemanticsRevision associated with the relevant SchemaRevision as context. Such interactions must resolve the exact version-specific Schema/Semantics relationship used by the relevant experiment or evidence.

## A2 reference: instrument and visualisation implementation details

The remaining operational descriptions record A2 behaviour and contracts for investigation in A3. They do not specify A3 controls, graph labels or persistence implementation.

## Interpretation properties

The left-hand hierarchy is derived from `Schema.definitionJson`. Root-object members are displayed as property groups. Internal `$ref` definitions are expanded to show nested interpretation members. The source schema is not modified.

Hovering a property group shows its schema value type followed by the semantic description from `propertyMeanings` in the exact semantics asset(s) that were active for the selected executions. The active semantics references are taken from `StaticGuidance.sourceAssetsJson`; legacy Semantics/Schema executions can fall back to `Execution.assetReferencesJson`. Identical descriptions across versions are shown once. If active versions define different descriptions, each description is shown with its asset identity and version. If no active semantics description is available, the schema's own group description is used as a fallback. The popup no longer repeats the child attribute names because those are already visible in the group.

## Observed outcomes

The middle layer is derived from existing execution evidence:

- `Response.normalisedResultJson` supplies property-level output values and, for nested Semantics/Schema results, interpretation status, confidence presence and clarification fields. This initial view classifies confidence as supplied/unavailable; it does not yet aggregate numeric confidence values.
- `ValidationFinding` supplies persisted validation rule categories and property paths.

A flow represents a recorded outcome occurrence. It is not a thinking-token allocation and it is not a count of unique executions. One execution may contribute several property-level occurrences and validation findings.

## Findings and interventions

The findings layer is populated on demand using the **Run Findings Analysis** button. Before running either analysis workflow, select an **Analysis population**:

- **Asset development · Core + selected Extended** includes every Core execution and only the Extended question entries explicitly selected in the adjacent picker. Selecting a question includes all saved repetitions for that question.
  At least one Core execution must exist in the selected schema scope; Extended questions cannot replace the Core baseline.
- **Resilience testing · Outliers only** includes Outlier executions and excludes Core, Extended and unclassified executions.

There is no default purpose. Both analysis buttons remain disabled until a purpose with at least one eligible execution is selected. Historical executions without `corpusClass` remain unclassified; they are not silently treated as Core.

The adjacent **Findings batch** selector defaults to **One pending**, allowing a single execution to validate a change to the analysis request before processing a larger set. **All pending** processes every pending execution in the selected corpus population, not every execution attached to the schema.

### Analysis unit and evidence

The LLM analysis is performed separately for each saved execution in the selected corpus population. The request includes:

- the original test question;
- the exact effective system message used by the original execution;
- the schema definition used by that execution;
- the source asset roles and exact versions which contributed to its static guidance;
- other asset references captured with the execution;
- the final output and normalised result;
- the original execution model identity, model configuration and response performance metrics;
- validation findings;
- the saved thinking text, when available;
- the property and observed-outcome catalogues for that execution.

The thinking text is treated as observable model output, not as complete or authoritative access to internal cognition. The analysis prompt prohibits claims beyond the supplied evidence and allows an assessment to contain no findings.

The findings-analysis request is a separate Ollama call. It sets the Ollama chat request's top-level `think` field to `false`, because this secondary task is extracting and classifying findings from supplied evidence and should not spend its output allowance generating a second thinking trace. The original execution's saved thinking text remains part of the analysis input. This override is applied to a cloned analysis model profile; it does not alter the model configuration used by normal experiments. The assessment records `analysisThinkingMode: "disabled"` and the effective analysis model configuration JSON.

If the analysis model returns text that cannot be parsed as JSON, or returns no final response content, the controller makes one recovery request using the same evidence and JSON Schema with an appropriate regeneration instruction. An empty final response is diagnosed separately from malformed JSON; diagnostics include the Ollama finish reason, output-token count, whether a thinking field was present and its character count, and the returned message field names. If Ollama reports a length finish reason, or no final content is present, the retry raises `num_predict` to at least 2048. Only a successfully parsed and validated response is persisted. The assessment records whether recovery was used and why. A failed recovery remains visible as a failed execution and is not silently repaired.

### Finding classifications

Each finding separates:

- `category` — the nature of the difficulty, such as semantic, interpretive, structural, relationship, representation, ontological or validation;
- `targetAssetType` — the framework area that may need attention, such as schema, semantics, guidance, ontology, examples or model configuration;
- `disposition` — change, monitor or no change.

The analysis is instructed to use the actual active asset references rather than recommend changes to an asset that did not contribute to the execution's interpretation context. A correction aimed at semantics, guidance, ontology or examples points to the execution's `StaticGuidance` snapshot with a `targetAspect`; these source assets are not separate graph nodes in the current persistence model.

### Persistence and aggregation

Each execution-level result is persisted as a `FindingAnalysisAssessment` with related `Finding` evidence. The source `Execution` and `Response` records are not modified. The assessment records its analysis version, prompt version, model profile identity, request/response evidence and performance metrics. A Findings `AnalysisRun` freezes the selected population and records the analysis purpose and corpus selection; the assessments produced by that run link back to it through `HAS_FINDINGS_ASSESSMENT`.

The browser aggregates persisted execution-level findings for display. The right-hand finding groups are organised by the finding's analytical `category` (for example interpretive, semantic, structural, relationship, representation, ontological or validation), not by disposition or target asset. Within a category, similar findings are clustered by category, target asset, disposition and recommendation label so materially different interventions are not merged. Target asset and disposition remain available in the finding's contextual detail. A finding-node count represents the number of executions containing that finding signature. An outcome-to-finding flow count represents the number of executions in which that association was observed. Repeated identical associations within one execution are counted once.

No grouped Sankey totals are persisted; they are recalculated for the selected corpus population.


### Finding accounting

Every distinct input finding pattern receives exactly one run-level `PatternOutcome`:

- `assigned_to_issue` — at least one candidate association is validated as `DIRECT_SUPPORT`;
- `no_issue_identified` — the pattern was considered, but does not indicate an underlying problem;
- `insufficient_evidence` — the available evidence does not support a reliable issue classification;
- `out_of_scope` — the pattern is not relevant to this analysis scope.

Only `DIRECT_SUPPORT` associations create an assigned outcome. `CONTEXTUAL` and `COUNTER_EVIDENCE` remain visible in the graph and inspector but do not count as direct support, determine candidate categories, or suppress the separate classification of a pattern that has no direct-support association. A pattern can directly support more than one genuinely distinct candidate, but it receives one `PatternOutcome` for the run.

Each `PatternOutcome` retains the source finding/execution provenance, occurrence count and rationale. The application verifies that every input pattern and source finding is accounted for once. The outcome is separate from an intervention's `disposition` (`change`, `monitor` or `no_change`).

### Re-analysis rules

An execution is skipped when it already has an assessment produced by the current analysis version, prompt version and exact analysis model profile (provider, model tag, profile ID and profile version). Change the relevant version when the analysis logic or prompt changes. New assessments are appended; previous assessments remain available in Neo4j.

The current view aggregates stored findings only from executions in the selected corpus population. Selecting a different purpose or Extended-question set rebuilds the view from that population. The Analysis-purpose banner remains visible and, for Outlier resilience testing, explicitly warns that results must not be used alone to justify interpretation-asset changes. A future iteration may expose analysis-profile/version selection when comparisons between different analysis runs are required.

## Underlying issues and interventions

The right-hand layer is populated by **Run Intervention Analysis** after execution-level finding assessments have been persisted for every execution in the selected corpus population. The run operates over the complete pattern corpus for that frozen population only. The same Analysis population selector governs both Findings and Intervention Analysis; Outlier findings cannot enter an asset-development candidate, comparison or grouping run. Identical finding observations are compacted into stable logical patterns and immutable run-specific snapshots. Each snapshot retains source finding IDs, source execution IDs, occurrence count, affected property paths, related outcome IDs and the source content used for analysis.

### Candidate proposal and pattern association stages

The pattern corpus is partitioned into bounded, non-overlapping finding batches. Each logical finding batch now contains two separately validated LLM stages, with both physical requests and any recovery attempts recorded as `LLMExecutionAttempt` children of the same `FindingBatchRequest`.

**Stage 1 — candidate proposal.** The LLM receives the batch's persisted pattern snapshots and proposes zero or more candidate underlying problems, each with a title, description and one to four interventions. It does not assess individual patterns, return associations or generate identifiers. The application validates the proposal content and assigns each candidate a persistent `candidateId` derived from the request identity and proposal ordinal, plus a request-scoped reference such as `CAND001`. These candidate identities are assigned before the second LLM stage.

**Stage 2 — pattern association.** The application supplies the fixed candidate catalogue, with each candidate's `candidateRef`, title, description and interventions. It also supplies each pattern with a request-scoped `patternRef` (for example `PAT003`) and an `evidenceRefs` map for its non-empty source fields. The LLM assesses every pattern against the already-defined candidates. Its association records contain:

| Field | Meaning |
|---|---|
| `patternRef` | Application-generated reference to one pattern in this request |
| `candidateRef` | Application-generated reference to one candidate in the fixed candidate catalogue |
| `role` | `DIRECT_SUPPORT`, `CONTEXTUAL` or `COUNTER_EVIDENCE` |
| `rationale` | Why this particular pattern has that relationship to that particular candidate |
| `evidenceRef` | Request-scoped application-generated reference identifying one source field on that pattern |

The LLM does not return `issueNumber`, `patternNumber`, persistent IDs, `evidenceField` or `evidenceExcerpt`. The application validates every reference, ensures each pattern is assessed exactly once, rejects duplicate candidate associations within a pattern, requires direct support for every proposed candidate, and resolves `patternRef`, `candidateRef` and `evidenceRef` through application-owned inverse maps. It retrieves the original `title`, `description` or `recommendation` text and persists the exact source field and excerpt. The model is responsible for semantic selection and rationale; the application is responsible for identity, value transport, reference integrity and source-text resolution.

If the first stage proposes no candidates, the association LLM stage is skipped. The application creates an explicit empty-association assessment for every pattern, which then proceeds to the separate unassigned-pattern classification stage. If either LLM stage fails validation, it receives one bounded recovery attempt using the same stage's input and reference catalogue. No invalid or unresolved reference is silently repaired.

The application does not treat all candidate links as equivalent. Only `DIRECT_SUPPORT` establishes a candidate/pattern assignment and contributes to the candidate's direct-support evidence set and category provenance. `CONTEXTUAL` and `COUNTER_EVIDENCE` associations are still persisted and inspectable, but they do not increase the apparent support for a candidate and do not suppress independent classification of a pattern without direct support.

### Graph representation and provenance

The finding-batch result and its pattern assessments are distinct graph records:

- `FindingBatchResult` → `HAS_PATTERN_ASSESSMENT` → `FindingPatternAssessment` → `ASSESSES_PATTERN_SNAPSHOT` → `FindingPatternSnapshot` records one exhaustive model assessment per input pattern.
- `Candidate` → `HAS_PATTERN_ASSOCIATION` → `CandidatePatternAssociation` → `ASSOCIATES_PATTERN_SNAPSHOT` → `FindingPatternSnapshot` records one typed candidate-to-pattern relationship.
- `FindingPatternAssessment` → `HAS_CANDIDATE_ASSOCIATION` → `CandidatePatternAssociation` connects each association back to the assessment that produced it.
- `Candidate` → `DERIVED_FROM` → `FindingPatternSnapshot` retains only direct-support provenance. Contextual and counter-evidence remain visible through the typed `CandidatePatternAssociation` path.

`FindingPatternAssessment` stores the per-pattern assessment rationale. `CandidatePatternAssociation` stores the role, relationship-specific rationale, evidence field and exact excerpt. This makes the association itself an inspectable unit rather than an untyped link. The candidate's direct-support pattern IDs are retained separately from its full set of typed pattern associations. Only direct-support snapshots receive a `DERIVED_FROM` relationship; this keeps the existing issue-to-finding projection from presenting contextual or counter-evidence as support.

The LLM does not create persistent IDs, candidate keys or graph relationships. Candidate IDs are assigned by the application after proposal validation and before pattern assessment; the LLM receives only request-scoped `candidateRef` and `patternRef` values. The final `Candidate`, `FindingPatternAssessment` and `CandidatePatternAssociation` graph records are persisted after both stages have validated. Each raw stage request and response remains available on its corresponding attempt record, while `FindingBatchResult` stores the combined validated proposal and assessment payload. The original execution-level findings and source snapshots are not modified.

### Candidate comparisons and deterministic grouping

Candidates from all finding batches form one frozen comparison scope. The application generates every unordered candidate pair and persists each `PairSelectionDecision`, `RelationshipSubject`, exact `EvidenceSnapshot` and `AssessmentRequest` before provider execution. A validated pairwise LLM judgement is persisted as a `RelationshipAssessment`. The four outcomes are `SAME_UNDERLYING_ISSUE`, `RELATED_BUT_DISTINCT`, `UNRELATED` and `INSUFFICIENT_EVIDENCE`.

The application then applies deterministic equivalence grouping to the complete set of pairwise judgements. Only `SAME_UNDERLYING_ISSUE` contributes equivalence edges. Contradictions within a transitive component are persisted as grouping conflicts rather than resolved through confidence or recency. An incomplete comparison scope produces a non-authoritative `GroupingPreview`, not a final `GroupingResult`. Complete runs persist `IssueGroup`, memberships, conflicts and one disposition for every candidate.

The LLM comparisons are bounded semantic judgements. Candidate IDs, relationship subject IDs, finding-pattern IDs and source execution IDs remain application-owned and are not passed as model-generated identifiers. The application owns pair enumeration, correlation, coverage, equivalence grouping and persistence.

### Run controls and Analysis Console

Question Analysis, Findings Analysis and Intervention Analysis each have a visually grouped, shaded Run/Resume, Pause and Stop control set. Their labels identify the workflow explicitly. Pause and Stop take effect at safe transaction boundaries: an in-flight LLM request is allowed to finish, then its result/attempt status and associated graph checkpoint are completed before the next operation. Findings Analysis completes and persists the current execution assessment before honouring Pause or Stop. Intervention Analysis retains completed graph checkpoints and does not assert a final grouping when required pair assessments remain outstanding.

The 16 px progress bar reports work within the current phase. The Analysis Console opens and logs immediately when either **Run Findings Analysis** or **Run Intervention Analysis** is pressed. The per-execution findings workflow records its selected workload, model-profile loading, each execution-level LLM request and JSON-recovery retry, response validation and assessment persistence. The cross-execution issue-analysis workflow records schema scope, model-profile loading, Neo4j connection, graph-schema verification, pattern construction, finding-batch requests, candidate creation, unassigned-pattern classifications, candidate-pair comparisons, deterministic grouping and persistence. Each LLM request-start line places `progress n/N` immediately after the event name, followed by stage and request details. The console is bounded to the latest 1,200 events and has Copy log and Clear controls.

## Sankey presentation and interaction

Property groups, observed-outcome groups and finding groups are displayed as rounded enclosing containers. The SVG render order is group containers, flows, then attribute boxes and labels.

Selecting a property highlights its outgoing property-to-outcome flows and downstream finding paths. Selecting an outcome highlights its connected properties and findings. Selecting a finding highlights the path back through outcomes to properties and forward to any supported underlying issues. Selecting an IssueGroup highlights its candidate members, intervention proposals and typed pattern associations. Selecting an association exposes its role, rationale, cited field and exact evidence excerpt in the inspection panel. Selecting the same node again or clicking the empty canvas clears the selection. Keyboard Enter/Space activation is supported.

Hovering a property, outcome, finding, issue or intervention exposes its contextual detail through the SVG title. Finding and intervention labels are shortened to fit their columns; full descriptions and evidence remain available in the hover detail.

## Scope

The schema selector chooses one stored `Schema` node. Within that schema, the Analysis population selector defines which executions are visible and eligible for Findings and Intervention Analysis. The selected population is frozen for each run in `AnalysisRun`, `AnalysisScope` and `InputSnapshot`; the exact execution IDs, purpose, included classes and selected Extended-question keys are retained. The IssueGroup projection is loaded only when its completed grouping run has the same exact execution population as the current selection. Other asset-version filters and experiment/batch/run selection are not implemented yet.

## Query and processing boundary

Cypher reads schema, execution, response, prompt provenance, validation and saved analysis evidence. Reads use a read-only Neo4j session. The browser-side analysis model performs aggregation for the current selected population. The on-demand findings workflow uses the existing LLM interface and writes execution-level `FindingAnalysisAssessment` and `Finding` records, linked to a persisted Findings `AnalysisRun`. The separate persistence-first issue-analysis run writes run-scoped pattern, candidate, typed-association, pairwise-assessment and grouping records without modifying the original execution evidence. Its `AnalysisRun` also records `analysisType`, `analysisPurpose` and the canonical corpus-selection criteria.

## Regression coverage

Run from the project root:

```bash
node tests/run-all.mjs
```

The analysis model, findings request/validation, typed evidence-association contract, persistence Cypher construction, repository, orchestration, SVG renderer, Sankey selection and inspector rules have independent tests and do not require a live Ollama server or Neo4j connection.


### Candidate identity ownership

The finding-batch LLM does not generate candidate, assessment, association, pattern or source IDs. Candidate IDs, assessment IDs and relationship IDs are derived by the application from persisted request/result scope and proposal/pattern identity. The LLM supplies bounded semantic judgements; the application owns identity, validation, correlation, grouping and graph persistence.
