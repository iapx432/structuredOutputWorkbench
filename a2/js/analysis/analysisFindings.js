/* =========================================
   LLM-generated interpretation findings

   Builds a per-execution analysis request, validates
   its structured result, and aggregates persisted
   findings for the Sankey's right-hand layer.

   This module has no DOM, Neo4j or network dependency.
========================================= */

export const ANALYSIS_VERSION = 1;
export const ANALYSIS_PROMPT_VERSION = 1;
export const FINDINGS_ANALYSIS_THINKING_MODE = "disabled";

export const FINDING_CATEGORIES = Object.freeze([
    "property_type",
    "semantic",
    "interpretive",
    "structural",
    "relationship",
    "representation",
    "ontological",
    "validation",
    "guidance_gap",
    "other"
]);

export const TARGET_ASSET_TYPES = Object.freeze([
    "schema",
    "semantics",
    "guidance",
    "ontology",
    "examples",
    "model_configuration",
    "multiple",
    "unknown",
    "none"
]);

export const FINDING_DISPOSITIONS = Object.freeze([
    "change",
    "monitor",
    "no_change"
]);

export const FINDING_PRIORITIES = Object.freeze(["low", "medium", "high"]);

/**
 * Select how many pending executions the findings workflow should process.
 * The UI defaults to one execution so a new analysis-request configuration
 * can be verified before the user starts a larger batch.
 */
export function selectFindingsAnalysisBatch(candidates, runScope = "one") {
    if (!Array.isArray(candidates)) {
        throw new TypeError("Findings analysis candidates must be an array.");
    }
    if (runScope === "all") return [...candidates];
    if (runScope === "one") return candidates.slice(0, 1);
    throw new Error(`Unsupported findings analysis run scope: ${runScope}`);
}

export const FINDINGS_JSON_SCHEMA = Object.freeze({
    type: "object",
    properties: {
        overallJudgement: {
            type: "string",
            enum: ["improvement_opportunity", "no_clear_issue", "insufficient_evidence"]
        },
        summary: { type: "string" },
        findings: {
            type: "array",
            maxItems: 5,
            items: {
                type: "object",
                properties: {
                    category: { type: "string", enum: FINDING_CATEGORIES },
                    targetAssetType: { type: "string", enum: TARGET_ASSET_TYPES },
                    disposition: { type: "string", enum: FINDING_DISPOSITIONS },
                    priority: { type: "string", enum: FINDING_PRIORITIES },
                    title: { type: "string" },
                    description: { type: "string" },
                    evidence: { type: "string" },
                    recommendationTitle: { type: "string" },
                    recommendation: { type: "string" },
                    confidence: { type: "number", minimum: 0, maximum: 1 },
                    affectedPropertyPaths: {
                        type: "array",
                        items: { type: "string" }
                    },
                    relatedOutcomeIds: {
                        type: "array",
                        items: { type: "string" }
                    }
                },
                required: [
                    "category",
                    "targetAssetType",
                    "disposition",
                    "priority",
                    "title",
                    "description",
                    "evidence",
                    "recommendationTitle",
                    "recommendation",
                    "confidence",
                    "affectedPropertyPaths",
                    "relatedOutcomeIds"
                ],
                additionalProperties: false
            }
        }
    },
    required: ["overallJudgement", "summary", "findings"],
    additionalProperties: false
});

const SYSTEM_INSTRUCTIONS = `You are analysing one saved execution from a structured interpretation application.

Your purpose is to identify evidence-supported interpretation difficulties and proportionate opportunities to improve the interpretation framework. The framework may include schema, semantics, guidance, examples, ontology/domain concepts, or model configuration.

Treat the supplied thinking trace as observable text produced by the model, not as complete or authoritative access to its internal cognition. Do not claim more than the supplied evidence supports. If no thinking trace is supplied, analyse only the question, framework prompt, output and validation evidence; do not describe unseen deliberation.

Keep two classifications separate:
- category: the nature of the difficulty (for example semantic, interpretive, structural, relationship, representation or ontological).
- targetAssetType: the framework asset that could reasonably be changed (schema, semantics, guidance, ontology, examples or model_configuration). These are not interchangeable.

Only report concrete findings. Do not invent missing property paths or outcome identifiers. affectedPropertyPaths must use exact paths from the supplied property catalogue. relatedOutcomeIds must use exact IDs from the supplied observed-outcome catalogue, and should only be included when that outcome is genuinely relevant to the finding. An empty array is preferable to an invented association.

For each finding, provide a concise title, an evidence-based description, and a short verbatim evidence excerpt where available. Use the supplied active asset references to identify which framework assets actually contributed to this execution. For an existing-asset change, target an asset that was active. You may recommend introducing a new asset role when the evidence indicates that the missing capability itself is the problem; describe it explicitly as a new asset rather than implying it was already present. The original execution model and model configuration are supplied separately from the model performing this analysis. A recommendation should be specific enough to guide an engineering change, but must not silently redesign the domain model. Use disposition 'monitor' when evidence is suggestive but not strong enough to justify a change, and 'no_change' when no intervention is indicated. It is acceptable to return no findings.

Do not treat every unusual output, inferred value or validation occurrence as a defect. Distinguish acceptable uncertainty from avoidable ambiguity. Do not claim causation from association alone.

Return only the JSON object required by the supplied response schema.`;

const MAX_THINKING_CHARS = 12000;
const MAX_SYSTEM_MESSAGE_CHARS = 10000;

function parseJson(value, label) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "object") return value;
    if (typeof value !== "string") throw new TypeError(`${label} must be JSON text or an object.`);
    try {
        return JSON.parse(value);
    }
    catch (error) {
        throw new Error(`${label} is not valid JSON: ${error.message}`);
    }
}

function compactText(value, maximumCharacters) {
    if (typeof value !== "string") return { text: "", truncated: false };
    if (value.length <= maximumCharacters) return { text: value, truncated: false };

    const headLength = Math.floor(maximumCharacters * 0.7);
    const tailLength = maximumCharacters - headLength;
    return {
        text: `${value.slice(0, headLength)}\n\n[... middle of source text omitted for analysis context ...]\n\n${value.slice(-tailLength)}`,
        truncated: true
    };
}

function uniqueKnown(values, allowedValues) {
    if (!Array.isArray(values)) return [];
    const allowed = new Set(allowedValues);
    return [...new Set(values.filter(value => typeof value === "string" && allowed.has(value)))];
}

function safeSlug(value) {
    return String(value ?? "unknown")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "unknown";
}

function stableHash(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index++) {
        hash ^= value.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
}

function getModelConfigIdentity(modelConfig) {
    if (!modelConfig?.model?.provider || !modelConfig?.model?.tag) {
        throw new Error("Analysis requires a model configuration with provider and model tag.");
    }
    return {
        provider: modelConfig.model.provider,
        tag: modelConfig.model.tag,
        id: modelConfig.id ?? "unversioned-model-config",
        version: Number.isSafeInteger(modelConfig.version) ? modelConfig.version : 0
    };
}

/**
 * Build the provider-neutral request for analysing one saved execution.
 * The observed model should be built from that execution alone so the
 * outcome identifiers refer only to outcomes actually present in it.
 */
export function buildFindingsAnalysisRequest({
    executionRow,
    schemaDefinition,
    observedModel,
    modelConfig
}) {
    if (!executionRow || typeof executionRow !== "object") {
        throw new TypeError("A saved execution row is required.");
    }
    if (!executionRow.executionId) {
        throw new Error("The saved execution is missing executionId.");
    }
    if (!observedModel || !Array.isArray(observedModel.leaves) || !Array.isArray(observedModel.middleNodes)) {
        throw new TypeError("A per-execution observed outcome model is required.");
    }

    const modelIdentity = getModelConfigIdentity(modelConfig);
    // Findings analysis is a secondary classification/extraction task over
    // evidence that already includes the original execution's thinking trace.
    // Do not spend this request's generation budget producing a second trace.
    // Clone the profile so the active experiment/model asset is not mutated.
    const findingsModelConfig = modelIdentity.provider === "ollama"
        ? {
            ...modelConfig,
            providerRequest: {
                ...(modelConfig.providerRequest ?? {}),
                think: false
            }
        }
        : modelConfig;
    const schema = parseJson(schemaDefinition, "Schema definition");
    if (!schema || typeof schema !== "object") throw new Error("A schema definition is required.");

    const thinking = compactText(executionRow.thinkingContent ?? "", MAX_THINKING_CHARS);
    const systemMessage = compactText(
        executionRow.systemMessageContent ?? "",
        MAX_SYSTEM_MESSAGE_CHARS
    );

    const finalOutput = executionRow.finalContent ?? "";
    const normalisedResult = parseJson(executionRow.normalisedResultJson, "Normalised result");
    const executionAssetReferences = parseJson(executionRow.assetReferencesJson, "Execution asset references") ?? {};
    const staticSourceAssetReferences = parseJson(executionRow.staticSourceAssetsJson, "Static guidance source assets") ?? {};
    const executionModel = {
        provider: executionRow.executionModelProvider ?? null,
        modelTag: executionRow.executionModelTag ?? null,
        resolvedName: executionRow.executionModelResolvedName ?? null,
        digest: executionRow.executionModelDigest ?? null,
        modelVersion: executionRow.executionModelVersion ?? null,
        configId: executionRow.executionModelConfigId ?? null,
        parameters: parseJson(executionRow.executionModelParametersJson, "Execution model parameters"),
        options: parseJson(executionRow.executionModelOptionsJson, "Execution model options"),
        contextSize: executionRow.executionModelContextSize ?? null
    };
    const responseMetrics = parseJson(executionRow.metricsJson, "Execution response metrics");

    const analysisInput = {
        execution: {
            executionId: executionRow.executionId,
            mode: executionRow.mode ?? "unknown",
            question: executionRow.question ?? "",
            thinkingTrace: thinking.text,
            thinkingTraceTruncated: thinking.truncated,
            finalOutput,
            normalisedResult,
            validationFindings: executionRow.validationFindings ?? [],
            assetReferences: executionAssetReferences,
            model: executionModel,
            responseMetrics
        },
        interpretationFramework: {
            exactSystemMessage: systemMessage.text,
            systemMessageTruncated: systemMessage.truncated,
            activeStaticSourceAssets: staticSourceAssetReferences,
            schema
        },
        propertyCatalogue: observedModel.leaves.map(leaf => ({
            propertyPath: leaf.propertyPath,
            type: leaf.typeLabel,
            description: leaf.description
        })),
        observedOutcomeCatalogue: observedModel.middleNodes.map(node => ({
            id: node.id,
            group: node.group,
            label: node.label,
            count: node.count
        })),
        observedPropertyOutcomeLinks: observedModel.links.map(link => ({
            propertyId: link.sourceId,
            outcomeId: link.targetId,
            count: link.count
        }))
    };

    return {
        provider: modelIdentity.provider,
        model: modelIdentity.tag,
        mode: "analysis",
        modelConfig: findingsModelConfig,
        messages: [
            { role: "system", content: SYSTEM_INSTRUCTIONS },
            { role: "user", content: JSON.stringify(analysisInput, null, 2) }
        ],
        jsonSchema: FINDINGS_JSON_SCHEMA,
        analysisMetadata: {
            analysisVersion: ANALYSIS_VERSION,
            promptVersion: ANALYSIS_PROMPT_VERSION,
            modelIdentity,
            thinkingMode: modelIdentity.provider === "ollama"
                ? FINDINGS_ANALYSIS_THINKING_MODE
                : "provider_default",
            thinkingTruncated: thinking.truncated,
            systemMessageTruncated: systemMessage.truncated
        }
    };
}

/** Extract the assistant's final text from the provider-neutral response. */
export function extractFinalResponseText(execution) {
    const generatedContent = execution?.response?.normalised?.generatedContent ?? [];
    const finalItem = generatedContent.find(item =>
        item.channel === "final" && item.contentType === "text" && typeof item.content === "string"
    );
    return finalItem?.content ?? execution?.response?.providerData?.message?.content ?? "";
}

/** Validate and constrain LLM references to the exact per-execution catalogues. */
export function validateFindingsPayload(payload, observedModel) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new TypeError("Findings response must be a JSON object.");
    }

    const judgements = new Set([
        "improvement_opportunity",
        "no_clear_issue",
        "insufficient_evidence"
    ]);
    if (!judgements.has(payload.overallJudgement)) {
        throw new Error(`Unsupported overall judgement: ${payload.overallJudgement}`);
    }
    if (typeof payload.summary !== "string") {
        throw new Error("Findings response is missing its summary.");
    }
    if (!Array.isArray(payload.findings) || payload.findings.length > 5) {
        throw new Error("Findings response must contain an array of no more than five findings.");
    }

    const propertyPaths = observedModel.leaves.map(leaf => leaf.propertyPath);
    const outcomeIds = observedModel.middleNodes.map(node => node.id);

    const findings = payload.findings.map((finding, index) => {
        if (!finding || typeof finding !== "object") {
            throw new Error(`Finding ${index + 1} must be an object.`);
        }
        if (!FINDING_CATEGORIES.includes(finding.category)) {
            throw new Error(`Finding ${index + 1} has an unsupported category.`);
        }
        if (!TARGET_ASSET_TYPES.includes(finding.targetAssetType)) {
            throw new Error(`Finding ${index + 1} has an unsupported targetAssetType.`);
        }
        if (!FINDING_DISPOSITIONS.includes(finding.disposition)) {
            throw new Error(`Finding ${index + 1} has an unsupported disposition.`);
        }
        if (!FINDING_PRIORITIES.includes(finding.priority)) {
            throw new Error(`Finding ${index + 1} has an unsupported priority.`);
        }
        for (const field of ["title", "description", "evidence", "recommendationTitle", "recommendation"]) {
            if (typeof finding[field] !== "string") {
                throw new Error(`Finding ${index + 1} is missing string field '${field}'.`);
            }
        }
        if (!Number.isFinite(finding.confidence) || finding.confidence < 0 || finding.confidence > 1) {
            throw new Error(`Finding ${index + 1} confidence must be between 0 and 1.`);
        }
        if (!Array.isArray(finding.affectedPropertyPaths) || !Array.isArray(finding.relatedOutcomeIds)) {
            throw new Error(`Finding ${index + 1} must contain property and outcome reference arrays.`);
        }

        const affectedPropertyPaths = uniqueKnown(finding.affectedPropertyPaths, propertyPaths);
        const relatedOutcomeIds = uniqueKnown(finding.relatedOutcomeIds, outcomeIds);
        const recommendationRequired = finding.disposition === "change";

        if (recommendationRequired && !finding.recommendation.trim()) {
            throw new Error(`Finding ${index + 1} requires a recommendation when disposition is 'change'.`);
        }

        return {
            category: finding.category,
            targetAssetType: finding.targetAssetType,
            disposition: finding.disposition,
            priority: finding.priority,
            title: finding.title.trim(),
            description: finding.description.trim(),
            evidence: finding.evidence.trim(),
            recommendationTitle: finding.recommendationTitle.trim(),
            recommendation: finding.recommendation.trim(),
            confidence: finding.confidence,
            affectedPropertyPaths,
            relatedOutcomeIds
        };
    });

    return {
        overallJudgement: payload.overallJudgement,
        summary: payload.summary.trim(),
        findings
    };
}

/** A machine-readable parse failure so the controller can recover selectively. */
export class FindingsResponseParseError extends Error {
    constructor(message, details = {}, code = "INVALID_FINDINGS_JSON") {
        super(message);
        this.name = "FindingsResponseParseError";
        this.code = code;
        this.details = details;
    }
}

/**
 * Build a single recovery attempt without mutating the original request.
 * The original evidence and JSON Schema remain unchanged; only a concise
 * regeneration instruction is appended to the conversation.
 */
export function buildFindingsJsonRecoveryRequest(composedRequest, parseError = null) {
    if (!composedRequest || !Array.isArray(composedRequest.messages)) {
        throw new TypeError("A composed findings request with messages is required.");
    }

    const finishReason = parseError?.details?.finishReason ?? null;
    const recoveryReason = parseError?.code === "MISSING_FINAL_CONTENT"
        ? "missing_final_content"
        : "invalid_json";
    const modelConfig = composedRequest.modelConfig
        ? { ...composedRequest.modelConfig }
        : composedRequest.modelConfig;

    // An empty final answer can occur when the model spends its generation
    // allowance in a separate thinking field. Give the one recovery attempt
    // a known, usable output allowance rather than repeating the default.
    if ((finishReason === "length" || recoveryReason === "missing_final_content") && modelConfig) {
        const parameters = { ...(modelConfig.parameters ?? {}) };
        const currentLimit = Number.isSafeInteger(parameters.num_predict) && parameters.num_predict > 0
            ? parameters.num_predict
            : 0;
        parameters.num_predict = Math.max(currentLimit, 2048);
        modelConfig.parameters = parameters;
    }

    const recoveryInstruction = recoveryReason === "missing_final_content"
        ? [
            "Your previous response contained no final response content.",
            "Re-read the original execution evidence and generate the complete response now.",
            "Put the requested JSON object in your final answer, not only in a thinking or reasoning field.",
            "Return exactly one JSON object matching the JSON Schema supplied with this request.",
            "Do not use Markdown fences or add commentary.",
            "Keep text fields concise and ensure quotation marks, backslashes and line breaks inside strings are correctly escaped.",
            "If the evidence does not support a finding, return an empty findings array."
        ].join(" ")
        : [
            "Your previous response could not be parsed as valid JSON.",
            "Re-read the original execution evidence and generate a complete response from scratch.",
            "Return exactly one JSON object matching the JSON Schema supplied with this request.",
            "Do not use Markdown fences or add commentary.",
            "Keep text fields concise and ensure quotation marks, backslashes and line breaks inside strings are correctly escaped.",
            "If the evidence does not support a finding, return an empty findings array."
        ].join(" ");

    return {
        ...composedRequest,
        ...(modelConfig ? { modelConfig } : {}),
        messages: [
            ...composedRequest.messages,
            { role: "user", content: recoveryInstruction }
        ],
        analysisMetadata: {
            ...(composedRequest.analysisMetadata ?? {}),
            recoveryAttempt: 1,
            recoveryReason,
            recoveryFinishReason: finishReason,
            recoveryOutputTokens: parseError?.details?.outputTokens ?? null,
            recoveryResponseLength: parseError?.details?.responseLength ?? null,
            recoveryThinkingLength: parseError?.details?.thinkingLength ?? null,
            recoveryMessageFields: parseError?.details?.messageFields ?? null,
            recoveryNumPredict: modelConfig?.parameters?.num_predict ?? null
        }
    };
}

/** Parse and validate the final JSON returned by the analysis model. */
export function parseFindingsResponse(execution, observedModel) {
    const responseText = extractFinalResponseText(execution);
    if (!responseText.trim()) {
        const rawMessage = execution?.response?.raw?.response?.body?.parsed?.message ??
            execution?.response?.providerData?.message ?? {};
        const generatedContent = execution?.response?.normalised?.generatedContent ?? [];
        const thinkingText = generatedContent.find(item =>
            item.channel === "thinking" && typeof item.content === "string"
        )?.content ?? (typeof rawMessage.thinking === "string" ? rawMessage.thinking : "");
        const outcome = execution?.response?.normalised?.outcome ?? {};
        const performance = execution?.response?.normalised?.performance ?? {};
        const details = {
            responseLength: 0,
            finishReason: outcome.finishReason ?? null,
            completed: outcome.completed ?? null,
            outputTokens: performance.tokenUsage?.outputTokens ?? null,
            thinkingLength: thinkingText.length,
            thinkingPresent: thinkingText.length > 0,
            messageFields: Object.keys(rawMessage),
            providerError: outcome.error ?? null
        };
        const metadata = [
            details.finishReason ? `finish reason '${details.finishReason}'` : null,
            details.outputTokens === null ? null : `${details.outputTokens} output tokens`,
            details.thinkingPresent ? `${details.thinkingLength} thinking characters but no final content` : "no thinking content either",
            details.completed === false ? "Ollama marked the response incomplete" : null
        ].filter(Boolean).join(", ");

        throw new FindingsResponseParseError(
            `The findings model returned no final response content${metadata ? ` (${metadata})` : ""}.`,
            details,
            "MISSING_FINAL_CONTENT"
        );
    }

    let payload;
    try {
        payload = JSON.parse(responseText);
    }
    catch (error) {
        const positionMatch = String(error.message).match(/position (\d+)/i);
        const position = positionMatch ? Number(positionMatch[1]) : null;
        const excerptStart = position === null ? 0 : Math.max(0, position - 70);
        const excerptEnd = position === null
            ? Math.min(responseText.length, 140)
            : Math.min(responseText.length, position + 70);
        const performance = execution?.response?.normalised?.performance;
        const outcome = execution?.response?.normalised?.outcome;
        const details = {
            responseLength: responseText.length,
            finishReason: outcome?.finishReason ?? null,
            outputTokens: performance?.tokenUsage?.outputTokens ?? null,
            position,
            excerpt: responseText.slice(excerptStart, excerptEnd)
        };
        const metadata = [
            `${details.responseLength} characters`,
            details.outputTokens === null ? null : `${details.outputTokens} output tokens`,
            details.finishReason ? `finish reason '${details.finishReason}'` : null
        ].filter(Boolean).join(", ");

        throw new FindingsResponseParseError(
            `The findings model did not return valid JSON: ${error.message}${metadata ? ` (${metadata})` : ""}.`,
            details
        );
    }

    return validateFindingsPayload(payload, observedModel);
}

/** Create the immutable, execution-specific assessment to persist. */
export function createFindingsAssessment({
    executionRow,
    findingsPayload,
    analysisExecution,
    modelConfig,
    requestMetadata = {},
    assessedAt = new Date().toISOString()
}) {
    const modelIdentity = getModelConfigIdentity(modelConfig);
    const safeExecutionId = safeSlug(executionRow.executionId);
    const safeProfileId = safeSlug(`${modelIdentity.provider}-${modelIdentity.tag}-${modelIdentity.id}-v${modelIdentity.version}`);
    const assessmentId = `analysis_${safeExecutionId}_${stableHash(executionRow.executionId)}_v${ANALYSIS_VERSION}_p${ANALYSIS_PROMPT_VERSION}_${safeProfileId}_${stableHash(JSON.stringify(modelIdentity))}`;
    const requestText = analysisExecution?.request?.requestBodyText ?? null;
    const rawResponseText = analysisExecution?.response?.raw?.response?.body?.text ?? null;
    const analysisMetrics = analysisExecution?.response?.normalised?.performance ?? null;
    const analysisThinking = (analysisExecution?.response?.normalised?.generatedContent ?? [])
        .filter(item => item.channel === "thinking" && typeof item.content === "string")
        .map(item => item.content)
        .join("\n");

    const findings = findingsPayload.findings.map((finding, index) => {
        const findingId = `${assessmentId}:finding:${index + 1}`;

        return {
            findingId,
            category: finding.category,
            subcategory: finding.category,
            targetAssetType: finding.targetAssetType,
            title: finding.title,
            description: finding.description,
            evidenceText: finding.evidence,
            recommendationTitle: finding.recommendationTitle,
            recommendationText: finding.recommendation,
            affectedPropertyPaths: finding.affectedPropertyPaths,
            relatedOutcomeIds: finding.relatedOutcomeIds,
            disposition: finding.disposition,
            priority: finding.priority,
            confidence: finding.confidence
        };
    });

    return {
        executionId: executionRow.executionId,
        assessmentId,
        assessmentVersion: 1,
        analysisVersion: ANALYSIS_VERSION,
        promptVersion: ANALYSIS_PROMPT_VERSION,
        assessedAt,
        analysisModelProvider: modelIdentity.provider,
        analysisModelTag: modelIdentity.tag,
        analysisModelConfigId: modelIdentity.id,
        analysisModelConfigVersion: modelIdentity.version,
        analysisModelConfigJson: JSON.stringify(modelConfig),
        analysisThinkingMode: requestMetadata.thinkingMode ?? "provider_default",
        overallJudgement: findingsPayload.overallJudgement,
        rationale: findingsPayload.summary,
        findingCount: findings.length,
        analysisRequestText: requestText,
        analysisResponseText: rawResponseText,
        analysisThinkingContent: analysisThinking || null,
        thinkingTruncated: requestMetadata.thinkingTruncated === true,
        systemMessageTruncated: requestMetadata.systemMessageTruncated === true,
        responseRecoveryAttempt: requestMetadata.recoveryAttempt ?? 0,
        responseRecoveryReason: requestMetadata.recoveryReason ?? null,
        analysisMetricsJson: analysisMetrics ? JSON.stringify(analysisMetrics) : null,
        findings
    };
}

function normalizeKeyPart(value) {
    return String(value ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

export const FINDING_CATEGORY_LABELS = Object.freeze({
    interpretive: "Interpretive",
    semantic: "Semantic",
    structural: "Structural",
    relationship: "Relationship",
    representation: "Representation",
    ontological: "Ontological",
    validation: "Validation",
    property_type: "Property type",
    guidance_gap: "Guidance gap",
    other: "Other"
});

export const FINDING_CATEGORY_ORDER = Object.freeze([
    "interpretive",
    "semantic",
    "structural",
    "relationship",
    "representation",
    "ontological",
    "validation",
    "property_type",
    "guidance_gap",
    "other"
]);

const ASSET_TYPE_LABELS = Object.freeze({
    schema: "Schema",
    semantics: "Semantics",
    guidance: "Guidance",
    ontology: "Ontology",
    examples: "Examples",
    model_configuration: "Model configuration",
    multiple: "Multiple assets",
    unknown: "Target unknown",
    none: "No asset change"
});

function getFindingCategoryLabel(category) {
    return FINDING_CATEGORY_LABELS[category] ?? FINDING_CATEGORY_LABELS.other;
}

function getAssetTypeLabel(assetType) {
    return ASSET_TYPE_LABELS[assetType] ?? ASSET_TYPE_LABELS.unknown;
}

/** Aggregate persisted per-execution findings into the Sankey right layer. */
export function buildFindingsLayerModel(executionRows, observedModel) {
    if (!Array.isArray(executionRows)) throw new TypeError("Execution rows must be an array.");
    if (!observedModel || !Array.isArray(observedModel.middleNodes)) {
        throw new TypeError("The observed outcome model is required.");
    }

    const validOutcomeIds = new Set(observedModel.middleNodes.map(node => node.id));
    const findingsByKey = new Map();
    const linksByKey = new Map();

    for (const row of executionRows) {
        const records = Array.isArray(row.analysisRecords) ? row.analysisRecords : [];
        const seenForExecution = new Set();
        const seenLinksForExecution = new Set();

        for (const record of records) {
            const finding = record?.finding;
            if (!finding || typeof finding !== "object") continue;

            const disposition = finding.disposition ?? "monitor";
            const targetAssetType = finding.targetAssetType ?? "unknown";
            const category = FINDING_CATEGORIES.includes(finding.category) ? finding.category : "other";
            const group = getFindingCategoryLabel(category);
            const label = finding.recommendationTitle || finding.title || "Unlabelled finding";
            // Category determines the enclosing group. Keep asset target and
            // disposition in the aggregation key so unlike interventions are
            // not merged merely because their category and title match.
            const key = [category, targetAssetType, disposition, normalizeKeyPart(label)].join("|");
            const findingId = `finding:${stableHash(key)}`;

            if (!seenForExecution.has(key)) {
                seenForExecution.add(key);
                const node = findingsByKey.get(findingId) ?? {
                    id: findingId,
                    group,
                    category,
                    targetAssetType,
                    disposition,
                    label,
                    count: 0,
                    detail: "",
                    instances: []
                };
                node.count++;
                node.instances.push({
                    executionId: row.executionId ?? null,
                    assessmentId: record.assessment?.assessmentId ?? null,
                    findingId: finding.findingId ?? null,
                    findingTitle: finding.title ?? "",
                    description: finding.description ?? "",
                    evidenceText: finding.evidenceText ?? "",
                    recommendation: finding.recommendationText ?? "",
                    priority: finding.priority ?? "medium",
                    confidence: finding.confidence ?? null,
                    targetAssetType,
                    disposition,
                    affectedPropertyPaths: parseJson(finding.affectedPropertyPathsJson, "Affected property paths")
                        ?? finding.affectedPropertyPaths ?? [],
                    relatedOutcomeIds: parseJson(finding.relatedOutcomeIdsJson, "Related outcome IDs")
                        ?? finding.relatedOutcomeIds ?? []
                });
                node.detail = `${node.count} execution-level finding(s) · ${group} · ${getAssetTypeLabel(targetAssetType)} · ${disposition}`;
                findingsByKey.set(findingId, node);
            }

            const outcomeIds = parseJson(finding.relatedOutcomeIdsJson, "Related outcome IDs")
                ?? finding.relatedOutcomeIds ?? [];
            for (const outcomeId of uniqueKnown(outcomeIds, [...validOutcomeIds])) {
                const linkKey = `${outcomeId}->${findingId}`;
                if (seenLinksForExecution.has(linkKey)) continue;
                seenLinksForExecution.add(linkKey);
                const link = linksByKey.get(linkKey) ?? {
                    id: linkKey,
                    sourceId: outcomeId,
                    targetId: findingId,
                    count: 0,
                    group,
                    category,
                    targetAssetType
                };
                link.count++;
                linksByKey.set(linkKey, link);
            }
        }
    }

    return {
        findings: [...findingsByKey.values()].sort((a, b) =>
            FINDING_CATEGORY_ORDER.indexOf(a.category) - FINDING_CATEGORY_ORDER.indexOf(b.category) ||
            a.label.localeCompare(b.label) ||
            a.targetAssetType.localeCompare(b.targetAssetType) ||
            a.disposition.localeCompare(b.disposition)
        ),
        findingLinks: [...linksByKey.values()].sort((a, b) =>
            a.sourceId.localeCompare(b.sourceId) || a.targetId.localeCompare(b.targetId)
        ),
        totals: {
            assessmentCount: new Set(executionRows.flatMap(row =>
                (row.analysisRecords ?? []).map(record => record?.assessment?.assessmentId).filter(Boolean)
            )).size,
            findingCount: [...findingsByKey.values()].reduce((sum, finding) => sum + finding.count, 0)
        }
    };
}

