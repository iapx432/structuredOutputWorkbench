/* =========================================
   Qwen3.5-4B Tokenizer Adapter

   Model-specific entry point for the shared
   Ollama tokenizer implementation.

   Model configuration is owned by
   ollamaTokenizerRegistry.js.
========================================= */


import { createOllamaTokenizer } from "./ollamaTokenizer.js";
import { OLLAMA_TOKENIZER_MODEL_TAGS } from "./ollamaTokenizerRegistry.js";


const tokenizer = createOllamaTokenizer(
    OLLAMA_TOKENIZER_MODEL_TAGS.QWEN3_5_4B
);


export const QWEN35_TOKENIZER_INFO = tokenizer.info;

export const getQwen35Tokenizer = tokenizer.getTokenizer;

export const countQwen35Tokens = tokenizer.countTokens;
