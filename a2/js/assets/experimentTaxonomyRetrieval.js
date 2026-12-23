/* =========================================
   Experiment Taxonomy Retrieval

   Adapts an Experiment's optional taxonomy and
   retrieval strategy declaration to the stable
   taxonomy retrieval interface.
========================================= */

import {
    retrieveTaxonomyTerms,
    TAXONOMY_RETRIEVAL_STRATEGIES
} from "./taxonomyRetrieval.js";

/**
 * Validate the optional taxonomy retrieval declaration on an Experiment.
 * A taxonomy asset without a declaration defaults to strategy "none".
 *
 * @param {object} experiment Experiment manifest.
 * @returns {string} Configured strategy.
 */
export function validateExperimentTaxonomyRetrieval(experiment) {

    if (!experiment || typeof experiment !== "object" || Array.isArray(experiment)) {
        throw new Error("Taxonomy retrieval configuration requires an Experiment manifest.");
    }

    const retrieval = experiment.retrieval;

    if (retrieval === undefined || retrieval === null) {
        return "none";
    }

    if (typeof retrieval !== "object" || Array.isArray(retrieval)) {
        throw new Error(`Experiment ${experiment.id ?? "<unknown>"} retrieval configuration must be an object.`);
    }

    const taxonomyConfig = retrieval.taxonomy;

    if (taxonomyConfig === undefined || taxonomyConfig === null) {
        return "none";
    }

    if (typeof taxonomyConfig !== "object" || Array.isArray(taxonomyConfig)) {
        throw new Error(`Experiment ${experiment.id ?? "<unknown>"} taxonomy retrieval configuration must be an object.`);
    }

    if (!experiment.assets?.taxonomy) {
        throw new Error(`Experiment ${experiment.id ?? "<unknown>"} configures taxonomy retrieval but does not reference a taxonomy asset.`);
    }

    const strategy = taxonomyConfig.strategy ?? "none";

    if (!TAXONOMY_RETRIEVAL_STRATEGIES.includes(strategy)) {
        throw new Error(
            `Experiment ${experiment.id ?? "<unknown>"} specifies unsupported taxonomy retrieval strategy '${strategy}'. ` +
            `Supported strategies: ${TAXONOMY_RETRIEVAL_STRATEGIES.join(", ")}.`
        );
    }

    return strategy;

}

/**
 * Retrieve taxonomy terms using the strategy pinned by the selected Experiment.
 * Returns null when the Experiment does not reference a taxonomy, preserving
 * existing A2 execution paths without adding a diagnostic section.
 *
 * @param {object} options
 * @param {{experiment:object,assets:object,references:object}} options.resolvedExperiment
 * @param {string} options.question
 * @returns {object|null}
 */
export function retrieveExperimentTaxonomy({ resolvedExperiment, question }) {

    if (!resolvedExperiment?.experiment || !resolvedExperiment?.assets) {
        throw new Error("Experiment taxonomy retrieval requires a resolved Experiment.");
    }

    const taxonomy = resolvedExperiment.assets.taxonomy;

    if (!taxonomy) {
        return null;
    }

    const strategy = validateExperimentTaxonomyRetrieval(
        resolvedExperiment.experiment
    );

    return retrieveTaxonomyTerms({
        question,
        taxonomy,
        strategy
    });

}
