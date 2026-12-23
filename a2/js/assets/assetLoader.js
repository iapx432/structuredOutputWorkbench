/* =========================================
   Asset Loader

   Loads one exact asset version using the
   filename convention and registry metadata.

   JSON assets are parsed as JSON. Markdown
   assets are returned as text. In both cases,
   the embedded identity is checked against
   the requested id and version.
========================================= */

import {
    getAssetTypeDefinition,
    buildAssetFileName,
    buildAssetUrl
} from "./assetRegistry.js";

function readMarkdownIdentity(markdown, fileName) {

    const idMatch = markdown.match(/^Asset ID:\s*`?([^`\r\n]+)`?\s*$/m);
    const versionMatch = markdown.match(/^Version:\s*`?(\d+)`?\s*$/m);

    if (!idMatch || !versionMatch) {
        throw new Error(
            `Markdown asset metadata is missing or invalid: ${fileName}. ` +
            "Expected 'Asset ID:' and 'Version:' metadata lines."
        );
    }

    return {
        id: idMatch[1].trim(),
        version: Number(versionMatch[1])
    };

}

function validateAssetIdentity({ assetType, id, version, content, fileName }) {

    let actualIdentity;

    if (typeof content === "string") {
        actualIdentity = readMarkdownIdentity(content, fileName);
    }
    else {
        if (!content || typeof content !== "object" || Array.isArray(content)) {
            throw new Error(`Asset root must be an object: ${fileName}`);
        }

        actualIdentity = {
            id: content.id,
            version: content.version
        };
    }

    if (actualIdentity.id !== id || actualIdentity.version !== version) {
        throw new Error(
            `Asset identity mismatch in ${fileName}. ` +
            `Requested ${assetType} ${id} v${version}; ` +
            `file declares ${actualIdentity.id ?? "<missing>"} ` +
            `v${actualIdentity.version ?? "<missing>"}.`
        );
    }

}

/**
 * Load an exact asset version.
 *
 * @param {object} options
 * @param {string} options.assetType Logical role from ASSET_TYPES.
 * @param {string} options.id Asset identity.
 * @param {number} options.version Exact asset version.
 * @param {Function} [options.fetchImpl] Optional fetch implementation for tests.
 * @returns {Promise<{assetType:string,id:string,version:number,fileName:string,url:string,content:object|string}>}
 */
export async function loadAsset({
    assetType,
    id,
    version,
    fetchImpl = globalThis.fetch
}) {

    const definition = getAssetTypeDefinition(assetType);
    const fileName = buildAssetFileName({ assetType, id, version });
    const assetUrl = buildAssetUrl({ assetType, id, version });

    if (typeof fetchImpl !== "function") {
        throw new Error("Asset loading requires the Fetch API.");
    }

    let response;

    try {
        response = await fetchImpl(assetUrl.href, {
            cache: "no-cache"
        });
    }
    catch (error) {
        throw new Error(
            `Failed to fetch asset ${fileName}: ${error.message ?? String(error)}`
        );
    }

    if (!response?.ok) {
        const status = response?.status ?? "unknown";
        const statusText = response?.statusText ?? "";
        throw new Error(
            `Could not load asset ${fileName}: HTTP ${status} ${statusText}`.trim()
        );
    }

    const sourceText = await response.text();
    let content;

    if (definition.format === "json") {
        try {
            content = JSON.parse(sourceText);
        }
        catch (error) {
            throw new Error(
                `Invalid JSON in asset ${fileName}: ${error.message}`
            );
        }
    }
    else {
        content = sourceText;
    }

    validateAssetIdentity({
        assetType,
        id,
        version,
        content,
        fileName
    });

    return {
        assetType,
        id,
        version,
        fileName,
        url: assetUrl.href,
        content
    };

}
