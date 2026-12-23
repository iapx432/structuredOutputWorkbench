/* =========================================
   Qwen3.5-4B Tokenizer

   Loads the Hugging Face tokenizer for
   Qwen/Qwen3.5-4B.

   Responsibilities:
   1. Load the pinned tokenizer definition.
   2. Cache the tokenizer instance.
   3. Count tokens in supplied text.
   4. Expose tokenizer identity for execution records.

   This module does not process Ollama responses.
========================================= */

import {
    Tokenizer
} from "https://cdn.jsdelivr.net/npm/@huggingface/tokenizers@0.2.0";


const TOKENIZER_MODEL_ID = "Qwen/Qwen3.5-4B";

// Pin the tokenizer assets to the model repository revision used
// for this implementation. Do not replace this with "main": a
// moving revision would make historical measurements less reproducible.
const TOKENIZER_REVISION =
    "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a";

const TOKENIZER_BASE_URL =
    `https://huggingface.co/${TOKENIZER_MODEL_ID}/resolve/${TOKENIZER_REVISION}`;


export const QWEN35_TOKENIZER_INFO = Object.freeze({
    library: "@huggingface/tokenizers",
    libraryVersion: "0.2.0",
    modelId: TOKENIZER_MODEL_ID,
    revision: TOKENIZER_REVISION,
    addSpecialTokens: false
});


/*
   The promise is cached so that multiple calls share the same
   loading operation.

   A failed load clears the promise, allowing a subsequent attempt.
*/
let tokenizerPromise = null;


async function fetchTokenizerFile(filename) {

    const url = `${TOKENIZER_BASE_URL}/${filename}`;
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Failed to load Qwen3.5-4B ${filename}: ` +
            `${response.status} ${response.statusText}`
        );
    }

    return response.json();
}


/**
 * Load the pinned Qwen3.5-4B tokenizer assets.
 *
 * @returns {Promise<Tokenizer>}
 */
async function loadTokenizer() {

    const [tokenizerJson, tokenizerConfig] = await Promise.all([
        fetchTokenizerFile("tokenizer.json"),
        fetchTokenizerFile("tokenizer_config.json")
    ]);

    // The repository currently identifies its Transformers tokenizer
    // implementation as Qwen2Tokenizer. This is the tokenizer class
    // used by the Qwen3.5-4B repository, not a Qwen2 model asset.
    if (
        tokenizerConfig?.tokenizer_class &&
        tokenizerConfig.tokenizer_class !== "Qwen2Tokenizer"
    ) {
        throw new Error(
            "Unexpected tokenizer class in pinned Qwen3.5-4B " +
            `tokenizer_config.json: ${tokenizerConfig.tokenizer_class}`
        );
    }

    return new Tokenizer(
        tokenizerJson,
        tokenizerConfig
    );
}


/**
 * Get the cached Qwen3.5-4B tokenizer.
 *
 * @returns {Promise<Tokenizer>}
 */
export async function getQwen35Tokenizer() {

    if (!tokenizerPromise) {
        tokenizerPromise = loadTokenizer()
            .catch(error => {
                tokenizerPromise = null;

                throw new Error(
                    `Qwen3.5-4B tokenizer initialisation failed: ${error.message}`
                );
            });
    }

    return tokenizerPromise;
}


/**
 * Count tokens in a text string using the Qwen3.5-4B tokenizer.
 *
 * Special tokens are not automatically added by the tokenizer
 * post-processor. Special-token strings already present in the
 * supplied text are still recognised according to tokenizer.json.
 *
 * This counts the supplied text independently. It does not recreate
 * Ollama's complete serialized prompt or generation sequence, and its
 * result must not replace Ollama's provider-reported eval_count.
 *
 * @param {string} text
 * @returns {Promise<number|null>}
 */
export async function countQwen35Tokens(text) {

    if (typeof text !== "string") {
        return null;
    }

    if (text.length === 0) {
        return 0;
    }

    const tokenizer = await getQwen35Tokenizer();

    const encoded = tokenizer.encode(
        text,
        { add_special_tokens: false }
    );

    return encoded.ids.length;
}
