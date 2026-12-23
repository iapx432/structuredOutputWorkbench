/* =========================================
   LFM3-1.7B Tokenizer Adapter

   Model-specific entry point for the shared
   Ollama tokenizer implementation.

   Model configuration is owned by
   ollamaTokenizerRegistry.js.
========================================= */


import { createOllamaTokenizer } from "./ollamaTokenizer.js";
import { OLLAMA_TOKENIZER_MODEL_TAGS } from "./ollamaTokenizerRegistry.js";


const tokenizer = createOllamaTokenizer(
    OLLAMA_TOKENIZER_MODEL_TAGS.LFM3_1_7B
);


export const LFM3_TOKENIZER_INFO = tokenizer.info;

export const getLFM3Tokenizer = tokenizer.getTokenizer;

export const countLFM3Tokens = tokenizer.countTokens;
