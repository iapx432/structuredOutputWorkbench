// Compare stable logical FindingPattern identity across two AnalysisRuns.
// This uses the confirmed direction: FindingPattern -[:HAS_SNAPSHOT]-> FindingPatternSnapshot.
// The AnalysisRun ID is stored on each immutable snapshot.

WITH
    'analysis_run_ac8e4192-8721-4d66-81c4-eb8b954315f8' AS earlierRunId,
    'analysis_run_5a068f23-6afb-4375-8d72-6bcda4680ce0' AS laterRunId
MATCH (pattern:FindingPattern)-[:HAS_SNAPSHOT]->(snapshot:FindingPatternSnapshot)
WHERE snapshot.analysisRunId IN [earlierRunId, laterRunId]
WITH earlierRunId, laterRunId,
     pattern.findingPatternId AS findingPatternId,
     collect(DISTINCT snapshot.analysisRunId) AS appearances,
     collect(DISTINCT {
         analysisRunId: snapshot.analysisRunId,
         snapshotId: snapshot.findingPatternSnapshotId
     }) AS snapshots
RETURN
    findingPatternId,
    CASE
        WHEN earlierRunId IN appearances AND laterRunId IN appearances THEN 'REUSED_IN_BOTH_RUNS'
        WHEN earlierRunId IN appearances THEN 'NOT_PRESENT_IN_LATER_RUN'
        ELSE 'NEW_IN_LATER_RUN'
    END AS identityStatus,
    appearances,
    snapshots
ORDER BY identityStatus, findingPatternId;
