
/* =========================================
   Ollama Client

   Coordinates communication with Ollama.

   Executes requests composed from resolved experiment
   assets through the shared HTTP and response pipeline.
========================================= */

import { buildOllamaRequest } from "./ollamaRequest.js";
import { processOllamaResponse } from "./ollamaResponse.js";


async function executeBuiltOllamaRequest({ request, onRequestReady = null }) {

    // Notify the caller when the exact provider request is ready.
    // This happens before fetch() so the UI can display the request
    // while Ollama is processing it.

    if (typeof onRequestReady === "function") {

        try {
            onRequestReady(request);
        }
        catch (error) {
            console.error(
                "Ollama onRequestReady callback failed:",
                error
            );
        }

    }


    const requestStartedAt = new Date().toISOString();
    const startTime = performance.now();

    let httpResponse;
    let responseText;

    try {

        httpResponse = await fetch(request.url, {
            method: request.method,
            headers: request.headers,
            body: request.requestBodyText
        });

        responseText = await httpResponse.text();

    }
    catch (error) {

        const endTime = performance.now();

        return {
            provider: "ollama",
            request,
            transport: {
                success: false,
                error: error.message,
                durationSeconds: (endTime - startTime) / 1000
            },
            response: null
        };

    }


    const responseReceivedAt = new Date().toISOString();
    const endTime = performance.now();

    const processedResponse = await processOllamaResponse({
        request,
        httpResponse,
        responseText,
        receivedAt: responseReceivedAt
    });

    return {
        provider: "ollama",
        requestStartedAt,
        responseReceivedAt,
        transport: {
            success: true,
            durationSeconds: (endTime - startTime) / 1000
        },
        response: processedResponse
    };

}


/** Execute a request built from a resolved experiment profile. */
export async function executeOllamaRequest({
    composedRequest,
    onRequestReady = null
}) {

    const request = buildOllamaRequest({
        composedRequest
    });

    return await executeBuiltOllamaRequest({
        request,
        onRequestReady
    });

}
