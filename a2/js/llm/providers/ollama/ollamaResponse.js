
/* =========================================
   Ollama Response Processor

   Responsibilities:
   1. Preserve the complete raw request and response.
   2. Extract generated content, including thinking.
   3. Extract token usage and execution timings.
   4. Derive separate thinking and content token counts.
   5. Record HTTP and model execution outcomes.
   6. Calculate derived performance measurements.

   Ollama's original metrics are retained.
   Additional tokenizer measurements are explicitly
   identified as derived measurements.

   This module does not execute HTTP requests
   or render UI elements.
========================================= */


import { resolveOllamaTokenizerConfig } from "./ollamaTokenizerRegistry.js";
import { reconcileOllamaOutputTokenCounts } from "./ollamaTokenizationMetrics.js";


function nanosecondsToSeconds(value) {

    if (typeof value !== "number") {
        return null;
    }

    return value / 1e9;

}


function getResponseHeaders(headers) {

    const result = {};

    for (const [name, value] of headers.entries()) {
        result[name] = value;
    }

    return result;

}


function extractGeneratedContent(data) {

    const message = data.message || {};
    const content = [];


    // Ollama thinking content, when supplied by the model.

    if (
        typeof message.thinking === "string" &&
        message.thinking.length > 0
    ) {

        content.push({

            role: message.role || null,

            channel: "thinking",

            contentType: "text",

            content: message.thinking,

            sourceProperty: "message.thinking"

        });

    }


    // Normal assistant response content.

    if (
        typeof message.content === "string" &&
        message.content.length > 0
    ) {

        content.push({

            role: message.role || null,

            channel: "final",

            contentType: "text",

            content: message.content,

            sourceProperty: "message.content"

        });

    }

    return content;

}


/**
 * Derive separate token counts for the thinking
 * and final response text.
 *
 * Ollama's eval_count remains the authoritative
 * provider-reported output token count.
 *
 * @param {Object} data
 * @param {string|null} modelTag
 * @returns {Promise<Object>}
 */
async function extractTokenization(data, modelTag) {

    const result = {

        status: "not-attempted",

        method: null,

        tokenizer: null,

        error: null

    };


    const tokenizerConfig =
        resolveOllamaTokenizerConfig(modelTag);

    if (!tokenizerConfig) {

        result.status = "skipped";

        result.error =
            `No tokenizer configured for Ollama model tag "${modelTag}".`;

        return result;

    }


    try {

        // Dynamic import means tokenizer loading failure cannot prevent
        // the Ollama response processor from loading. The registry maps
        // exact model tags to their corresponding tokenizer modules.

        const tokenizerModule =
            await import(tokenizerConfig.modulePath);

        const countTokens =
            tokenizerModule[tokenizerConfig.countFunction];

        const tokenizerInfo =
            tokenizerModule[tokenizerConfig.infoExport];

        if (
            typeof countTokens !== "function" ||
            !tokenizerInfo
        ) {
            throw new Error(
                `Tokenizer module contract is incomplete for model "${modelTag}".`
            );
        }


        const thinkingText =
            typeof data.message?.thinking === "string"
                ? data.message.thinking
                : "";

        const contentText =
            typeof data.message?.content === "string"
                ? data.message.content
                : "";


        // Count the two decoded text channels independently.
        // The provider's eval_count remains authoritative for total output.

        const [thinkingTokens, contentTokens] = await Promise.all([
            countTokens(thinkingText),
            countTokens(contentText)
        ]);


        if (
            typeof thinkingTokens !== "number" ||
            typeof contentTokens !== "number"
        ) {
            throw new Error(
                "Tokenizer did not return valid token counts."
            );
        }


        result.status = "complete";

        result.method = "separate-text-encoding";

        result.tokenizer = tokenizerInfo;

        result.thinkingTokens = thinkingTokens;

        result.contentTokens = contentTokens;

        result.derivedOutputTextTokens =
            thinkingTokens + contentTokens;


    }
    catch (error) {

        // Tokenisation is supplementary. Do not fail an otherwise
        // successful response if a tokenizer cannot be loaded or used.

        result.status = "failed";

        result.error = error.message;

    }


    return result;

}



/**
 * Extract provider-reported and derived performance
 * measurements from an Ollama response.
 *
 * @param {Object} data
 * @param {string|null} requestedModel
 * @returns {Promise<Object>}
 */
async function extractPerformance(data, requestedModel) {

    const metrics = {

        tokenUsage: {

            inputTokens: data.prompt_eval_count ?? null,

            cachedInputTokens:
                data.prompt_eval_cached_count ?? null,

            outputTokens: data.eval_count ?? null,

            thinkingTokens: null,

            contentTokens: null,

            derivedOutputTextTokens: null,

            unattributedOutputTokens: null

        },


        timing: {

            load: {

                nanoseconds: data.load_duration ?? null,

                seconds: nanosecondsToSeconds(data.load_duration)

            },

            promptEvaluation: {

                nanoseconds: data.prompt_eval_duration ?? null,

                seconds: nanosecondsToSeconds(
                    data.prompt_eval_duration
                )

            },

            generation: {

                nanoseconds: data.eval_duration ?? null,

                seconds: nanosecondsToSeconds(data.eval_duration)

            },

            totalServer: {

                nanoseconds: data.total_duration ?? null,

                seconds: nanosecondsToSeconds(data.total_duration)

            }

        },


        derived: {

            generationTokensPerSecond: null

        },

        tokenization: null

    };


    // Identify the model returned by Ollama.
    // Fall back to the requested tag if unavailable.

    const modelTag =
        data.model ?? requestedModel ?? null;


    // Derive separate thinking and content token counts.

    const tokenization =
        await extractTokenization(data, modelTag);


    metrics.tokenization = {

        status: tokenization.status,

        method: tokenization.method,

        tokenizer: tokenization.tokenizer,

        error: tokenization.error,

        reconciliationDifference: null

    };


    if (tokenization.status === "complete") {

        metrics.tokenUsage.thinkingTokens =
            tokenization.thinkingTokens;

        metrics.tokenUsage.contentTokens =
            tokenization.contentTokens;

        metrics.tokenUsage.derivedOutputTextTokens =
            tokenization.derivedOutputTextTokens;

        const reconciliation = reconcileOllamaOutputTokenCounts(
            metrics.tokenUsage.outputTokens,
            tokenization.thinkingTokens,
            tokenization.contentTokens
        );

        metrics.tokenUsage.derivedOutputTextTokens =
            reconciliation.derivedOutputTextTokens;

        metrics.tokenUsage.unattributedOutputTokens =
            reconciliation.unattributedOutputTokens;

        metrics.tokenization.reconciliationDifference =
            reconciliation.reconciliationDifference;

        metrics.tokenization.status = reconciliation.status;

    }


    // Calculate generation throughput using
    // Ollama's own output token count.

    const generationDuration =
        metrics.timing.generation.seconds;

    const outputTokens =
        metrics.tokenUsage.outputTokens;


    if (
        generationDuration > 0 &&
        typeof outputTokens === "number"
    ) {

        metrics.derived.generationTokensPerSecond =
            outputTokens / generationDuration;

    }


    return metrics;

}


/**
 * Process the complete Ollama HTTP exchange.
 *
 * @param {Object} options
 * @returns {Promise<Object>}
 */
export async function processOllamaResponse({

    request,
    httpResponse,
    responseText,
    receivedAt = new Date().toISOString()

}) {

    let responseData = null;
    let parseError = null;


    // Parse the response body while retaining its original text.

    try {

        responseData = JSON.parse(responseText);

    }
    catch (error) {

        parseError = error.message;

    }


    // Capture the raw request and response.

    const raw = {

        request: {

            provider: "ollama",

            endpoint: request.url,

            method: request.method,

            headers: { ...request.headers },

            body: {

                text: request.requestBodyText,

                parsed: request.requestBody

            }

        },

        response: {

            status: httpResponse.status,

            statusText: httpResponse.statusText,

            ok: httpResponse.ok,

            receivedAt,

            headers: getResponseHeaders(httpResponse.headers),

            body: {

                text: responseText,

                parsed: responseData

            }

        }

    };


    // Extract provider-independent information where available.

    const normalised = {

        identity: {

            provider: "ollama",

            model: responseData?.model ?? request.model,

            executionTimestamp: receivedAt

        },

        generatedContent: responseData
            ? extractGeneratedContent(responseData)
            : [],

        performance: responseData
            ? await extractPerformance(
                responseData,
                request.model
            )
            : null,

        outcome: {

            httpSuccess: httpResponse.ok,

            completed: responseData?.done ?? null,

            finishReason: responseData?.done_reason ?? null,

            error: responseData?.error ?? parseError

        }

    };


    return {

        provider: "ollama",

        raw,

        normalised,

        providerData: responseData,

        parseError

    };

}
