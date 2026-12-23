/* =========================================
   Asset Resolver

   Loads an experiment manifest and resolves
   each referenced asset to its exact version.

   This module is deliberately independent
   of the active application execution path.
========================================= */

import { ASSET_TYPES } from "./assetRegistry.js";
import { loadAsset } from "./assetLoader.js";
import { validateQuestionSetAsset } from "./questionCorpus.js";
import { validateTaxonomyAsset } from "./taxonomy.js";
import { validateExperimentTaxonomyRetrieval } from "./experimentTaxonomyRetrieval.js";

const EXPERIMENT_REFERENCE_TYPES = Object.freeze({
    modelConfig: "modelConfig",
    schema: "schema",
    guidance: "guidance",
    semantics: "semantics",
    taxonomy: "taxonomy",
    examples: "examples",
    referenceContext: "referenceContext",
    questionSet: "questionSet"
});

function validateExperimentManifest(experiment) {

    if (!experiment || typeof experiment !== "object" || Array.isArray(experiment)) {
        throw new Error("Experiment manifest must contain a JSON object.");
    }

    if (typeof experiment.id !== "string" || !experiment.id) {
        throw new Error("Experiment manifest is missing its id.");
    }

    if (!Number.isSafeInteger(experiment.version) || experiment.version < 1) {
        throw new Error(`Experiment ${experiment.id} has an invalid version.`);
    }

    if (!experiment.assets || typeof experiment.assets !== "object" || Array.isArray(experiment.assets)) {
        throw new Error(`Experiment ${experiment.id} is missing its assets object.`);
    }

    for (const referenceName of Object.keys(experiment.assets)) {
        if (!EXPERIMENT_REFERENCE_TYPES[referenceName]) {
            throw new Error(
                `Experiment ${experiment.id} references an unsupported asset role: ${referenceName}`
            );
        }
    }

    validateExperimentTaxonomyRetrieval(experiment);

}

function validateAssetReference(referenceName, reference) {

    if (!reference || typeof reference !== "object" || Array.isArray(reference)) {
        throw new Error(`Experiment asset reference '${referenceName}' must be an object.`);
    }

    if (typeof reference.id !== "string" || !reference.id) {
        throw new Error(`Experiment asset reference '${referenceName}' is missing its id.`);
    }

    if (!Number.isSafeInteger(reference.version) || reference.version < 1) {
        throw new Error(`Experiment asset reference '${referenceName}' has an invalid version.`);
    }

}

/**
 * Resolve all asset references in an already loaded experiment manifest.
 *
 * @param {object} experiment Parsed experiment manifest.
 * @param {object} [options]
 * @param {Function} [options.fetchImpl] Optional fetch implementation for tests.
 * @returns {Promise<{experiment:object,assets:object,references:object}>}
 */
export async function resolveExperimentAssets(experiment, options = {}) {

    validateExperimentManifest(experiment);

    const entries = Object.entries(experiment.assets);

    const resolvedEntries = await Promise.all(
        entries.map(async ([referenceName, reference]) => {

            validateAssetReference(referenceName, reference);

            const assetType = EXPERIMENT_REFERENCE_TYPES[referenceName];

            // Fail clearly if the experiment manifest names a role
            // that is not registered in the asset registry.
            if (!ASSET_TYPES[assetType]) {
                throw new Error(`Asset role '${referenceName}' is not registered.`);
            }

            const record = await loadAsset({
                assetType,
                id: reference.id,
                version: reference.version,
                fetchImpl: options.fetchImpl
            });

            if (referenceName === "questionSet") {
                validateQuestionSetAsset(record.content);
            }

            if (referenceName === "taxonomy") {
                validateTaxonomyAsset(record.content);
            }

            return [referenceName, record];

        })
    );

    const assetRecords = Object.fromEntries(resolvedEntries);
    const assets = Object.fromEntries(
        Object.entries(assetRecords).map(([name, record]) => [name, record.content])
    );
    const references = Object.fromEntries(
        Object.entries(assetRecords).map(([name, record]) => [name, {
            assetType: record.assetType,
            id: record.id,
            version: record.version,
            fileName: record.fileName,
            url: record.url
        }])
    );

    return {
        experiment,
        assets,
        references
    };

}

/**
 * Load and resolve an experiment using its exact id and version.
 *
 * @param {object} reference
 * @param {string} reference.id Experiment identity.
 * @param {number} reference.version Exact experiment version.
 * @param {object} [options]
 * @param {Function} [options.fetchImpl] Optional fetch implementation for tests.
 * @returns {Promise<{experiment:object,assets:object,references:object}>}
 */
export async function loadAndResolveExperiment(
    { id, version },
    options = {}
) {

    const experimentRecord = await loadAsset({
        assetType: "experiment",
        id,
        version,
        fetchImpl: options.fetchImpl
    });

    const resolved = await resolveExperimentAssets(
        experimentRecord.content,
        options
    );

    return {
        ...resolved,
        references: {
            experiment: {
                assetType: experimentRecord.assetType,
                id: experimentRecord.id,
                version: experimentRecord.version,
                fileName: experimentRecord.fileName,
                url: experimentRecord.url
            },
            ...resolved.references
        }
    };

}
