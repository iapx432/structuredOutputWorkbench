/* =========================================
   Frozen AnalysisRun / AnalysisScope / InputSnapshot context.

   The source execution population and schema definition are captured before
   any analysis request is sent. Source records themselves remain immutable
   in the experiment graph and are referenced by their application IDs.
========================================= */

import { canonicalJson, sha256Hex, createId } from "./identity.js";

function requireText(value, name) {
    if (typeof value !== "string" || !value.trim()) {
        throw new TypeError(`${name} is required.`);
    }
    return value.trim();
}

export async function createAnalysisRunContext({
    experiment,
    schema,
    executionRows,
    scopeCriteria = { type: "ALL_EXECUTIONS_FOR_EXPERIMENT" },
    createdAt = new Date().toISOString(),
    applicationVersion = "unversioned"
}) {
    if (!experiment || typeof experiment !== "object") throw new TypeError("An experiment descriptor is required.");
    if (!schema || typeof schema !== "object") throw new TypeError("A schema descriptor is required.");
    const experimentId = requireText(experiment.id ?? experiment.experimentId, "experiment.id");
    const experimentVersion = Number(experiment.version ?? experiment.experimentVersion);
    if (!Number.isSafeInteger(experimentVersion) || experimentVersion < 1) {
        throw new TypeError("experiment.version must be a positive integer.");
    }
    const assetReferencesJson = requireText(
        typeof experiment.assetReferencesJson === "string"
            ? experiment.assetReferencesJson
            : canonicalJson(experiment.references ?? {}),
        "experiment.assetReferencesJson"
    );
    let parsedAssetReferences;
    try { parsedAssetReferences = JSON.parse(assetReferencesJson); }
    catch { throw new TypeError("experiment.assetReferencesJson must contain valid JSON."); }
    if (!parsedAssetReferences || typeof parsedAssetReferences !== "object" || Array.isArray(parsedAssetReferences)) {
        throw new TypeError("Experiment asset references must be a JSON object.");
    }
    const schemaId = requireText(schema.schemaId, "schema.schemaId");
    const schemaName = requireText(schema.name, "schema.name");
    const schemaVersion = requireText(String(schema.version ?? ""), "schema.version");
    const schemaDefinitionJson = requireText(schema.definitionJson, "schema.definitionJson");

    if (!Array.isArray(executionRows) || executionRows.length === 0) {
        throw new TypeError("At least one source execution is required for an AnalysisRun.");
    }

    const executionIds = executionRows.map(row => requireText(row?.executionId, "executionRows[].executionId"));
    if (new Set(executionIds).size !== executionIds.length) {
        throw new Error("The frozen execution population contains duplicate execution IDs.");
    }

    for (const row of executionRows) {
        if (row.schemaId && row.schemaId !== schemaId) {
            throw new Error(`Execution ${row.executionId} belongs to schema ${row.schemaId}, not ${schemaId}.`);
        }
        if (row.experimentId !== experimentId || Number(row.experimentVersion) !== experimentVersion) {
            throw new Error(
                `Execution ${row.executionId} belongs to experiment ${row.experimentId ?? "<missing>"} ` +
                `v${row.experimentVersion ?? "<missing>"}, not ${experimentId} v${experimentVersion}.`
            );
        }
        let rowAssetReferences;
        try { rowAssetReferences = JSON.parse(row.assetReferencesJson ?? "null"); }
        catch { rowAssetReferences = null; }
        if (canonicalJson(rowAssetReferences) !== canonicalJson(parsedAssetReferences)) {
            throw new Error(`Execution ${row.executionId} does not carry the exact frozen asset references for ${experimentId} v${experimentVersion}.`);
        }
    }

    const orderedExecutionIds = [...executionIds].sort();
    const schemaDefinitionHash = await sha256Hex(schemaDefinitionJson);
    const experimentContent = {
        experimentId,
        experimentVersion,
        assetReferencesJson
    };
    const experimentHash = await sha256Hex(canonicalJson(experimentContent));
    const scopeContent = {
        ...experimentContent,
        experimentHash,
        schemaId,
        executionIds: orderedExecutionIds,
        criteria: scopeCriteria
    };
    const scopeHash = await sha256Hex(canonicalJson(scopeContent));
    const inputContent = {
        ...experimentContent,
        experimentHash,
        schemaId,
        schemaName,
        schemaVersion,
        schemaDefinitionHash,
        executionIds: orderedExecutionIds
    };
    const inputHash = await sha256Hex(canonicalJson(inputContent));

    const analysisScopeId = `analysis_scope_${scopeHash}`;
    const inputSnapshotId = `input_snapshot_${inputHash}`;
    const analysisRunId = createId("analysis_run");

    const analysisScope = {
        analysisScopeId,
        scopeKey: `analysis-scope:${scopeHash}`,
        experimentId,
        experimentVersion,
        experimentHash,
        assetReferencesJson,
        schemaId,
        scopeType: "FROZEN_EXECUTION_POPULATION",
        criteriaJson: canonicalJson(scopeCriteria),
        executionIdsJson: JSON.stringify(orderedExecutionIds),
        executionCount: orderedExecutionIds.length,
        scopeHash,
        frozenAt: createdAt
    };

    const inputSnapshot = {
        inputSnapshotId,
        contentHash: inputHash,
        experimentId,
        experimentVersion,
        experimentHash,
        assetReferencesJson,
        schemaId,
        schemaName,
        schemaVersion,
        schemaDefinitionJson,
        schemaDefinitionHash,
        executionIdsJson: JSON.stringify(orderedExecutionIds),
        executionCount: orderedExecutionIds.length,
        capturedAt: createdAt
    };

    const analysisRun = {
        analysisRunId,
        experimentId,
        experimentVersion,
        experimentHash,
        assetReferencesJson,
        schemaId,
        analysisScopeId,
        inputSnapshotId,
        status: "CREATED",
        statusUpdatedAt: createdAt,
        statusDetail: "Analysis scope and input population frozen",
        applicationVersion,
        createdAt
    };

    return {
        analysisRun,
        analysisScope,
        inputSnapshot,
        executionIds: orderedExecutionIds,
        totals: {
            executionCount: orderedExecutionIds.length,
            schemaDefinitionHash,
            experimentHash,
            scopeHash,
            inputHash
        }
    };
}
