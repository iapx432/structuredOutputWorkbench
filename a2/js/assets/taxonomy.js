/* =========================================
   Taxonomy Asset

   Validates the deliberately small first
   taxonomy contract and loads exact versions.
========================================= */

import { loadAsset } from "./assetLoader.js";

/**
 * Validate the initial minimal taxonomy shape.
 * A term has only stable identity, a canonical name and a description.
 * Additional term properties are not required by this first contract.
 *
 * @param {unknown} taxonomy
 * @returns {object} The original asset, after validation.
 */
export function validateTaxonomyAsset(taxonomy) {

    if (!taxonomy || typeof taxonomy !== "object" || Array.isArray(taxonomy)) {
        throw new Error("Taxonomy asset must contain a JSON object.");
    }

    if (typeof taxonomy.id !== "string" || !taxonomy.id.trim()) {
        throw new Error("Taxonomy asset is missing its id.");
    }

    if (!Number.isSafeInteger(taxonomy.version) || taxonomy.version < 1) {
        throw new Error(`Taxonomy ${taxonomy.id} has an invalid version.`);
    }

    if (!Array.isArray(taxonomy.terms)) {
        throw new Error("Taxonomy asset 'terms' must be an array.");
    }

    const termIds = new Set();

    taxonomy.terms.forEach((term, index) => {

        const label = `Taxonomy term ${index + 1}`;

        if (!term || typeof term !== "object" || Array.isArray(term)) {
            throw new Error(`${label} must be an object.`);
        }

        for (const property of ["id", "canonicalName", "description"]) {
            if (typeof term[property] !== "string" || !term[property].trim()) {
                throw new Error(`${label} is missing a non-empty '${property}'.`);
            }
        }

        if (termIds.has(term.id)) {
            throw new Error(`Taxonomy contains duplicate term id '${term.id}'.`);
        }

        termIds.add(term.id);

    });

    return taxonomy;

}

/**
 * Load and validate one exact taxonomy asset version.
 *
 * @param {object} options
 * @param {string} options.id Taxonomy identity.
 * @param {number} options.version Exact taxonomy version.
 * @param {Function} [options.fetchImpl] Optional fetch implementation for tests.
 * @returns {Promise<object>} The generic asset-loader record.
 */
export async function loadTaxonomy({ id, version, fetchImpl }) {

    const record = await loadAsset({
        assetType: "taxonomy",
        id,
        version,
        fetchImpl
    });

    validateTaxonomyAsset(record.content);
    return record;

}
