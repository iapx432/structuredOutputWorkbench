/* =========================================
   Persistable identity for an effective analysis-time model configuration.

   ModelConfig.configId matches the generation-settings identity used by the
   experiment graph. Provider/model and profile provenance remain on the
   request/campaign records rather than changing the ModelConfig identity.
========================================= */

import { canonicalJson, sha256Hex } from "./identity.js";

export async function createAnalysisModelConfigRecord({ modelConfig, createdAt = new Date().toISOString() }) {
    if (!modelConfig || typeof modelConfig !== "object" || Array.isArray(modelConfig)) {
        throw new TypeError("A resolved model configuration is required.");
    }
    const provider = modelConfig.model?.provider;
    const modelTag = modelConfig.model?.tag;
    if (typeof provider !== "string" || !provider.trim() || typeof modelTag !== "string" || !modelTag.trim()) {
        throw new Error("The model configuration must include a provider and model tag.");
    }

    // Match the source graph's ModelConfig identity shape: a stable hash of
    // generation parameters, request options and the effective context size.
    const parameters = { ...(modelConfig.generation?.parameters ?? {}) };
    const options = { ...(modelConfig.parameters ?? {}) };
    const contextSize = parameters.num_ctx ?? options.num_ctx ?? null;
    const definition = { parameters, options, contextSize };
    const configHash = await sha256Hex(canonicalJson(definition));

    return {
        configId: `cfg_${configHash}`,
        parametersJson: canonicalJson(parameters),
        optionsJson: canonicalJson(options),
        contextSize,
        createdAt
    };
}
