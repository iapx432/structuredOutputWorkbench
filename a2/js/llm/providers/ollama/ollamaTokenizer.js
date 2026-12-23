/* =========================================
   Ollama Tokenizer Base

   Common implementation shared by all
   model-specific Ollama tokenizers.

   Responsibilities:
   1. Resolve model-specific static configuration.
   2. Load the pinned Hugging Face tokenizer assets.
   3. Validate model-specific tokenizer metadata.
   4. Cache the tokenizer instance and retry failed loads.
   5. Count tokens using the common encoding policy.

   Model identity, revisions, validation rules and
   wrapper exports are defined in ollamaTokenizerRegistry.js.
========================================= */


import {
    OLLAMA_TOKENIZER_LIBRARY,
    requireOllamaTokenizerConfig
} from "./ollamaTokenizerRegistry.js";


/**
 * Create a model-specific tokenizer facade using the shared Ollama pattern.
 *
 * Each model wrapper calls this once with its registered model tag. The
 * returned functions share one cached tokenizer-loading promise.
 *
 * The Hugging Face library is dynamically imported only when tokenization
 * is first requested. This keeps module imports safe in Node-based tests
 * and defers browser network activity until the tokenizer is needed.
 *
 * @param {string} modelTag
 * @returns {{info: Object, getTokenizer: Function, countTokens: Function}}
 */
export function createOllamaTokenizer(modelTag) {

    const config = requireOllamaTokenizerConfig(modelTag);

    const tokenizerInfo = Object.freeze({

        library: OLLAMA_TOKENIZER_LIBRARY.name,

        libraryVersion: OLLAMA_TOKENIZER_LIBRARY.version,

        modelId: config.modelId,

        revision: config.revision,

        addSpecialTokens: OLLAMA_TOKENIZER_LIBRARY.addSpecialTokens

    });


    const tokenizerBaseUrl =
        `https://huggingface.co/${config.modelId}/resolve/${config.revision}`;


    // Cache the in-flight load so concurrent requests share one instance.
    // Clear the promise on failure so a later request can retry.
    let tokenizerPromise = null;


    async function fetchTokenizerFile(filename) {

        const url = `${tokenizerBaseUrl}/${filename}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(
                `Failed to load ${config.displayName} ${filename}: ` +
                `${response.status} ${response.statusText}`
            );
        }

        return response.json();

    }


    async function loadTokenizer() {

        const [tokenizerJson, tokenizerConfig] = await Promise.all(
            OLLAMA_TOKENIZER_LIBRARY.files.map(fetchTokenizerFile)
        );


        if (
            config.expectedTokenizerClass &&
            tokenizerConfig?.tokenizer_class &&
            tokenizerConfig.tokenizer_class !== config.expectedTokenizerClass
        ) {
            throw new Error(
                `Unexpected tokenizer class for ${config.displayName}: ` +
                `${tokenizerConfig.tokenizer_class}; expected ` +
                `${config.expectedTokenizerClass}.`
            );
        }


        const tokenizerLibrary = await import(
            OLLAMA_TOKENIZER_LIBRARY.moduleUrl
        );

        if (typeof tokenizerLibrary.Tokenizer !== "function") {
            throw new Error(
                `Tokenizer library ${OLLAMA_TOKENIZER_LIBRARY.name} ` +
                `@${OLLAMA_TOKENIZER_LIBRARY.version} did not export Tokenizer.`
            );
        }


        return new tokenizerLibrary.Tokenizer(
            tokenizerJson,
            tokenizerConfig
        );

    }


    /**
     * Get the cached tokenizer instance.
     *
     * @returns {Promise<Object>}
     */
    async function getTokenizer() {

        if (!tokenizerPromise) {
            tokenizerPromise = loadTokenizer()
                .catch(error => {
                    tokenizerPromise = null;

                    throw new Error(
                        `${config.displayName} tokenizer initialisation failed: ` +
                        error.message
                    );
                });
        }

        return tokenizerPromise;

    }


    /**
     * Count tokens in a supplied text string.
     *
     * Special tokens are not automatically added by the tokenizer
     * post-processor. Special-token strings already present in the supplied
     * text are recognised according to the model's tokenizer definition.
     *
     * @param {string} text
     * @returns {Promise<number|null>}
     */
    async function countTokens(text) {

        if (typeof text !== "string") {
            return null;
        }

        if (text.length === 0) {
            return 0;
        }

        const tokenizer = await getTokenizer();

        const encoded = tokenizer.encode(
            text,
            { add_special_tokens: OLLAMA_TOKENIZER_LIBRARY.addSpecialTokens }
        );

        return encoded.ids.length;

    }


    return Object.freeze({

        info: tokenizerInfo,

        getTokenizer,

        countTokens

    });

}
