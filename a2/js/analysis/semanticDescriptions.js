/* =========================================
   Semantic property descriptions

   Resolves the exact semantics assets which were active
   for the selected executions and extracts their
   propertyMeanings for the property-group popups.

   Asset loading is isolated so this module can be tested
   without Neo4j or an LLM.
========================================= */

import { loadAsset as loadDefaultAsset } from "../assets/assetLoader.js";


function parseJsonObject(value, description) {
    if (value === null || value === undefined || value === "") return {};
    if (typeof value === "object" && !Array.isArray(value)) return value;
    if (typeof value !== "string") return {};

    try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? parsed
            : {};
    }
    catch (error) {
        throw new Error(`${description} is not valid JSON: ${error.message}`);
    }
}


function isAssetReference(reference) {
    return Boolean(
        reference &&
        typeof reference.id === "string" &&
        reference.id.trim() &&
        Number.isSafeInteger(Number(reference.version)) &&
        Number(reference.version) >= 1
    );
}


/**
 * Return the distinct semantics assets which actually contributed to
 * the selected executions' static interpretation context.
 *
 * Older execution records may not have sourceAssetsJson. In that case,
 * assetReferencesJson is used only for Semantics/Schema modes, where the
 * semantics asset was active.
 */
export function collectActiveSemanticAssetReferences(executionRows = []) {
    if (!Array.isArray(executionRows)) {
        throw new TypeError("Execution rows must be an array.");
    }

    const references = new Map();

    for (const row of executionRows) {
        const staticSources = parseJsonObject(
            row?.staticSourceAssetsJson,
            "Static source asset references"
        );

        let semanticsReference = staticSources.semantics;

        if (!isAssetReference(semanticsReference) && ["semantics", "schema"].includes(row?.mode)) {
            const assetReferences = parseJsonObject(
                row?.assetReferencesJson,
                "Execution asset references"
            );
            semanticsReference = assetReferences.semantics;
        }

        if (!isAssetReference(semanticsReference)) continue;

        const reference = {
            id: semanticsReference.id,
            version: Number(semanticsReference.version)
        };
        const key = `${reference.id}@${reference.version}`;
        references.set(key, reference);
    }

    return [...references.values()].sort((left, right) =>
        left.id.localeCompare(right.id) || left.version - right.version
    );
}


function buildDescriptionIndex(loadedAssets) {
    const descriptionsByProperty = new Map();

    for (const { reference, content } of loadedAssets) {
        const meanings = Array.isArray(content?.propertyMeanings)
            ? content.propertyMeanings
            : [];

        for (const meaning of meanings) {
            if (
                typeof meaning?.property !== "string" ||
                typeof meaning?.description !== "string" ||
                !meaning.description.trim()
            ) {
                continue;
            }

            const entries = descriptionsByProperty.get(meaning.property) ?? [];
            entries.push({
                id: reference.id,
                version: reference.version,
                description: meaning.description.trim()
            });
            descriptionsByProperty.set(meaning.property, entries);
        }
    }

    const result = {};

    for (const [propertyName, entries] of descriptionsByProperty) {
        const distinctDescriptions = new Map();
        for (const entry of entries) {
            const existing = distinctDescriptions.get(entry.description) ?? [];
            existing.push(entry);
            distinctDescriptions.set(entry.description, existing);
        }

        const variants = [...distinctDescriptions.entries()];
        result[propertyName] = variants.length === 1
            ? variants[0][0]
            : variants.map(([description, sources]) => {
                const sourceLabels = sources
                    .map(source => `${source.id} v${source.version}`)
                    .join(", ");
                return `Semantics (${sourceLabels}): ${description}`;
            }).join("\n");
    }

    return result;
}


/**
 * Load the exact active semantics assets and return their property meanings.
 * Individual asset-load failures are returned as diagnostics so a missing
 * semantics file does not prevent the Analysis workspace from rendering.
 */
export async function loadSemanticPropertyDescriptions(
    executionRows = [],
    options = {}
) {
    const loadAsset = options.loadAsset ?? loadDefaultAsset;
    if (typeof loadAsset !== "function") {
        throw new TypeError("A semantics asset loader function is required.");
    }

    const references = collectActiveSemanticAssetReferences(executionRows);
    const loadedResults = await Promise.all(references.map(async reference => {
        try {
            const asset = await loadAsset({
                assetType: "semantics",
                id: reference.id,
                version: reference.version
            });
            return { reference, content: asset?.content ?? asset };
        }
        catch (error) {
            return { reference, error };
        }
    }));

    const loadedAssets = loadedResults.filter(result => !result.error);
    const errors = loadedResults
        .filter(result => result.error)
        .map(result => ({
            reference: result.reference,
            message: result.error.message ?? String(result.error)
        }));

    return {
        descriptions: buildDescriptionIndex(loadedAssets),
        references,
        errors
    };
}
