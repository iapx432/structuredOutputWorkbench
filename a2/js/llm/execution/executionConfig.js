/* =========================================
   Execution Configuration

   Captures a provider-independent snapshot
   of the configuration used for an LLM
   execution.

   Retains:
   - Provider identity and endpoint
   - Requested model tag
   - Resolved model identity, when available
   - Model definition and defaults, when available
   - Generation parameters
   - Exact request details

   The snapshot is independent of subsequent
   changes to the application's configuration.
========================================= */


/**
 * Create a detached copy of plain configuration data.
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
 * This prevents accidental modification of an
 * execution's configuration snapshot.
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
 * Capture the configuration used for an execution.
 *
 * @param {Object} options
 * @param {Object} options.request
 * @param {Object|null} options.modelMetadata
 * @param {Object|null} options.providerMetadata
 *
 * @returns {Object} Immutable configuration snapshot.
 */
export function createExecutionConfig({
    request,
    modelMetadata = null,
    providerMetadata = null
}) {

    if (!request) {
        throw new Error(
            "Execution configuration: request not supplied."
        );
    }

    const requestBody = request.requestBody ?? {};

    const model = {
        requestedTag: request.model ?? requestBody.model ?? null,
        resolvedName: modelMetadata?.name ?? null,
        digest: modelMetadata?.digest ?? null,
        details: cloneValue(modelMetadata?.details ?? null),
        definition: cloneValue(modelMetadata?.definition ?? null)
    };

    const provider = {
        id: request.provider ?? null,
        endpoint: request.url ?? null,
        version: providerMetadata?.version ?? null,
        metadata: cloneValue(providerMetadata?.metadata ?? null)
    };

    const generation = {
        parameters: cloneValue(requestBody.options ?? {}),
        requestOptions: cloneValue({
            ...requestBody,
            messages: undefined
        })
    };

    const requestSnapshot = {
        method: request.method ?? null,
        headers: cloneValue(request.headers ?? {}),
        bodyText: request.requestBodyText ?? null,
        body: cloneValue(requestBody)
    };

    const snapshot = {
        schemaVersion: 1,
        capturedAt: new Date().toISOString(),

        provider,
        model,
        generation,
        request: requestSnapshot
    };

    return deepFreeze(snapshot);

}