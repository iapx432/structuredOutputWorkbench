# Persistence-first orchestration — test report

Date: 6 December 2026

## Automated tests

Command:

```bash
node tests/run-all.mjs
```

Result:

```text
PASS: all 28 regression test modules completed.
```

The suite includes the existing application tests and the persistence-first domain, controller, repository and orchestration tests. It verifies exhaustive per-pattern assessments, typed direct-support/contextual/counter-evidence associations, application-resolved evidence references and exact source-text provenance, direct-support-only accounting, and preservation of association roles and rationales in candidate-comparison evidence. Console tests exercise both **Run Findings Analysis** and **Run Intervention Analysis**, including immediate console opening, phase events, per-execution and per-batch progress placement, and JSON-recovery request visibility. The persistence-first tests cover the full mocked run path through deterministic grouping, exact source provenance, request-before-execution ordering, validated result persistence, unassigned-pattern classification, assessment attempts, incomplete grouping previews, and safe Pause/Stop boundaries. They also verify run-scoped request and input-snapshot identities across repeated experiments, prevent application-generated identifiers from entering candidate-comparison evidence, and reject unassessed execution scopes while accepting completed zero-finding assessments. Failure-injection tests ensure a successful provider call is not misreported as failed when a later graph write fails.

The repository tests use injected Neo4j read/write functions. They validate the parameters, coverage checks, lifecycle transitions and expected Cypher contracts, but they do not execute the Cypher against a live Neo4j server.

## Live environment status

- Neo4j Enterprise 2026.07.1, Cypher 5, database `neo4j`.
- APOC is present (174 registered procedures) but is not a runtime dependency.
- The user successfully executed the v1.0.0 reset/bootstrap and verification scripts. The returned state was one `GraphSchemaVersion` node, zero relationships, 83 application constraints and 94 online `RANGE` indexes.
- This report includes historical observations from the earlier v1.0.0/v1.1.0 baseline. The current source requires graph schema v1.2.0 with typed pattern assessments and candidate evidence associations. The clean v1.2.0 rebaseline scripts are prepared but must still be run by the user; see `README.md` in this folder for the exact sequence and destructive data boundary.
- `05-verify-latest-analysis-run.cypher` is provided for read-only inspection of the first live run's persisted stage counts.
- No live end-to-end call to the user's Ollama instance or live Neo4j write has yet been executed by this test run.

## Current integration status

- The current Sankey projection reads persisted `IssueGroup` results and exposes candidate pattern associations through the inspection controller.
- Candidate association inspection includes the association role, rationale, evidence field/excerpt and parent pattern-assessment rationale.
- Group-description generation and inherited group-category assignments remain outside the current run.
- Cross-group relationship profiles, the paired outcome/semantic-classification visualisation, A/B assessment comparisons, taxonomy definition seeding and participant-direction enforcement remain future work.
- Durable recovery after page reload and automated recovery of `RESULT_PERSISTENCE_PENDING` records remain future work.
