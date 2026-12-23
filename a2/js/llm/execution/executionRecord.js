
/* =========================================
   Execution Record

   Creates an immutable record of an
   individual LLM execution.

   Retains:
   - Unique execution identity
   - Detailed execution lifecycle timestamps
   - Configuration snapshot
   - Interpretation context
   - Transport outcome and timing
   - Complete processed response

   Each execution is independent.
   Replays create new execution records.
========================================= */

import { validateCorpusClass } from "../../assets/questionCorpus.js";


/**
 * Create a detached copy of plain data.
 *
 * @param {*} value
 * @returns {*}
 */
function cloneValue(value) {

    if (value === null || value === undefined) {
        return value;
    }

    return JSON.parse(JSON.stringify(value));

}


/**
 * Recursively freeze an object and its descendants.
 *
 * @param {*} value
 * @returns {*}
 */
function deepFreeze(value) {

    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.freeze(value);

    for (const child of Object.values(value)) {
        deepFreeze(child);
    }

    return value;

}


/**
 * Create an immutable execution record.
 *
 * @param {Object} options
 * @param {Object} options.configuration
 * @param {Object} options.execution
 * @param {Object} options.context
 * @param {Object|null} options.context.batch Optional test-batch identity and position
 * @param {string|null} options.sourceExecutionId
 *
 * @returns {Object} Immutable execution record.
 */
export function createExecutionRecord({
    configuration,
    execution,
    context = {},
    sourceExecutionId = null
}) {

    if (!configuration) {
        throw new Error(
            "Execution record: configuration snapshot not supplied."
        );
    }

    if (!execution) {
        throw new Error(
            "Execution record: execution result not supplied."
        );
    }

    const corpusClass = validateCorpusClass(
        context.corpusClass,
        "Execution record context.corpusClass"
    );

    // Obtain the lifecycle timestamps captured by the application
    // and provider client.

    const executionTimestamps = execution.timestamps ?? {};

    const requestSentAt =
        executionTimestamps.requestSentAt ??
        execution.requestStartedAt ??
        null;

    const responseBodyReceivedAt =
        executionTimestamps.responseBodyReceivedAt ??
        execution.responseReceivedAt ??
        null;


    // Capture the time when this immutable record is created.

    const completedAt = new Date().toISOString();


    // Construct the execution record.

    const record = {

        schemaVersion: 2,

        identity: {
            executionId: crypto.randomUUID(),
            sourceExecutionId
        },

        timestamps: {

            // Retain the original property for compatibility.
            // It represents the time the HTTP request was initiated.

            startedAt: requestSentAt,

            // Individual lifecycle events.

            questionSubmittedAt:
                executionTimestamps.questionSubmittedAt ?? null,

            requestReadyAt:
                executionTimestamps.requestReadyAt ?? null,

            requestSentAt,

            httpResponseReceivedAt:
                executionTimestamps.httpResponseReceivedAt ?? null,

            responseBodyReceivedAt,

            transportFailedAt:
                executionTimestamps.transportFailedAt ?? null,

            completedAt

        },

        context: {
            question: context.question ?? null,
            mode: context.mode ?? null,
            corpusClass,
            questionSource: context.questionSource ?? "interactive",
            questionId: context.questionId ?? null,
            questionSet: context.questionSet
                ? cloneValue(context.questionSet)
                : null,
            testCaseId: context.testCaseId ?? null,
            batch: context.batch
                ? cloneValue(context.batch)
                : null,
            executionSource: context.executionSource ?? "external",
            experiment: context.experiment
                ? cloneValue(context.experiment)
                : null,
            assetReferences: context.assetReferences
                ? cloneValue(context.assetReferences)
                : null,
            referenceContextValues: context.referenceContextValues
                ? cloneValue(context.referenceContextValues)
                : null,
            referenceContextDefinition: context.referenceContextDefinition
                ? cloneValue(context.referenceContextDefinition)
                : null,
            promptComponents: context.promptComponents
                ? cloneValue(context.promptComponents)
                : null
        },

        configuration: cloneValue(configuration),
        
        transport: cloneValue(
            execution.transport ?? null
        ),

        response: cloneValue(
            execution.response ?? null
        )

    };


    return deepFreeze(record);

}
