# FindingPatternSet snapshot-membership repair

## Diagnosis

The graph export showed that `FindingPatternSet` nodes were correctly connected to their `AnalysisRun` through `HAS_PATTERN_SET`, but `CONTAINS_PATTERN_SNAPSHOT` edges originated from nodes with no labels; the export also returned no identifier properties for those source nodes (it did not include their complete property maps).

The cause was a Cypher variable-scope omission in `PERSIST_FINDING_PATTERN_SET_CYPHER`. The query projected `patternSet` out of scope in intermediate `WITH` clauses. The later `MERGE (patternSet)-[:CONTAINS_PATTERN_SNAPSHOT]->(snapshot)` therefore bound an anonymous node instead of the existing labelled `FindingPatternSet`.

## Application change

`js/analysis/persistenceFirst/persistence/analysisGraphRepository.js`

- Carries `patternSet` through every intermediate `WITH` projection in the snapshot loop.
- The membership relationship now attaches to the matched `FindingPatternSet` node.

`tests/persistenceFirstRepository.test.mjs`

- Verifies that `patternSet` remains in scope after source-occurrence lookup, pattern lookup and snapshot lookup.
- Verifies that the `CONTAINS_PATTERN_SNAPSHOT` relationship is created between the labelled `patternSet` and the matched `snapshot` variables.

## Repair existing graph data

The application change fixes future analysis runs. Existing incorrect anonymous nodes are not automatically migrated by the application patch.

1. In Neo4j Browser, select database `neo4j`.
2. Run `06-repair-pattern-set-snapshot-links.cypher`.
3. Confirm that every returned row in its final result has `coverageComplete = true`.
4. Optionally run `07-cleanup-anonymous-pattern-set-nodes.cypher`. It removes only anonymous nodes with no properties and no other relationships; labelled or otherwise connected nodes are preserved.

Both scripts are idempotent with respect to the intended membership edges. They do not delete AnalysisRuns, FindingPatternSet nodes, FindingPattern nodes, snapshots, findings or assessments.

## Validation already established from the supplied graph export

For the two successful runs under comparison:

- `analysis_run_ac8e4192-8721-4d66-81c4-eb8b954315f8`: 9 logical pattern identities, each with a run-specific snapshot.
- `analysis_run_5a068f23-6afb-4375-8d72-6bcda4680ce0`: 12 logical pattern identities, each with a run-specific snapshot.
- 9 identities are shared between the runs; the newer run has 3 additional identities.

This identity comparison uses the correctly persisted `FindingPattern -[:HAS_SNAPSHOT]-> FindingPatternSnapshot` relationship, not the malformed set-membership edge.

## Test

Run from the project root:

```bash
node tests/run-all.mjs
```

The automated tests cover generated query scope and repository behaviour. The repair scripts still require execution against the user's Neo4j instance for live verification.

## Neo4j 2026 / Cypher variable-scope syntax

The verification section in `06-repair-pattern-set-snapshot-links.cypher` uses explicit subquery variable scope clauses (`CALL (run) { ... }` and `CALL (run, patternSet) { ... }`). This avoids the deprecation warning emitted for the older `CALL { WITH ... }` form. If the repair script has already run and every row reports `coverageComplete = true`, do not rerun it just to clear the warning; the warning does not invalidate the repair.
