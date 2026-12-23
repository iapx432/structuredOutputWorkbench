/* =========================================
   Validation-failure comparison projection

   Presentation-neutral materialisation of the governed graph read model.
   Every row retains the read model's declared experiment/run/stage/code/
   provider/model/configuration grain. No graph facts are re-aggregated here.
========================================= */

import { VALIDATION_FAILURE_COMPARISON_READ_MODEL } from "./analysisRepository.js";

function asNumber(value) {
    if (value && typeof value.toNumber === "function") return value.toNumber();
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

function asText(value, fallback = "") {
    if (value === null || value === undefined || value === "") return fallback;
    if (typeof value === "string") return value;
    if (typeof value?.toString === "function") return value.toString();
    return String(value);
}

/** Materialise the database aggregate rows without changing their grain. */
export function buildValidationFailureComparisonModel(result = {}) {
    const records = Array.isArray(result.records) ? result.records : [];
    const rows = records.map(record => ({
        experimentId: asText(record.experimentId, "unknown"),
        experimentVersion: asNumber(record.experimentVersion),
        experimentHash: asText(record.experimentHash),
        analysisRunId: asText(record.analysisRunId),
        analysisRunCreatedAt: asText(record.analysisRunCreatedAt),
        analysisPurpose: asText(record.analysisPurpose, "unspecified"),
        schemaId: asText(record.schemaId),
        scopeHash: asText(record.scopeHash),
        executionCount: asNumber(record.executionCount),
        stage: asText(record.stage, "unknown"),
        validationCode: asText(record.validationCode, "unknown"),
        provider: asText(record.provider, "unknown"),
        modelTag: asText(record.modelTag, "unknown"),
        modelConfigId: asText(record.modelConfigId, "unknown"),
        modelConfigParametersJson: asText(record.modelConfigParametersJson),
        modelConfigOptionsJson: asText(record.modelConfigOptionsJson),
        modelConfigContextSize: asNumber(record.modelConfigContextSize),
        failedAttemptCount: asNumber(record.failedAttemptCount),
        requestCount: asNumber(record.requestCount),
        initialAttemptFailureCount: asNumber(record.initialAttemptFailureCount),
        recoveryAttemptFailureCount: asNumber(record.recoveryAttemptFailureCount),
        recoveredFailureCount: asNumber(record.recoveredFailureCount),
        unrecoveredFailureCount: asNumber(record.unrecoveredFailureCount),
        firstFailureAt: asText(record.firstFailureAt),
        lastFailureAt: asText(record.lastFailureAt)
    }));

    const totals = rows.reduce((sum, row) => ({
        failedAttemptCount: sum.failedAttemptCount + row.failedAttemptCount,
        initialAttemptFailureCount: sum.initialAttemptFailureCount + row.initialAttemptFailureCount,
        recoveryAttemptFailureCount: sum.recoveryAttemptFailureCount + row.recoveryAttemptFailureCount,
        recoveredFailureCount: sum.recoveredFailureCount + row.recoveredFailureCount,
        unrecoveredFailureCount: sum.unrecoveredFailureCount + row.unrecoveredFailureCount
    }), {
        failedAttemptCount: 0,
        initialAttemptFailureCount: 0,
        recoveryAttemptFailureCount: 0,
        recoveredFailureCount: 0,
        unrecoveredFailureCount: 0
    });

    return {
        readModel: result.readModel ?? {
            id: VALIDATION_FAILURE_COMPARISON_READ_MODEL.id,
            version: VALIDATION_FAILURE_COMPARISON_READ_MODEL.version,
            resultGrain: VALIDATION_FAILURE_COMPARISON_READ_MODEL.resultGrain
        },
        rows,
        totals,
        paging: result.paging ?? { skip: 0, limit: rows.length, hasMore: false },
        completeness: result.paging?.hasMore ? "partial" : "complete"
    };
}
