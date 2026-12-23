/* =========================================
   Taxonomy Retrieval Interface

   Strategies are interchangeable implementations
   behind one stable function contract. The first
   lexical strategy is deliberately deterministic
   and intentionally modest: exact word overlap,
   without stemming, synonyms or embeddings.
========================================= */

import { validateTaxonomyAsset } from "./taxonomy.js";

export const TAXONOMY_RETRIEVAL_STRATEGIES = Object.freeze([
    "none",
    "lexical"
]);

export const TAXONOMY_RETRIEVAL_STRATEGY_VERSION = 1;

const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "could",
    "do", "does", "for", "from", "how", "in", "is", "it", "of", "on",
    "or", "the", "this", "that", "these", "those", "to", "was", "were",
    "what", "when", "where", "which", "who", "why", "with", "would"
]);

function tokenize(value) {

    return [...new Set(
        (value.match(/[\p{L}\p{N}]+/gu) ?? [])
            .map(token => token.normalize("NFKC").toLowerCase())
            .filter(token => token.length > 1 && !STOP_WORDS.has(token))
    )];

}

function retrieveAllTerms(taxonomy) {
    return {
        selectedTerms: [...taxonomy.terms],
        matches: []
    };
}

function retrieveLexicalTerms(question, taxonomy) {

    const questionTokens = tokenize(question);
    const matches = [];

    for (const term of taxonomy.terms) {

        const canonicalTokens = new Set(tokenize(term.canonicalName));
        const descriptionTokens = new Set(tokenize(term.description));
        const matchedTokens = questionTokens.filter(token =>
            canonicalTokens.has(token) || descriptionTokens.has(token)
        );

        if (matchedTokens.length === 0) {
            continue;
        }

        const matchedFields = [];
        if (matchedTokens.some(token => canonicalTokens.has(token))) {
            matchedFields.push("canonicalName");
        }
        if (matchedTokens.some(token => descriptionTokens.has(token))) {
            matchedFields.push("description");
        }

        matches.push({
            termId: term.id,
            canonicalName: term.canonicalName,
            matchedFields,
            matchedTokens
        });

    }

    const selectedIds = new Set(matches.map(match => match.termId));

    return {
        selectedTerms: taxonomy.terms.filter(term => selectedIds.has(term.id)),
        matches
    };

}

const STRATEGIES = Object.freeze({
    none: taxonomy => retrieveAllTerms(taxonomy),
    lexical: (taxonomy, question) => retrieveLexicalTerms(question, taxonomy)
});

/**
 * Retrieve taxonomy terms for one Question using a named strategy.
 *
 * The return value preserves strategy identity and match evidence so the
 * caller can inspect or persist exactly what was selected. This function
 * does not compose prompts or invoke an LLM.
 *
 * @param {object} options
 * @param {string} options.question Question text.
 * @param {object} options.taxonomy Validated or raw taxonomy asset.
 * @param {string} [options.strategy="none"] Retrieval strategy.
 * @returns {object} Retrieval result.
 */
export function retrieveTaxonomyTerms({
    question,
    taxonomy,
    strategy = "none"
}) {

    if (typeof question !== "string") {
        throw new Error("Taxonomy retrieval requires question text.");
    }

    validateTaxonomyAsset(taxonomy);

    const retrieve = STRATEGIES[strategy];
    if (!retrieve) {
        throw new Error(
            `Unknown taxonomy retrieval strategy '${strategy}'. ` +
            `Supported strategies: ${TAXONOMY_RETRIEVAL_STRATEGIES.join(", ")}.`
        );
    }

    const selection = retrieve(taxonomy, question);

    return {
        strategy,
        strategyVersion: TAXONOMY_RETRIEVAL_STRATEGY_VERSION,
        taxonomy: {
            id: taxonomy.id,
            version: taxonomy.version
        },
        question,
        candidateCount: taxonomy.terms.length,
        selectedCount: selection.selectedTerms.length,
        selectedTerms: selection.selectedTerms,
        matches: selection.matches
    };

}
