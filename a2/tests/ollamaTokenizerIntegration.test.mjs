import assert from "node:assert/strict";

import {
    getSupportedOllamaTokenizerModelTags,
    OLLAMA_TOKENIZER_LIBRARY,
    OLLAMA_TOKENIZER_MODEL_TAGS,
    resolveOllamaTokenizerConfig
} from "../js/llm/providers/ollama/ollamaTokenizerRegistry.js";
import {
    reconcileOllamaOutputTokenCounts
} from "../js/llm/providers/ollama/ollamaTokenizationMetrics.js";


assert.deepEqual(OLLAMA_TOKENIZER_LIBRARY.files, [
    "tokenizer.json",
    "tokenizer_config.json"
]);
assert.equal(OLLAMA_TOKENIZER_LIBRARY.name, "@huggingface/tokenizers");
assert.equal(OLLAMA_TOKENIZER_LIBRARY.version, "0.2.0");
assert.equal(OLLAMA_TOKENIZER_LIBRARY.addSpecialTokens, false);
assert.equal(OLLAMA_TOKENIZER_MODEL_TAGS.LFM3_1_7B, "lfm3:1.7b");
assert.equal(OLLAMA_TOKENIZER_MODEL_TAGS.QWEN3_5_4B, "qwen3.5:4b");

const supportedModelTags = getSupportedOllamaTokenizerModelTags();

assert.deepEqual(
    supportedModelTags,
    ["lfm3:1.7b", "qwen3.5:4b"],
    "The registry should contain the existing LFM3 and new Qwen model tags."
);


const lfmConfig = resolveOllamaTokenizerConfig("lfm3:1.7b");
assert.equal(lfmConfig.modulePath, "./lfm3Tokenizer.js");
assert.equal(lfmConfig.countFunction, "countLFM3Tokens");
assert.equal(lfmConfig.modelId, "LiquidAI/LFM3-1.7B");
assert.equal(lfmConfig.revision, "40ebe0aa6662c9d40389c2f5d565b6a2c6aebacd");
assert.equal(lfmConfig.expectedTokenizerClass, null);


const qwenConfig = resolveOllamaTokenizerConfig("qwen3.5:4b");
assert.equal(qwenConfig.modulePath, "./qwen35Tokenizer.js");
assert.equal(qwenConfig.countFunction, "countQwen35Tokens");
assert.equal(qwenConfig.modelId, "Qwen/Qwen3.5-4B");
assert.equal(qwenConfig.revision, "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a");
assert.equal(qwenConfig.expectedTokenizerClass, "Qwen2Tokenizer");


assert.equal(
    resolveOllamaTokenizerConfig(" QWEN3.5:4B ").modulePath,
    "./qwen35Tokenizer.js",
    "Model tag lookup should ignore case and surrounding whitespace."
);

assert.equal(
    resolveOllamaTokenizerConfig("qwen3.5:8b"),
    null,
    "Unknown model tags must not be assigned a guessed tokenizer."
);

assert.equal(resolveOllamaTokenizerConfig(null), null);

console.log("PASS: Ollama tokenizer registry selects model-specific tokenizers.");


const qwenReconciliation = reconcileOllamaOutputTokenCounts(
    921,
    679,
    239
);

assert.deepEqual(qwenReconciliation, {
    status: "partial",
    derivedOutputTextTokens: 918,
    reconciliationDifference: 3,
    unattributedOutputTokens: 3
});


const exactReconciliation = reconcileOllamaOutputTokenCounts(
    918,
    679,
    239
);

assert.deepEqual(exactReconciliation, {
    status: "complete",
    derivedOutputTextTokens: 918,
    reconciliationDifference: 0,
    unattributedOutputTokens: 0
});


const overCountReconciliation = reconcileOllamaOutputTokenCounts(
    917,
    679,
    239
);

assert.deepEqual(overCountReconciliation, {
    status: "partial",
    derivedOutputTextTokens: 918,
    reconciliationDifference: -1,
    unattributedOutputTokens: 0
});


const providerCountUnavailable = reconcileOllamaOutputTokenCounts(
    null,
    679,
    239
);

assert.deepEqual(providerCountUnavailable, {
    status: "complete",
    derivedOutputTextTokens: 918,
    reconciliationDifference: null,
    unattributedOutputTokens: null
});

console.log("PASS: Ollama output token reconciliation preserves provider totals and discrepancies.");
