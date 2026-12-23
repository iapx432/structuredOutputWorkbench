# Graph read models, grain and investigative navigation

## Status and intent

This document records a persistent architectural design goal for the analysis workbench. It describes the target responsibility boundaries and the contracts that future implementations should preserve. The read-model catalogue as a whole, quantitative grid, full investigative workspace and delta workspace are not yet complete. An initial versioned validation-failure comparison read model and its bounded Inspector navigation path are implemented and documented below.

The design should be extended to cover additional graph-backed data types as the workbench grows. It is not intended to be a one-off solution for candidate or intervention analysis.

## Core design principle

**Grain and measure semantics are data-layer contracts, not presentation or client-function preferences.**

A consuming UI component must not independently decide what constitutes one observation, which graph identity is counted, how duplicate paths are handled, or how a measure is aggregated. Those decisions are defined once in a centrally governed Graph Read Model Catalogue and returned through stable, versioned result contracts.

Neo4j remains the authoritative store for connected entities, relationships, provenance and persisted facts. The graph read-model layer provides formally defined, parameterised read projections over that information. The implementation mechanism is deliberately not fixed here: named parameterised Cypher read models in the repository/data-access layer may be the initial implementation; database-side procedures or another API mechanism can be considered later if they provide a concrete benefit. Regardless of execution mechanism, the contract and its semantics are defined once and shared by all consumers.

## Responsibility boundaries

1. **Neo4j graph** — authoritative persistent entities, identities, relationships, constraints and source facts.
2. **Graph Read Model Catalogue** — named and versioned read contracts, including scope, result grain, dimensions, measures, aggregation rules, filters and result shape.
3. **Application data services / graph repository** — parameter validation, read-model invocation, paging, result delivery and error handling. No UI component constructs its own ad-hoc aggregation query.
4. **Investigative client** — renders returned facts, exposes search and navigation, and manages only the current materialised investigation scope. It does not recalculate authoritative measures or silently change their grain.

The catalogue is a logical governance boundary. It need not initially be implemented as native Neo4j view objects; Neo4j does not need to mimic SQL Server's physical view mechanism for the design principle to hold.

## Read-model contract

Each read model should have a stable identity and a versioned contract. The exact storage format for catalogue entries remains an implementation decision, but each definition should specify the following.

| Contract element | Required meaning |
|---|---|
| `id` and `version` | Stable read-model identity and explicit contract version |
| Subject / entity type | The kind of current site or population the model describes |
| Purpose | The investigative question the read model is intended to answer |
| Scope parameters | Required run, schema, experiment, entity or population boundaries |
| Result grain | What one returned row represents, expressed using graph/business identities |
| Dimensions | Attributes by which the facts can be grouped, filtered or navigated |
| Measures | Named quantitative values, each with its own aggregation definition and counted identity |
| Filters and operators | Supported value predicates, types and comparison semantics |
| Ordering and paging | Stable ordering and bounded retrieval, including a cursor/keyset strategy where appropriate |
| Provenance | Source entities/relationships and the scope or snapshot from which the result was derived |
| Completeness / state | Whether the result is complete, partial, unavailable or still being calculated |

A returned row's grain and an individual measure's aggregation grain are related but are not necessarily identical. A candidate-level profile, for example, may return one row per `(analysisRunId, candidateId)` while containing measures counted at finding-occurrence, distinct-pattern, execution and intervention grains.

## Grain and aggregation rules

Every measure must state:

- what entity or event is counted;
- the identity used to distinguish one occurrence from another;
- the population and scope to which the measure applies;
- whether it counts rows, occurrences or distinct graph entities;
- how graph fan-out and multiple relationship paths are prevented from inflating the result;
- how missing, unknown, unavailable and not-applicable values are treated;
- whether it is additive across the dimensions exposed by the read model.

For example, these are distinct measures and must not be presented as interchangeable:

- finding-occurrence count;
- distinct finding-pattern count;
- distinct execution count;
- distinct question count;
- candidate count;
- issue-group count;
- candidate-pattern-association count;
- intervention-proposal count;
- LLM request-attempt count.

A graph traversal that reaches the same execution through several findings must not accidentally count that execution several times when the measure is defined at execution grain. `DISTINCT` is not a universal repair: the read model must count the correct domain identity at the declared grain, not merely suppress repeated projected values.

Where a percentage or rate is exposed, its numerator, denominator, population scope and grain must be explicit. Counts without a known or appropriate denominator must not be presented as rates. The UI should expose the grain and relevant scope alongside the value, especially when the investigator changes scope or comparison side.

## Illustrative read model

The following is a conceptual contract, not an implemented catalogue entry:

```json
{
  "id": "candidate.quantitative-profile",
  "version": 1,
  "subject": "Candidate",
  "scope": ["analysisRunId", "candidateId"],
  "resultGrain": ["analysisRunId", "candidateId"],
  "measures": {
    "findingOccurrenceCount": {
      "counts": "FindingOccurrence",
      "aggregation": "count-distinct-by-source-finding-id"
    },
    "distinctPatternCount": {
      "counts": "FindingPatternSnapshot",
      "aggregation": "count-distinct-by-pattern-snapshot-id"
    },
    "affectedExecutionCount": {
      "counts": "Execution",
      "aggregation": "count-distinct-by-execution-id"
    },
    "interventionProposalCount": {
      "counts": "InterventionProposal",
      "aggregation": "count-distinct-by-intervention-proposal-id"
    }
  }
}
```

This example illustrates why a single returned row can contain measures at different grains. The contract makes those differences explicit rather than relying on each consumer to infer them.

## Query and client-materialisation rules

- Read models are parameterised and read-only for investigative browsing.
- The client requests only the current site, selected comparison scope, relevant graph neighbourhood and requested result page/window.
- Large populations are filtered, sorted, aggregated and paged at the data boundary. The client should not load the entire graph or all related records merely to calculate a count or populate a grid.
- A quantitative grid may use virtualised scrolling, but virtualisation is a presentation optimisation; it does not replace server-side scope, filtering, aggregation or paging.
- Value-based search is contextual to the current site/read model and may use only declared dimensions/measures and supported operators. It must not accept arbitrary client-authored Cypher.
- A value in a grid should retain its measure identity, grain, scope and provenance so selecting it can navigate to the corresponding constituent entities or a more detailed read model.
- Client-side calculations may be used for transient display formatting (for example, converting milliseconds to a human-readable duration), but not to redefine authoritative counts, rates or aggregation semantics.

## Investigative workspace and navigation

The workspace is organised around a **current site**: an entity, measure, population or comparison scope that the investigator is currently examining.

The graph already supplies much of the connectivity between executions, findings, patterns, candidates, associations, interventions, assets, comparisons and groups. The investigative workspace should use those existing relationships as its navigation fabric rather than create a parallel connectivity model without need.

The intended navigation operations are:

- **Expand** — move to finer grain or reveal constituent entities;
- **Collapse** — move to a coarser grain or enclosing aggregate;
- **Traverse** — navigate sideways to related entities through typed graph relationships;
- **Trace** — follow provenance backwards or consequences/impact forwards.

Each entity type has a natural visualisation or formatter, with additional contextual views where useful. A related entity may therefore open a different visualisation while remaining inside the same investigative workspace and navigation context.

A linked quantitative grid is a companion surface to the entity-specific visualisation. It exposes the current site's measures and can itself be navigated: selecting a measure, value or result row moves to its constituent entities or a more detailed scope. The grid is expected to support large result populations through bounded server-side retrieval and scrolling, without consuming the graphical visualisation area with dense numerical detail.

The workspace should preserve navigation history and current scope so an investigator can move from a widespread observation to an individual item and back without losing the original investigative context.

## Comparison and delta compatibility

Graph read models should be suitable for later comparison across analysis runs and other versioned artefacts. Comparison must distinguish:

- the entities/facts being compared;
- the grain and population on each side;
- correspondence between entities across the two sides;
- the measure or content delta;
- the provenance and configuration context of each side.

A measure is comparable only when a defensible common basis exists. Direct, normalised, mapped, partial, incomparable and undetermined are useful distinct comparability states. Missing, not applicable, unavailable and unknown are also distinct presence states and must not be collapsed into a presumed deletion or zero.

The read-model catalogue should provide stable measures and scope definitions that comparison logic can consume. It should not itself assume that all objects or all dimensions are comparable. Semantic correspondence and delta calculations are separate responsibilities built on top of well-defined facts.

## Versioning, reproducibility and change control

A read-model contract must be versioned when its meaning changes, including changes to:

- result grain;
- counted identity or distinctness rule;
- aggregation logic;
- filters or comparison operators;
- interpretation of missing or unavailable values;
- result fields or their semantics;
- scope boundaries that affect the population.

Purely internal query optimisation that preserves the contract need not create a semantic version. Historical analysis runs and comparisons must remain interpretable using the read-model contract version under which their measures were produced or requested. Where a result is materialised and persisted, it should retain the read-model ID/version and relevant scope. Where a result is calculated on demand, the response should identify the read-model version used.

Changes to a measure definition require regression tests for its declared grain, fan-out behaviour, distinctness, filters, paging and representative edge cases. UI components should consume the contract and should not duplicate the Cypher or aggregation logic in tests or application code.

## Intended coverage

The catalogue is expected to grow across the workbench's data types, rather than being limited to one feature. Initial useful subjects include:

- experiments, configurations and analysis runs;
- schemas, semantics, guidance, ontology and examples;
- questions and executions;
- responses, validation outcomes and findings;
- finding patterns, occurrences and pattern outcomes;
- candidates, candidate-pattern associations and interventions;
- relationship assessments, comparison scopes and issue groups;
- future correspondence records and delta results.

Not every subject needs every measure or every visualisation. Each read model should be introduced to answer a defined investigative question, with a declared grain and consumer contract.

## Implementation approach

The initial implementation establishes the first read-model contract at the existing graph repository/data-service boundary. Continue to prefer named, parameterised Cypher query definitions with shared validation and result-shape handling. Avoid scattering Cypher and aggregation rules across UI components.

### Initial implemented read model: `validation-failure.comparison` v1

The first governed quantitative projection is implemented in `js/analysis/analysisRepository.js` and consumed by the Inspector's **Compare validation failures across Experiments** panel.

Its purpose is to compare persisted validation-failure attempts across explicitly selected immutable Experiment versions without changing Current Experiment or the active Analysis scope. The query is read-only and selects `INTERVENTION_ANALYSIS` runs belonging to the selected `(experimentId, experimentVersion)` pairs. It retains each `AnalysisRun` and its frozen `AnalysisScope` as separate provenance; it does not pool executions or merge separate runs into one result.

**Result grain:**

`(experimentId, experimentVersion, analysisRunId, stage, validationCode, provider, modelTag, modelConfigId)`

**Dimensions and provenance:** Experiment/version and hash, AnalysisRun identity and creation time, analysis purpose, schema, scope hash, frozen execution count, stage, validation code, provider, model tag, ModelConfig identity, and the ModelConfig's parameter JSON, options JSON and context size. Configuration identity remains part of the grain so runs using the same model tag but different settings are not silently blended.

**Measures:**

- `failedAttemptCount` — distinct `LLMExecutionAttempt` identities marked as validation failures.
- `requestCount` — distinct `FindingBatchRequest` identities within that result row. It is explicitly **non-additive** across rows because the same request can contain failures in more than one stage or validation code.
- `initialAttemptFailureCount` and `recoveryAttemptFailureCount` — distinct failed attempts classified by the persisted `recoveryAttempt` flag.
- `recoveredFailureCount` — failed attempts for which a later attempt in the *same request and same stage* has `status = SUCCEEDED`.
- `unrecoveredFailureCount` — failed attempts for which no such later successful attempt is present.

The recovered/unrecovered measures classify the failed attempt, not the entire request or AnalysisRun. They do not claim that the underlying proposed candidate was accepted by the failed response. A successful recovery can produce a later valid result while the earlier failure remains in the comparison population.

The supported filters are exact-match `stage`, `validationCode`, `provider` and `modelTag` predicates, applied in the repository query. Results are sorted deterministically, including `analysisRunId` as a tie-breaker, and returned in bounded pages (default 100, maximum 250). The current UI presents additive attempt counts and recovered/unrecovered counts for the loaded rows; it does not sum `requestCount` or derive rates/percentages.

Each row provides navigation to the exact historical `AnalysisRun`'s validation-event Inspector. Returning restores the Current Analysis event list. The comparison is a separate investigation context and does not mutate the active Experiment, analysis population, or graph. No Neo4j labels, relationships or schema migration were introduced.

The repository and UI tests exercise query parameters, declared grain, measure semantics, paging, explicit scope selection and historical-run navigation. They use mocked graph reads; execution against a live user Neo4j database remains an installation-time verification step.

Do not introduce custom Neo4j procedures, a GraphQL server or another runtime dependency merely to imitate SQL Server views or stored procedures. Consider those mechanisms only when the central contracts and actual query requirements demonstrate a need for them.

This is a design goal. Existing browser-side aggregations and current UI behaviour may remain while read models are introduced incrementally. New quantitative and investigative features should use the governed read-model boundary from their outset, and existing aggregations can migrate when they are next materially changed.
