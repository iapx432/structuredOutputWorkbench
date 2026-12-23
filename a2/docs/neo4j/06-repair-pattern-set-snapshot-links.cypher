// ============================================================
// 06 - Repair FindingPatternSet -> FindingPatternSnapshot links
// Target database: neo4j
// Safe to re-run: MERGE creates only missing relationships.
// ============================================================

// 1. Inspect anonymous source nodes left by the previous query.
MATCH (source)-[relationship:CONTAINS_PATTERN_SNAPSHOT]->(snapshot:FindingPatternSnapshot)
WHERE size(labels(source)) = 0 AND size(keys(source)) = 0
RETURN
    count(DISTINCT source) AS anonymousSourceNodeCount,
    count(relationship) AS malformedRelationshipCount,
    count(DISTINCT snapshot) AS affectedSnapshotCount;

// 2. Recreate the intended relationship from the run's labelled FindingPatternSet.
//    Both nodes are matched by their persisted run identity; no new nodes are created.
MATCH (run:AnalysisRun)-[:HAS_PATTERN_SET]->(patternSet:FindingPatternSet)
WHERE patternSet.analysisRunId = run.analysisRunId
MATCH (snapshot:FindingPatternSnapshot { analysisRunId: run.analysisRunId })
MERGE (patternSet)-[:CONTAINS_PATTERN_SNAPSHOT]->(snapshot)
RETURN
    run.analysisRunId AS analysisRunId,
    patternSet.findingPatternSetId AS findingPatternSetId,
    count(DISTINCT snapshot) AS linkedSnapshotCount
ORDER BY analysisRunId;

// 3. Verify expected versus linked snapshot membership for each run.
MATCH (run:AnalysisRun)-[:HAS_PATTERN_SET]->(patternSet:FindingPatternSet)
WHERE patternSet.analysisRunId = run.analysisRunId
CALL (run) {
    MATCH (expectedSnapshot:FindingPatternSnapshot { analysisRunId: run.analysisRunId })
    RETURN count(expectedSnapshot) AS expectedSnapshotCount
}
CALL (run, patternSet) {
    MATCH (patternSet)-[:CONTAINS_PATTERN_SNAPSHOT]->
          (linkedSnapshot:FindingPatternSnapshot { analysisRunId: run.analysisRunId })
    RETURN count(linkedSnapshot) AS linkedSnapshotCount
}
RETURN
    run.analysisRunId AS analysisRunId,
    patternSet.findingPatternSetId AS findingPatternSetId,
    expectedSnapshotCount,
    linkedSnapshotCount,
    expectedSnapshotCount = linkedSnapshotCount AS coverageComplete
ORDER BY analysisRunId;
