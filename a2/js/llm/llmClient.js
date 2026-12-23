/* =========================================
   LLM Client

   Provider-independent execution interface.
   Receives a provider-neutral request composed
   from the resolved experiment assets.
========================================= */

import { executeOllamaRequest } from "./providers/ollama/ollamaClient.js";


export async function executeLLMRequest({
    composedRequest,
    onRequestReady = null
}) {

    const provider = composedRequest?.provider;

    switch (provider) {
        case "ollama":
            return await executeOllamaRequest({
                composedRequest,
                onRequestReady
            });

        default:
            throw new Error(
                `Unsupported LLM provider: ${provider ?? "<missing>"}`
            );
    }

}
