/* =========================================
   Ollama Tokenizer Registry

   Single source of truth for all static tokenizer
   configuration used by the Ollama provider.

   Responsibilities:
   1. Identify supported Ollama model tags.
   2. Declare tokenizer model IDs and pinned revisions.
   3. Declare model-specific tokenizer validation.
   4. Declare model-specific wrapper modules and exports.
   5. Declare the common tokenizer library configuration.

   Adding a model requires an explicit registry entry.
   Unknown model tags are never assigned a guessed tokenizer.
========================================= */


export const OLLAMA_TOKENIZER_LIBRARY = Object.freeze({

    name: "@huggingface/tokenizers",

    version: "0.2.0",

    moduleUrl:
        "https://cdn.jsdelivr.net/npm/@huggingface/tokenizers@0.2.0",

    addSpecialTokens: false,

    files: Object.freeze([
        "tokenizer.json",
        "tokenizer_config.json"
    ])

});


// Model tags are declared once here and reused by the model wrappers.
export const OLLAMA_TOKENIZER_MODEL_TAGS = Object.freeze({

    LFM3_1_7B: "lfm3:1.7b",

    QWEN3_5_4B: "qwen3.5:4b"

});


const TOKENIZER_CONFIGS = Object.freeze({

    [OLLAMA_TOKENIZER_MODEL_TAGS.LFM3_1_7B]: Object.freeze({

        modelTag: OLLAMA_TOKENIZER_MODEL_TAGS.LFM3_1_7B,

        displayName: "LFM3-1.7B",

        modelId: "LiquidAI/LFM3-1.7B",

        revision: "40ebe0aa6662c9d40389c2f5d565b6a2c6aebacd",

        expectedTokenizerClass: null,

        modulePath: "./lfm3Tokenizer.js",

        countFunction: "countLFM3Tokens",

        tokenizerFunction: "getLFM3Tokenizer",

        infoExport: "LFM3_TOKENIZER_INFO"

    }),


    [OLLAMA_TOKENIZER_MODEL_TAGS.QWEN3_5_4B]: Object.freeze({

        modelTag: OLLAMA_TOKENIZER_MODEL_TAGS.QWEN3_5_4B,

        displayName: "Qwen3.5-4B",

        modelId: "Qwen/Qwen3.5-4B",

        revision: "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a",

        expectedTokenizerClass: "Qwen2Tokenizer",

        modulePath: "./qwen35Tokenizer.js",

        countFunction: "countQwen35Tokens",

        tokenizerFunction: "getQwen35Tokenizer",

        infoExport: "QWEN35_TOKENIZER_INFO"

    })

});


/**
 * Resolve the static tokenizer configuration for an Ollama model tag.
 *
 * Matching is case-insensitive and ignores surrounding whitespace.
 * Unknown model tags deliberately return null.
 *
 * @param {string|null|undefined} modelTag
 * @returns {Object|null}
 */
export function resolveOllamaTokenizerConfig(modelTag) {

    if (typeof modelTag !== "string") {
        return null;
    }

    const normalisedModelTag = modelTag.trim().toLowerCase();

    return TOKENIZER_CONFIGS[normalisedModelTag] ?? null;

}


/**
 * Resolve tokenizer configuration by model-specific wrapper identity.
 * Intended for the shared tokenizer base and wrapper construction.
 *
 * @param {string} modelTag
 * @returns {Object}
 * @throws {Error} when the model tag is not registered
 */
export function requireOllamaTokenizerConfig(modelTag) {

    const config = resolveOllamaTokenizerConfig(modelTag);

    if (!config) {
        throw new Error(
            `No tokenizer configuration registered for Ollama model tag "${modelTag}".`
        );
    }

    return config;

}


/**
 * Return the supported Ollama model tags in registry order.
 *
 * @returns {string[]}
 */
export function getSupportedOllamaTokenizerModelTags() {

    return Object.keys(TOKENIZER_CONFIGS);

}
