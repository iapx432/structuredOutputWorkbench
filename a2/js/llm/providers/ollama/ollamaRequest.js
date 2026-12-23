
/* =========================================
   Ollama Request Builder

   This module translates a resolved experiment request for the Ollama API.

   It is responsible for:
   1. Applying the Ollama endpoint from browser-local provider settings.
   2. Translating the resolved model profile into an Ollama request.
   3. Applying the generated JSON Schema constraint in schema mode.
   4. Providing the HTTP method and headers.

   It does not execute the request or process the response.
========================================= */

import {
    DEFAULT_PROVIDER_SETTINGS,
    loadProviderSettings,
    validateLlmProviderSettings
} from "../../../config/providerSettings.js";


/**
 * Build the Ollama HTTP request from the resolved experiment profile.
 * The model and inference parameters come from versioned assets; the
 * endpoint is resolved from structuredOutputWorkbench localStorage settings.
 */
export function buildOllamaRequest({
    composedRequest,
    url = null
}) {

    if (!url && typeof globalThis.localStorage === "undefined") {
        // Node-based request-composition tests have no browser storage. The
        // browser application always obtains this value from its setup form.
        url = DEFAULT_PROVIDER_SETTINGS.providers.llm.url;
    }

    if (!url) {
        const stored = loadProviderSettings();
        if (!stored.exists || !stored.valid) {
            throw new Error(
                stored.error ?? "Local LLM connection settings have not been configured."
            );
        }

        const validation = validateLlmProviderSettings(stored.settings);
        if (!validation.valid) {
            throw new Error(validation.errors.join(" "));
        }

        url = stored.settings.providers.llm.url;
    }

    const modelConfig = composedRequest?.modelConfig;

    if (modelConfig?.model?.provider !== "ollama") {
        throw new Error(
            `External model profile is not an Ollama profile: ${modelConfig?.model?.provider ?? "<missing>"}`
        );
    }

    const model = modelConfig.model.tag;

    if (typeof model !== "string" || !model) {
        throw new Error("External Ollama model profile is missing model.tag.");
    }

    const headers = {
        "Content-Type": "application/json"
    };

    const requestBody = {
        model,
        messages: composedRequest.messages
    };

    for (const [key, value] of Object.entries(modelConfig.providerRequest ?? {})) {
        requestBody[key] = value;
    }

    const parameters = modelConfig.parameters ?? {};
    if (Object.keys(parameters).length > 0) {
        requestBody.options = parameters;
    }

    // Preserve the stable property order used by the parity baseline.
    if (composedRequest.jsonSchema) {
        requestBody.format = composedRequest.jsonSchema;
    }

    return {
        provider: "ollama",
        model,
        mode: composedRequest.mode,
        url,
        method: "POST",
        headers,
        requestBody,
        requestBodyText: JSON.stringify(requestBody)
    };

}
