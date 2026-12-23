import assert from "node:assert/strict";

import { createOllamaTokenizer } from "../js/llm/providers/ollama/ollamaTokenizer.js";
import { OLLAMA_TOKENIZER_MODEL_TAGS } from "../js/llm/providers/ollama/ollamaTokenizerRegistry.js";
import {
    LFM3_TOKENIZER_INFO,
    countLFM3Tokens,
    getLFM3Tokenizer
} from "../js/llm/providers/ollama/lfm3Tokenizer.js";
import {
    QWEN35_TOKENIZER_INFO,
    countQwen35Tokens,
    getQwen35Tokenizer
} from "../js/llm/providers/ollama/qwen35Tokenizer.js";


const lfm3 = createOllamaTokenizer(
    OLLAMA_TOKENIZER_MODEL_TAGS.LFM3_1_7B
);

const qwen35 = createOllamaTokenizer(
    OLLAMA_TOKENIZER_MODEL_TAGS.QWEN3_5_4B
);


assert.deepEqual(lfm3.info, {
    library: "@huggingface/tokenizers",
    libraryVersion: "0.2.0",
    modelId: "LiquidAI/LFM3-1.7B",
    revision: "40ebe0aa6662c9d40389c2f5d565b6a2c6aebacd",
    addSpecialTokens: false
});

assert.deepEqual(qwen35.info, {
    library: "@huggingface/tokenizers",
    libraryVersion: "0.2.0",
    modelId: "Qwen/Qwen3.5-4B",
    revision: "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a",
    addSpecialTokens: false
});


// Invalid and empty input can be handled without loading a remote tokenizer.
assert.equal(await lfm3.countTokens(null), null);
assert.equal(await qwen35.countTokens(undefined), null);
assert.equal(await lfm3.countTokens(""), 0);
assert.equal(await qwen35.countTokens(""), 0);


assert.deepEqual(LFM3_TOKENIZER_INFO, lfm3.info);
assert.deepEqual(QWEN35_TOKENIZER_INFO, qwen35.info);
assert.equal(typeof getLFM3Tokenizer, "function");
assert.equal(typeof getQwen35Tokenizer, "function");
assert.equal(await countLFM3Tokens(""), 0);
assert.equal(await countQwen35Tokens(""), 0);
assert.equal(await countLFM3Tokens(null), null);
assert.equal(await countQwen35Tokens(null), null);


assert.throws(
    () => createOllamaTokenizer("unregistered:model"),
    /No tokenizer configuration registered/,
    "The shared base must reject unknown model tags."
);


console.log("PASS: shared Ollama tokenizer base applies one common contract to model adapters.");
