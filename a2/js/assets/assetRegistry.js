/* =========================================
   Asset Registry

   Maps logical asset roles to their on-disk
   directories and filename conventions.

   The registry does not load or interpret assets.
========================================= */

export const ASSET_TYPES = Object.freeze({
    experiment: {
        directory: "experiments",
        filenameType: "experiment",
        extension: "json",
        format: "json"
    },
    modelConfig: {
        directory: "models",
        filenameType: "model-config",
        extension: "json",
        format: "json"
    },
    schema: {
        directory: "schemas",
        filenameType: "schema",
        extension: "json",
        format: "json"
    },
    guidance: {
        directory: "guidance",
        filenameType: "guidance",
        extension: "md",
        format: "text"
    },
    semantics: {
        directory: "semantics",
        filenameType: "semantics",
        extension: "json",
        format: "json"
    },
    taxonomy: {
        directory: "taxonomies",
        filenameType: "taxonomy",
        extension: "json",
        format: "json"
    },
    examples: {
        directory: "examples",
        filenameType: "examples",
        extension: "json",
        format: "json"
    },
    referenceContext: {
        directory: "reference-context",
        filenameType: "reference-context",
        extension: "json",
        format: "json"
    },
    questionSet: {
        directory: "questions",
        filenameType: "questions",
        extension: "json",
        format: "json"
    }
});

const ASSET_ID_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

export function getAssetTypeDefinition(assetType) {

    const definition = ASSET_TYPES[assetType];

    if (!definition) {
        throw new Error(`Unknown asset type: ${assetType}`);
    }

    return definition;

}

export function buildAssetFileName({ assetType, id, version }) {

    const definition = getAssetTypeDefinition(assetType);

    if (typeof id !== "string" || !ASSET_ID_PATTERN.test(id)) {
        throw new Error(`Invalid asset id for ${assetType}: ${id}`);
    }

    if (!Number.isSafeInteger(version) || version < 1) {
        throw new Error(`Invalid asset version for ${assetType} ${id}: ${version}`);
    }

    return `${id}.v${version}.${definition.filenameType}.${definition.extension}`;

}

export function buildAssetUrl({ assetType, id, version }) {

    const definition = getAssetTypeDefinition(assetType);
    const fileName = buildAssetFileName({ assetType, id, version });

    return new URL(`./${definition.directory}/${fileName}`, import.meta.url);

}
