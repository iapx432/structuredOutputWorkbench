/* =========================================
   Ollama Tokenization Metrics

   Reconciles separately tokenised decoded text
   channels against Ollama's provider-reported
   output token count.

   Provider-reported output remains authoritative.
========================================= */


/**
 * Reconcile separately derived thinking/content counts with Ollama eval_count.
 *
 * A positive difference is provider-reported output not represented by the
 * decoded channel text. A negative difference means separately encoded text
 * counts exceed the provider total. Both discrepancies are preserved.
 *
 * @param {number|null} providerOutputTokens
 * @param {number} thinkingTokens
 * @param {number} contentTokens
 * @returns {{status: string, derivedOutputTextTokens: number,
 *   reconciliationDifference: number|null,
 *   unattributedOutputTokens: number|null}}
 */
export function reconcileOllamaOutputTokenCounts(
    providerOutputTokens,
    thinkingTokens,
    contentTokens
) {

    const derivedOutputTextTokens =
        thinkingTokens + contentTokens;

    if (
        typeof providerOutputTokens !== "number" ||
        !Number.isFinite(providerOutputTokens)
    ) {
        return {
            status: "complete",
            derivedOutputTextTokens,
            reconciliationDifference: null,
            unattributedOutputTokens: null
        };
    }

    const reconciliationDifference =
        providerOutputTokens - derivedOutputTextTokens;

    return {
        status: reconciliationDifference === 0
            ? "complete"
            : "partial",
        derivedOutputTextTokens,
        reconciliationDifference,
        unattributedOutputTokens: Math.max(0, reconciliationDifference)
    };

}
