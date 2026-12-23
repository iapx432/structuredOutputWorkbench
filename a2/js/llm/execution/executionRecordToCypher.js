
/*
 * Converts an executionRecord into a Cypher query.
 *
 * This function does not connect to Neo4j.
 * It only returns the generated Cypher command text.
 */

import { validateCorpusClass } from "../../assets/questionCorpus.js";

function stableStringify(value) {
    if (value === null || typeof value !== "object") {
        return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
        return `[${value.map(item =>
            stableStringify(item === undefined ? null : item)
        ).join(",")}]`;
    }

    const entries = Object.keys(value)
        .filter(key => value[key] !== undefined)
        .sort()
        .map(key =>
            `${JSON.stringify(key)}:${stableStringify(value[key])}`
        );

    return `{${entries.join(",")}}`;
}


async function sha256Hex(value) {
    if (!globalThis.crypto?.subtle) {
        throw new Error("Web Crypto SHA-256 is not available.");
    }

    const bytes = new TextEncoder().encode(value);
    const digest = await globalThis.crypto.subtle.digest(
        "SHA-256",
        bytes
    );

    return Array.from(new Uint8Array(digest))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}


function cypherLiteral(value) {
    if (typeof value === "string") {
        // JSON string escaping is suitable for Cypher string literals.
        return JSON.stringify(value);
    }

    if (typeof value === "boolean") {
        return String(value);
    }

    if (typeof value === "number" && Number.isFinite(value)) {
        return String(value);
    }

    throw new TypeError(
        `Unsupported Cypher property value: ${typeof value}`
    );
}


function cypherMap(properties) {
    const entries = Object.entries(properties)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) =>
            `${key}: ${cypherLiteral(value)}`
        );

    return `{ ${entries.join(", ")} }`;
}


function addNode(lines, variable, label, identity, properties) {
    lines.push(
        `MERGE (${variable}:${label} ${cypherMap(identity)})`
    );

    const propertyEntries = Object.entries(properties)
        .filter(([, value]) => value !== undefined && value !== null);

    if (propertyEntries.length > 0) {
        lines.push(
            `ON CREATE SET ${variable} += ${cypherMap(properties)}`
        );
    }
}


function jsonText(value) {
    return stableStringify(value);
}


function getParsedRequestBody(request) {
    if (request?.body?.parsed) {
        return request.body.parsed;
    }

    const text = request?.body?.text;

    if (typeof text === "string") {
        try {
            return JSON.parse(text);
        } catch {
            return {};
        }
    }

    return {};
}


function getFinalContent(normalised, providerData) {
    const generatedContent = normalised?.generatedContent ?? [];

    const finalMessages = generatedContent
        .filter(item => item.channel === "final")
        .map(item => item.content)
        .filter(value => typeof value === "string");

    if (finalMessages.length > 0) {
        return finalMessages.join("\n");
    }

    return providerData?.message?.content ?? null;
}


function getThinkingContent(normalised, providerData) {
    const generatedContent = normalised?.generatedContent ?? [];

    const thinkingMessages = generatedContent
        .filter(item => item.channel === "thinking")
        .map(item => item.content)
        .filter(value => typeof value === "string");

    if (thinkingMessages.length > 0) {
        return thinkingMessages.join("\n");
    }

    return providerData?.message?.thinking ?? null;
}


function getNormalisedResultJson(finalContent) {
    if (typeof finalContent !== "string") {
        return undefined;
    }

    try {
        return stableStringify(JSON.parse(finalContent));
    } catch {
        return undefined;
    }
}


function valueAsText(value) {
    if (value === null || value === undefined) {
        return undefined;
    }

    return typeof value === "string"
        ? value
        : stableStringify(value);
}


/**
 * Convert an executionRecord into an initial Neo4j Cypher query.
 *
 * @param {Object} executionRecord
 * @returns {Promise<string>} Cypher command text
 */
export async function executionRecordToCypher(executionRecord) {
    if (!executionRecord || typeof executionRecord !== "object") {
        throw new TypeError("An executionRecord object is required.");
    }

    const identity = executionRecord.identity ?? {};
    const timestamps = executionRecord.timestamps ?? {};
    const context = executionRecord.context ?? {};
    const configuration = executionRecord.configuration ?? {};
    const transport = executionRecord.transport ?? {};
    const response = executionRecord.response ?? {};

    const executionId = identity.executionId;
    const question = context.question;

    if (!executionId) {
        throw new Error("executionRecord.identity.executionId is missing.");
    }

    if (typeof question !== "string" || !question.trim()) {
        throw new Error("executionRecord.context.question is missing.");
    }

    const corpusClass = validateCorpusClass(
        context.corpusClass,
        "executionRecord.context.corpusClass"
    );

    const rawRequest = response.raw?.request;
    const rawResponse = response.raw?.response;
    const requestBody = getParsedRequestBody(rawRequest);

    const providerData = response.providerData
        ?? rawResponse?.body?.parsed
        ?? {};

    const normalised = response.normalised ?? {};

    const lines = [];

    // ---------------------------------------------------------
    // TestCase
    // ---------------------------------------------------------

    const testCaseId = context.testCaseId
        ?? `tc_${await sha256Hex(question)}`;

    addNode(
        lines,
        "testCase",
        "TestCase",
        { testCaseId },
        {
            question,
            description: context.description,
            createdAt: context.createdAt
        }
    );

    // ---------------------------------------------------------
    // Execution
    // ---------------------------------------------------------

    const durationMs = Number.isFinite(transport.durationSeconds)
        ? Math.round(transport.durationSeconds * 1000)
        : undefined;

    const executionError =
        normalised.outcome?.error
        ?? response.parseError
        ?? transport.error;

    addNode(
        lines,
        "execution",
        "Execution",
        { executionId },
        {
            startedAt: timestamps.startedAt ?? timestamps.requestSentAt,
            completedAt: timestamps.completedAt,
            durationMs,
            transportSuccess: transport.success,
            httpStatus: rawResponse?.status,
            finishReason:
                providerData.done_reason
                ?? normalised.outcome?.finishReason,
            error: valueAsText(executionError),
            executionSource: context.executionSource ?? "external",
            corpusClass,
            questionSource: context.questionSource ?? "interactive",
            questionId: context.questionId,
            questionSetId: context.questionSet?.id,
            questionSetVersion: context.questionSet?.version,
            experimentId: context.experiment?.id,
            experimentVersion: context.experiment?.version,
            assetReferencesJson: context.assetReferences
                ? jsonText(context.assetReferences)
                : undefined
        }
    );

    // HAS_EXECUTION
    //
    // Sequence number is calculated at insertion time.
    // ON CREATE means re-running the query will not increment it.

    lines.push("WITH testCase, execution");
    lines.push(
        "OPTIONAL MATCH (testCase)-[previous:HAS_EXECUTION]->()"
    );
    lines.push(
        "WITH testCase, execution, count(previous) AS previousCount"
    );
    lines.push(
        "MERGE (testCase)-[hasExecution:HAS_EXECUTION]->(execution)"
    );
    lines.push(
        "ON CREATE SET hasExecution.sequenceNumber = previousCount + 1"
    );

    // ---------------------------------------------------------
    // TestBatch (optional)
    // ---------------------------------------------------------

    // A batch groups repeated executions of the same TestCase.
    // The direct TestCase -> Execution relationship above is retained
    // for backwards compatibility and for queries across all runs.

    const batch = context.batch ?? null;

    if (batch) {
        const batchId = batch.batchId;
        const batchSequenceNumber = batch.sequenceNumber;
        const requestedCount = batch.requestedCount;

        if (typeof batchId !== "string" || !batchId.trim()) {
            throw new Error(
                "executionRecord.context.batch.batchId must be a non-empty string."
            );
        }

        if (
            !Number.isInteger(batchSequenceNumber) ||
            batchSequenceNumber < 1
        ) {
            throw new Error(
                "executionRecord.context.batch.sequenceNumber must be a positive integer."
            );
        }

        if (
            !Number.isInteger(requestedCount) ||
            requestedCount < 1
        ) {
            throw new Error(
                "executionRecord.context.batch.requestedCount must be a positive integer."
            );
        }

        if (batchSequenceNumber > requestedCount) {
            throw new Error(
                "executionRecord.context.batch.sequenceNumber cannot exceed requestedCount."
            );
        }

        addNode(
            lines,
            "testBatch",
            "TestBatch",
            { batchId },
            {
                startedAt: batch.startedAt,
                requestedCount
            }
        );

        // One TestBatch belongs to one TestCase.
        lines.push(
            "MERGE (testCase)-[:HAS_BATCH]->(testBatch)"
        );

        // Sequence number is scoped to this batch.
        // MERGE makes re-importing the same execution idempotent.
        lines.push(
            `MERGE (testBatch)-[:HAS_EXECUTION ` +
            `{ sequenceNumber: ${batchSequenceNumber} }]->(execution)`
        );
    }

    // ---------------------------------------------------------
    // Reference Context (runtime snapshot)
    // ---------------------------------------------------------

    // The resolved context is recorded once per batch, independently of
    // the immutable Execution records. Its prompt block is retained as
    // supplied to the composer, alongside the underlying resolved values.

    let referenceContextVariable = null;
    const referenceContextValues = context.referenceContextValues ?? null;
    const referenceContextPrompt =
        context.promptComponents?.referenceContextContent ?? null;

    if (referenceContextValues || referenceContextPrompt) {
        const referenceContextDefinition =
            context.referenceContextDefinition
            ?? context.assetReferences?.referenceContext
            ?? {};

        const referenceContextSeed = batch?.batchId
            ? { batchId: batch.batchId }
            : {
                definition: referenceContextDefinition,
                values: referenceContextValues,
                promptContent: referenceContextPrompt
            };

        const referenceContextId =
            `reference_context_${await sha256Hex(
                stableStringify(referenceContextSeed)
            )}`;

        const referenceContextHash = await sha256Hex(
            stableStringify({
                definition: referenceContextDefinition,
                values: referenceContextValues,
                promptContent: referenceContextPrompt
            })
        );

        referenceContextVariable = "referenceContext";

        addNode(
            lines,
            referenceContextVariable,
            "ReferenceContext",
            { referenceContextId },
            {
                batchId: batch?.batchId,
                definitionId: referenceContextDefinition.id,
                definitionVersion: referenceContextDefinition.version,
                hash: referenceContextHash,
                valuesJson: referenceContextValues
                    ? jsonText(referenceContextValues)
                    : undefined,
                promptContent: referenceContextPrompt ?? undefined,
                capturedAt: batch?.startedAt
            }
        );

        if (batch) {
            lines.push(
                "MERGE (testBatch)-[:USES_REFERENCE_CONTEXT]->(referenceContext)"
            );
        }
        else {
            lines.push(
                "MERGE (execution)-[:USES_REFERENCE_CONTEXT]->(referenceContext)"
            );
        }
    }

    // ---------------------------------------------------------
    // Model
    // ---------------------------------------------------------

    const provider =
        configuration.provider?.name
        ?? rawRequest?.provider
        ?? response.provider;

    const modelTag =
        configuration.model?.requestedTag
        ?? requestBody.model;

    if (provider && modelTag) {
        addNode(
            lines,
            "model",
            "Model",
            {
                provider,
                modelTag
            },
            {
                resolvedName: configuration.model?.resolvedName,
                digest: configuration.model?.digest,
                modelVersion: configuration.model?.metadata?.version
            }
        );

        lines.push(
            "MERGE (execution)-[:USES_MODEL]->(model)"
        );
    }

    // ---------------------------------------------------------
    // ModelConfig
    // ---------------------------------------------------------

    const parameters = configuration.generation?.parameters ?? {};
    const options = requestBody.options ?? {};

    const contextSize =
        parameters.num_ctx
        ?? options.num_ctx;

    const modelConfigDefinition = {
        parameters,
        options,
        contextSize: contextSize ?? null
    };

    const configId = `cfg_${await sha256Hex(
        stableStringify(modelConfigDefinition)
    )}`;

    addNode(
        lines,
        "modelConfig",
        "ModelConfig",
        { configId },
        {
            parametersJson: jsonText(parameters),
            optionsJson: jsonText(options),
            contextSize
        }
    );

    lines.push(
        "MERGE (execution)-[:USES_CONFIG]->(modelConfig)"
    );

    // ---------------------------------------------------------
    // Schema
    // ---------------------------------------------------------

    const schema = configuration.schema;

    if (schema) {
        const definitionJson = jsonText(schema);
        const schemaHash = await sha256Hex(definitionJson);
        const schemaId = `schema_${schemaHash}`;

        addNode(
            lines,
            "schema",
            "Schema",
            { schemaId },
            {
                name: schema.name,
                version: schema.version,
                hash: schemaHash,
                definitionJson
            }
        );

        lines.push(
            "MERGE (execution)-[:USES_SCHEMA]->(schema)"
        );
    }

    // ---------------------------------------------------------
    // Static Guidance and Effective System Message
    // ---------------------------------------------------------

    // StaticGuidance contains the static portion of the composed system
    // prompt. EffectiveSystemMessage retains the exact message content
    // present in the provider request. ReferenceContext remains a separate
    // per-batch snapshot and contributes to that effective message.

    const promptComponents = context.promptComponents ?? {};
    const staticGuidanceContent = promptComponents.staticGuidanceContent;
    let staticGuidanceVariable = null;

    if (typeof staticGuidanceContent === "string") {
        const sourceAssetNames = ["guidance", "schema"];

        if (["semantics", "schema"].includes(context.mode)) {
            sourceAssetNames.push("semantics", "examples");
        }

        const staticSourceAssets = Object.fromEntries(
            sourceAssetNames
                .filter(name => context.assetReferences?.[name])
                .map(name => {
                    const reference = context.assetReferences[name];
                    return [name, {
                        assetType: reference.assetType,
                        id: reference.id,
                        version: reference.version
                    }];
                })
        );

        const staticGuidanceDefinition = {
            mode: context.mode ?? null,
            content: staticGuidanceContent,
            sourceAssets: staticSourceAssets
        };

        const staticGuidanceId =
            `static_guidance_${await sha256Hex(
                stableStringify(staticGuidanceDefinition)
            )}`;

        const staticGuidanceHash = await sha256Hex(staticGuidanceContent);
        staticGuidanceVariable = "staticGuidance";

        addNode(
            lines,
            staticGuidanceVariable,
            "StaticGuidance",
            { staticGuidanceId },
            {
                mode: context.mode,
                hash: staticGuidanceHash,
                content: staticGuidanceContent,
                sourceAssetsJson: jsonText(staticSourceAssets)
            }
        );

        lines.push(
            "MERGE (execution)-[:USES_STATIC_GUIDANCE]->(staticGuidance)"
        );
    }

    const messages = requestBody.messages ?? [];

    for (let index = 0; index < messages.length; index++) {
        const message = messages[index];

        if (
            !["system", "developer"].includes(message.role)
            || typeof message.content !== "string"
        ) {
            continue;
        }

        if (
            message.role === "system" &&
            typeof staticGuidanceContent === "string" &&
            typeof referenceContextPrompt === "string"
        ) {
            const expectedEffectiveMessage =
                staticGuidanceContent + "\n\n" + referenceContextPrompt;

            if (message.content !== expectedEffectiveMessage) {
                throw new Error(
                    "Prompt provenance mismatch: StaticGuidance and ReferenceContext " +
                    "do not reproduce the exact system message in the provider request."
                );
            }
        }

        const effectiveMessageDefinition = {
            role: message.role,
            content: message.content
        };
        const effectiveMessageHash = await sha256Hex(message.content);
        const effectiveSystemMessageId =
            `effective_system_message_${await sha256Hex(
                stableStringify(effectiveMessageDefinition)
            )}`;
        const variable = `effectiveSystemMessage${index}`;

        addNode(
            lines,
            variable,
            "EffectiveSystemMessage",
            { effectiveSystemMessageId },
            {
                role: message.role,
                sequenceNumber: index + 1,
                mode: context.mode,
                hash: effectiveMessageHash,
                content: message.content
            }
        );

        lines.push(
            `MERGE (execution)-[:USES_EFFECTIVE_SYSTEM_MESSAGE ` +
            `{ role: ${cypherLiteral(message.role)}, ` +
            `sequenceNumber: ${index + 1} }]->(${variable})`
        );

        if (staticGuidanceVariable) {
            lines.push(
                `MERGE (staticGuidance)-[:CONTRIBUTES_TO]->(${variable})`
            );
        }

        if (referenceContextVariable) {
            lines.push(
                `MERGE (referenceContext)-[:CONTRIBUTES_TO]->(${variable})`
            );
        }
    }

    // ---------------------------------------------------------
    // Request
    // ---------------------------------------------------------

    if (rawRequest) {
        const endpoint = rawRequest.endpoint;
        const method = rawRequest.method;
        const headers = rawRequest.headers ?? {};

        const bodyText =
            rawRequest.body?.text
            ?? jsonText(rawRequest.body?.parsed ?? {});

        const headersJson = jsonText(headers);
        const bodyHash = await sha256Hex(bodyText);

        const requestDefinition = {
            provider: rawRequest.provider,
            endpoint,
            method,
            headers,
            bodyHash
        };

        const requestId = `request_${await sha256Hex(
            stableStringify(requestDefinition)
        )}`;

        addNode(
            lines,
            "request",
            "Request",
            { requestId },
            {
                endpoint,
                method,
                headersJson,
                bodyText,
                bodyHash
            }
        );

        lines.push(
            "MERGE (execution)-[:SENT]->(request)"
        );
    }

    // ---------------------------------------------------------
    // Response
    // ---------------------------------------------------------

    if (rawResponse) {
        const status = rawResponse.status;
        const headers = rawResponse.headers ?? {};
        const rawBodyText = rawResponse.body?.text;

        const parsedBody = rawResponse.body?.parsed;

        const finalContent = getFinalContent(
            normalised,
            providerData
        );

        const thinkingContent = getThinkingContent(
            normalised,
            providerData
        );

        const normalisedResultJson =
            getNormalisedResultJson(finalContent);

        const headersJson = jsonText(headers);

        const responseDefinition = {
            status: status ?? null,
            headers,
            rawBodyText: rawBodyText ?? null
        };

        const responseId = `response_${await sha256Hex(
            stableStringify(responseDefinition)
        )}`;

        addNode(
            lines,
            "response",
            "Response",
            { responseId },
            {
                status,
                headersJson,
                rawBodyText,
                parsedBodyJson:
                    parsedBody === undefined
                        ? undefined
                        : jsonText(parsedBody),
                finalContent,
                thinkingContent,
                normalisedResultJson,
                metricsJson: normalised.performance
                    ? jsonText(normalised.performance)
                    : undefined
            }
        );

        lines.push(
            "MERGE (execution)-[:RECEIVED]->(response)"
        );
    }

    // ---------------------------------------------------------
    // Replay relationship
    // ---------------------------------------------------------

    if (
        identity.sourceExecutionId
        && identity.sourceExecutionId !== executionId
    ) {
        lines.push(
            "OPTIONAL MATCH (sourceExecution:Execution " +
            `{ executionId: ${cypherLiteral(identity.sourceExecutionId)} })`
        );

        lines.push(
            "FOREACH (_ IN CASE WHEN sourceExecution IS NULL " +
            "THEN [] ELSE [1] END |"
        );

        lines.push(
            "    MERGE (execution)-[:REPLAY_OF]->(sourceExecution)"
        );

        lines.push(")");
    }

    // ---------------------------------------------------------
    // Return execution identifier
    // ---------------------------------------------------------

    lines.push(
        "RETURN execution.executionId AS executionId"
    );

    return lines.join("\n");
}
