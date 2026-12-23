import assert from "node:assert/strict";

import {
    ANALYSIS_VERSION,
    ANALYSIS_PROMPT_VERSION,
    FINDINGS_ANALYSIS_THINKING_MODE,
    FINDINGS_JSON_SCHEMA,
    buildFindingsAnalysisRequest,
    buildFindingsJsonRecoveryRequest,
    selectFindingsAnalysisBatch,
    createFindingsAssessment,
    parseFindingsResponse,
    validateFindingsPayload,
    buildFindingsLayerModel
} from "../js/analysis/analysisFindings.js";
import { buildOllamaRequest } from "../js/llm/providers/ollama/ollamaRequest.js";


const schema = {
    id: "journey-interpreter",
    version: 2,
    rootObject: "Journey",
    objects: {
        Journey: {
            type: "object",
            members: {
                origin: { $ref: "#/definitions/Location" }
            }
        }
    },
    definitions: {
        Location: { members: { value: { dataType: "string" }, status: { dataType: "string" } } }
    }
};

const observedModel = {
    leaves: [
        { propertyPath: "origin.value", typeLabel: "string", description: "Origin" },
        { propertyPath: "origin.status", typeLabel: "string", description: "Status" }
    ],
    middleNodes: [
        { id: "outcome:status:ambiguous", group: "Interpretation status", label: "ambiguous", count: 1 }
    ],
    links: [
        { sourceId: "property:origin.status", targetId: "outcome:status:ambiguous", count: 1 }
    ]
};

const row = {
    executionId: "exec-123",
    mode: "schema",
    question: "Drive from A to B",
    thinkingContent: "The property is singular, but the question contains two locations.",
    systemMessageContent: "Interpret a journey and return structured output.",
    finalContent: "{\"origin\":{\"value\":null,\"status\":\"ambiguous\"}}",
    normalisedResultJson: "{\"origin\":{\"value\":null,\"status\":\"ambiguous\"}}",
    assetReferencesJson: "{\"guidance\":{\"id\":\"journey-interpreter\",\"version\":1},\"semantics\":{\"id\":\"journey-interpreter\",\"version\":2}}",
    staticSourceAssetsJson: "{\"guidance\":{\"assetType\":\"guidance\",\"id\":\"journey-interpreter\",\"version\":1},\"semantics\":{\"assetType\":\"semantics\",\"id\":\"journey-interpreter\",\"version\":2}}",
    executionModelProvider: "ollama",
    executionModelTag: "lfm3:1.7b",
    executionModelConfigId: "model-config-1",
    executionModelParametersJson: "{\"num_ctx\":16384}",
    metricsJson: "{\"tokenUsage\":{\"inputTokens\":100,\"outputTokens\":80}}",
    validationFindings: []
};

const modelConfig = {
    id: "local-model",
    version: 2,
    model: { provider: "ollama", tag: "test-model:1b" },
    parameters: { num_ctx: 8192 },
    providerRequest: { stream: false }
};

const request = buildFindingsAnalysisRequest({
    executionRow: row,
    schemaDefinition: schema,
    observedModel,
    modelConfig
});

assert.equal(request.provider, "ollama");
assert.equal(request.model, "test-model:1b");
assert.equal(request.mode, "analysis");
assert.equal(request.analysisMetadata.thinkingMode, FINDINGS_ANALYSIS_THINKING_MODE);
assert.equal(request.modelConfig.providerRequest.think, false, "Findings analysis explicitly disables Ollama thinking.");
assert.equal(modelConfig.providerRequest.think, undefined, "The source model profile must not be mutated.");
const ollamaFindingsRequest = buildOllamaRequest({ composedRequest: request });
assert.equal(ollamaFindingsRequest.requestBody.think, false, "The findings-only Ollama request must carry think:false.");
assert.equal(ollamaFindingsRequest.requestBody.options.num_ctx, modelConfig.parameters.num_ctx);
assert.equal(request.jsonSchema, FINDINGS_JSON_SCHEMA);
assert.equal(request.messages[0].role, "system");
const analysisInput = JSON.parse(request.messages[1].content);
assert.equal(analysisInput.execution.executionId, "exec-123");
assert.equal(analysisInput.execution.thinkingTrace, row.thinkingContent);
assert.equal(analysisInput.propertyCatalogue[0].propertyPath, "origin.value");
assert.equal(analysisInput.observedOutcomeCatalogue[0].id, "outcome:status:ambiguous");
assert.equal(analysisInput.interpretationFramework.activeStaticSourceAssets.semantics.version, 2);
assert.equal(analysisInput.execution.assetReferences.guidance.version, 1);
assert.equal(analysisInput.execution.model.modelTag, "lfm3:1.7b");
assert.equal(analysisInput.execution.model.parameters.num_ctx, 16384);
assert.equal(analysisInput.execution.responseMetrics.tokenUsage.inputTokens, 100);
console.log("PASS: findings request includes execution evidence and exact property/outcome catalogues.");

const pendingExecutions = [{ executionId: "exec-1" }, { executionId: "exec-2" }, { executionId: "exec-3" }];
assert.deepEqual(selectFindingsAnalysisBatch(pendingExecutions).map(item => item.executionId), ["exec-1"]);
assert.deepEqual(selectFindingsAnalysisBatch(pendingExecutions, "one").map(item => item.executionId), ["exec-1"]);
assert.deepEqual(selectFindingsAnalysisBatch(pendingExecutions, "all"), pendingExecutions);
assert.throws(() => selectFindingsAnalysisBatch(pendingExecutions, "many"), /Unsupported findings analysis run scope/);
console.log("PASS: findings analysis run scope supports a safe one-execution test and an all-pending batch.");


const payload = {
    overallJudgement: "improvement_opportunity",
    summary: "A singular location property is insufficient for a from/to request.",
    findings: [{
        category: "structural",
        targetAssetType: "schema",
        disposition: "change",
        priority: "high",
        title: "Origin and destination are not separated",
        description: "The schema has no separate destination property.",
        evidence: "The property is singular, but the question contains two locations.",
        recommendationTitle: "Separate origin and destination",
        recommendation: "Represent origin and destination as distinct location properties.",
        confidence: 0.92,
        affectedPropertyPaths: ["origin.value", "not-a-real-property"],
        relatedOutcomeIds: ["outcome:status:ambiguous", "invented-outcome"]
    }]
};

const validated = validateFindingsPayload(payload, observedModel);
assert.deepEqual(validated.findings[0].affectedPropertyPaths, ["origin.value"]);
assert.deepEqual(validated.findings[0].relatedOutcomeIds, ["outcome:status:ambiguous"]);
console.log("PASS: findings validation retains only known property paths and observed outcome IDs.");

const parsed = parseFindingsResponse({
    response: {
        normalised: {
            generatedContent: [{
                channel: "final",
                contentType: "text",
                content: JSON.stringify(payload)
            }]
        }
    }
}, observedModel);
assert.equal(parsed.findings.length, 1);
assert.throws(() => parseFindingsResponse({ response: { normalised: { generatedContent: [] } } }, observedModel), /no final response/);
assert.throws(() => validateFindingsPayload({ ...payload, findings: [{ ...payload.findings[0], confidence: 1.2 }] }, observedModel), /confidence/);

let malformedError;
try {
    parseFindingsResponse({
        response: {
            normalised: {
                generatedContent: [{ channel: "final", contentType: "text", content: '{"summary":"unfinished' }],
                outcome: { finishReason: "stop" },
                performance: { tokenUsage: { outputTokens: 12 } }
            }
        }
    }, observedModel);
}
catch (error) {
    malformedError = error;
}
assert.equal(malformedError.code, "INVALID_FINDINGS_JSON");
assert.equal(malformedError.details.responseLength, 22);
assert.equal(malformedError.details.finishReason, "stop");
assert.equal(malformedError.details.outputTokens, 12);

let missingFinalError;
try {
    parseFindingsResponse({
        response: {
            raw: { response: { body: { parsed: {
                done: true,
                done_reason: "stop",
                eval_count: 96,
                message: { role: "assistant", thinking: "I considered the evidence carefully.", content: "" }
            } } } },
            normalised: {
                generatedContent: [{ channel: "thinking", contentType: "text", content: "I considered the evidence carefully." }],
                outcome: { finishReason: "stop", completed: true },
                performance: { tokenUsage: { outputTokens: 96 } }
            }
        }
    }, observedModel);
}
catch (error) {
    missingFinalError = error;
}
assert.equal(missingFinalError.code, "MISSING_FINAL_CONTENT");
assert.equal(missingFinalError.details.finishReason, "stop");
assert.equal(missingFinalError.details.outputTokens, 96);
assert.equal(missingFinalError.details.thinkingPresent, true);
assert.equal(missingFinalError.details.thinkingLength, "I considered the evidence carefully.".length);
assert.deepEqual(missingFinalError.details.messageFields.sort(), ["content", "role", "thinking"]);

const emptyFinalRecoveryRequest = buildFindingsJsonRecoveryRequest(request, missingFinalError);
assert.equal(emptyFinalRecoveryRequest.modelConfig.parameters.num_predict, 2048);
assert.equal(emptyFinalRecoveryRequest.modelConfig.providerRequest.think, false, "Recovery must also keep thinking disabled.");
assert.equal(emptyFinalRecoveryRequest.analysisMetadata.recoveryReason, "missing_final_content");
assert.match(emptyFinalRecoveryRequest.messages.at(-1).content, /not only in a thinking or reasoning field/);

const recoveryRequest = buildFindingsJsonRecoveryRequest(request, malformedError);
assert.equal(recoveryRequest.jsonSchema, request.jsonSchema);
assert.equal(recoveryRequest.messages.length, request.messages.length + 1);
assert.deepEqual(recoveryRequest.messages.slice(0, request.messages.length), request.messages);
assert.equal(recoveryRequest.analysisMetadata.recoveryAttempt, 1);
assert.equal(recoveryRequest.analysisMetadata.recoveryFinishReason, "stop");
assert.equal(recoveryRequest.analysisMetadata.recoveryReason, "invalid_json");
assert.equal(recoveryRequest.modelConfig.parameters.num_ctx, modelConfig.parameters.num_ctx);
assert.equal(recoveryRequest.modelConfig.parameters.num_predict, undefined, "A non-length stop should not alter generation limits.");
const lengthRecoveryRequest = buildFindingsJsonRecoveryRequest(request, {
    details: { finishReason: "length", responseLength: 900, outputTokens: 256 }
});
assert.equal(lengthRecoveryRequest.modelConfig.parameters.num_predict, 2048, "A length-truncated response should receive a larger output allowance on retry.");
assert.match(recoveryRequest.messages.at(-1).content, /complete response from scratch/);
assert.equal(request.messages.length, 2, "Recovery request must not mutate the original request.");
console.log("PASS: malformed JSON exposes bounded diagnostics and can produce a non-mutating recovery request.");
console.log("PASS: final JSON is parsed and malformed or out-of-range findings are rejected.");


const analysisExecution = {
    request: { requestBodyText: "{\"model\":\"test-model:1b\"}" },
    response: {
        raw: { response: { body: { text: "raw analysis response" } } },
        normalised: {
            generatedContent: [{ channel: "thinking", content: "I reviewed the trace." }],
            performance: { tokenUsage: { outputTokens: 250 } }
        }
    }
};

const assessment = createFindingsAssessment({
    executionRow: row,
    findingsPayload: validated,
    analysisExecution,
    modelConfig: request.modelConfig,
    requestMetadata: { ...request.analysisMetadata, thinkingTruncated: false, systemMessageTruncated: false, recoveryAttempt: 1, recoveryReason: "invalid_json" },
    assessedAt: "2026-12-03T00:00:00.000Z"
});
assert.equal(assessment.executionId, "exec-123");
assert.equal(assessment.analysisVersion, ANALYSIS_VERSION);
assert.equal(assessment.promptVersion, ANALYSIS_PROMPT_VERSION);
assert.equal(assessment.findingCount, 1);
assert.equal(assessment.findings[0].findingId.includes(":finding:"), true);
assert.equal(assessment.findings[0].recommendationText, "Represent origin and destination as distinct location properties.");
assert.equal(assessment.analysisThinkingContent, "I reviewed the trace.");
assert.equal(assessment.responseRecoveryAttempt, 1);
assert.equal(assessment.responseRecoveryReason, "invalid_json");
assert.equal(assessment.analysisThinkingMode, "disabled");
assert.equal(JSON.parse(assessment.analysisModelConfigJson).providerRequest.think, false);
console.log("PASS: execution-level assessment retains analysis version, model provenance and generated evidence.");


const persistedRows = [
    {
        executionId: "exec-1",
        analysisRecords: [{
            assessment: { assessmentId: "a1" },
            finding: {
                findingId: "i1",
                category: "structural",
                targetAssetType: "schema",
                title: "Two locations share one property",
                description: "A singular property is insufficient.",
                evidenceText: "The property is singular.",
                recommendationTitle: "Separate origin and destination",
                recommendationText: "Add separate origin and destination properties.",
                relatedOutcomeIdsJson: '["outcome:status:ambiguous"]',
                affectedPropertyPathsJson: '["origin.value"]',
                disposition: "change",
                priority: "high",
                confidence: 0.9
            },
        }]
    },
    {
        executionId: "exec-2",
        analysisRecords: [{
            assessment: { assessmentId: "a2" },
            finding: {
                findingId: "i2",
                category: "structural",
                targetAssetType: "schema",
                title: "Two locations share one property",
                description: "A singular property is insufficient.",
                evidenceText: "Two locations were supplied.",
                recommendationTitle: "Separate origin and destination",
                recommendationText: "Add separate origin and destination properties.",
                relatedOutcomeIdsJson: '["outcome:status:ambiguous"]',
                affectedPropertyPathsJson: '["origin.value"]',
                disposition: "change",
                priority: "high",
                confidence: 0.85
            },
        }]
    }
];

const aggregated = buildFindingsLayerModel(persistedRows, observedModel);
assert.equal(aggregated.totals.assessmentCount, 2);
assert.equal(aggregated.findings.length, 1, "Same finding signature is clustered into one visual node.");
assert.equal(aggregated.totals.findingCount, 2, "Total finding occurrences remain traceable across executions.");
assert.equal(aggregated.findings[0].count, 2);
assert.equal(aggregated.findingLinks[0].count, 2);
assert.equal(aggregated.findingLinks[0].sourceId, "outcome:status:ambiguous");
assert.equal(aggregated.findings[0].group, "Structural");
console.log("PASS: persisted execution-level findings aggregate into reusable right-layer nodes and links.");

const categoryRows = [{
    executionId: "exec-categories",
    analysisRecords: [
        ...persistedRows[0].analysisRecords,
        {
            assessment: { assessmentId: "a-category" },
            finding: {
                findingId: "i-validation",
                category: "validation",
                targetAssetType: "guidance",
                title: "Clarify validation guidance",
                description: "The validation rule needs clearer guidance.",
                evidenceText: "The output conflicts with the clarification rule.",
                recommendationTitle: "Clarify validation guidance",
                recommendationText: "Make the clarification consistency rule explicit.",
                affectedPropertyPathsJson: "[]",
                relatedOutcomeIdsJson: "[]",
                disposition: "monitor",
                priority: "medium",
                confidence: 0.72
            },
        }
    ]
}];
const categorised = buildFindingsLayerModel(categoryRows, observedModel);
assert.deepEqual(categorised.findings.map(finding => finding.group), ["Structural", "Validation"]);
assert.ok(categorised.findings.every(finding => finding.group !== "Monitor / no change"));
const validationFinding = categorised.findings.find(finding => finding.category === "validation");
assert.equal(validationFinding.targetAssetType, "guidance");
assert.equal(validationFinding.disposition, "monitor");
console.log("PASS: findings are grouped by analytical category while target asset and disposition remain available as finding details.");

console.log("PASS: all findings analysis tests completed.");
