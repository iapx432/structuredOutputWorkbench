export const TEST_EXPERIMENT = Object.freeze({
    id: "journey-baseline",
    version: 4,
    name: "Journey Baseline",
    references: Object.freeze({ schema: Object.freeze({ id: "journey-interpreter", version: 2 }) }),
    assets: Object.freeze({ schema: Object.freeze({ id: "journey-interpreter", version: 2 }), modelConfig: Object.freeze({
        id: "test-model-config", version: 1, model: Object.freeze({ provider: "ollama", tag: "test-model:1b" })
    }) })
});

export function createTestExperimentContext(initial = TEST_EXPERIMENT) {
    let current = initial;
    const listeners = new Set();
    return {
        getCurrent: () => current,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        selectForTest(next) {
            current = next;
            for (const listener of listeners) listener({ type: "selected", current });
        }
    };
}

export function withTestExperiment(rows, experiment = TEST_EXPERIMENT) {
    return rows.map(row => ({
        ...row,
        experimentId: experiment.id,
        experimentVersion: experiment.version,
        assetReferencesJson: JSON.stringify(experiment.references ?? {})
    }));
}

export function withFrozenFindingsScope(rows, schemaId, experiment = TEST_EXPERIMENT) {
    const assetReferencesJson = JSON.stringify(experiment.references ?? {});
    const executionIdsJson = JSON.stringify(rows.map(row => row.executionId).sort());
    return rows.map(row => ({
        ...row,
        analysisRecords: (row.analysisRecords ?? []).map((record, index) => {
            const runId = record?.assessment?.findingsAnalysisRunId ?? `findings-run-${schemaId}`;
            return {
                ...record,
                assessment: {
                    ...record.assessment,
                    findingsAnalysisRunId: runId
                },
                findingsAnalysisRun: {
                    analysisRunId: runId,
                    schemaId,
                    analysisType: "FINDINGS_ANALYSIS",
                    experimentId: experiment.id,
                    experimentVersion: experiment.version,
                    assetReferencesJson
                },
                findingsAnalysisScope: {
                    analysisScopeId: `findings-scope-${schemaId}-${index}`,
                    schemaId,
                    executionIdsJson,
                    experimentId: experiment.id,
                    experimentVersion: experiment.version,
                    assetReferencesJson
                }
            };
        })
    }));
}
