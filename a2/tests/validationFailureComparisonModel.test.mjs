import assert from "node:assert/strict";
import { buildValidationFailureComparisonModel } from "../js/analysis/validationFailureComparisonModel.js";

const model = buildValidationFailureComparisonModel({
    readModel: { id: "validation-failure.comparison", version: 1 },
    records: [
        {
            experimentId: "guidance-isolation",
            experimentVersion: 6,
            analysisRunId: "run-b",
            analysisRunCreatedAt: { toString: () => "2026-12-10T07:23:30Z" },
            analysisPurpose: "asset_development",
            executionCount: 4,
            stage: "pattern_association",
            validationCode: "INVALID_EVIDENCE_REFERENCE",
            provider: "ollama",
            modelTag: "qwen3.5:4b",
            modelConfigId: "cfg-12345678901234567890",
            modelConfigParametersJson: '{"num_ctx":16384,"num_predict":12288}',
            modelConfigOptionsJson: '{"think":true}',
            modelConfigContextSize: 16384,
            failedAttemptCount: 2,
            requestCount: 1,
            initialAttemptFailureCount: 1,
            recoveryAttemptFailureCount: 1,
            recoveredFailureCount: 1,
            unrecoveredFailureCount: 1
        },
        {
            experimentId: "guidance-isolation",
            experimentVersion: 5,
            analysisRunId: "run-a",
            stage: "candidate_proposal",
            validationCode: "CANDIDATE_WITHOUT_DIRECT_SUPPORT",
            failedAttemptCount: 1,
            requestCount: 1,
            initialAttemptFailureCount: 1,
            recoveryAttemptFailureCount: 0,
            recoveredFailureCount: 0,
            unrecoveredFailureCount: 1
        }
    ],
    paging: { skip: 0, limit: 1, hasMore: true }
});

assert.equal(model.readModel.id, "validation-failure.comparison");
assert.equal(model.rows.length, 2);
assert.equal(model.rows[0].analysisRunCreatedAt, "2026-12-10T07:23:30Z");
assert.equal(model.rows[0].executionCount, 4);
assert.equal(model.rows[0].failedAttemptCount, 2);
assert.equal(model.rows[0].modelConfigParametersJson, '{"num_ctx":16384,"num_predict":12288}');
assert.equal(model.rows[0].modelConfigOptionsJson, '{"think":true}');
assert.equal(model.rows[0].modelConfigContextSize, 16384);
assert.equal(model.rows[1].provider, "unknown");
assert.equal(model.totals.failedAttemptCount, 3);
assert.equal(model.totals.initialAttemptFailureCount, 2);
assert.equal(model.totals.recoveryAttemptFailureCount, 1);
assert.equal(model.totals.recoveredFailureCount, 1);
assert.equal(model.totals.unrecoveredFailureCount, 2);
assert.equal(model.completeness, "partial");
assert.equal(model.paging.hasMore, true);
// Requests are not summed across groups: the same FindingBatchRequest can fail
// at multiple stages and therefore appear in more than one result row.
assert.equal(Object.hasOwn(model.totals, "requestCount"), false);

const empty = buildValidationFailureComparisonModel({ records: [] });
assert.equal(empty.completeness, "complete");
assert.equal(empty.totals.failedAttemptCount, 0);
console.log("PASS: validation-failure comparison model preserves database grain and additive measure semantics.");
