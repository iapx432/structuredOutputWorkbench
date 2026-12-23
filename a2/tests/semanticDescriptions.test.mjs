import assert from "node:assert/strict";

import {
    collectActiveSemanticAssetReferences,
    loadSemanticPropertyDescriptions
} from "../js/analysis/semanticDescriptions.js";

const rows = [
    {
        mode: "schema",
        staticSourceAssetsJson: JSON.stringify({
            schema: { id: "journey-interpreter", version: 2 },
            semantics: { assetType: "semantics", id: "journey-interpreter", version: 2 }
        })
    },
    {
        mode: "semantics",
        staticSourceAssetsJson: {
            semantics: { assetType: "semantics", id: "journey-interpreter", version: 2 }
        }
    },
    {
        // Legacy records may have assetReferencesJson but not sourceAssetsJson.
        mode: "schema",
        staticSourceAssetsJson: null,
        assetReferencesJson: JSON.stringify({
            semantics: { id: "journey-interpreter", version: 1 }
        })
    },
    {
        // The manifest may reference semantics without the execution having used it.
        mode: "instructions",
        staticSourceAssetsJson: "{}",
        assetReferencesJson: JSON.stringify({
            semantics: { id: "journey-interpreter", version: 3 }
        })
    },
    {
        mode: "reasoning",
        assetReferencesJson: JSON.stringify({
            semantics: { id: "journey-interpreter", version: 4 }
        })
    }
];

assert.deepEqual(
    collectActiveSemanticAssetReferences(rows),
    [
        { id: "journey-interpreter", version: 1 },
        { id: "journey-interpreter", version: 2 }
    ]
);

const loadCalls = [];
const result = await loadSemanticPropertyDescriptions(rows, {
    loadAsset: async reference => {
        loadCalls.push(reference);
        return {
            content: {
                propertyMeanings: [
                    {
                        property: "locationName",
                        description: reference.version === 1
                            ? "The v1 location meaning."
                            : "The v2 location meaning."
                    },
                    {
                        property: "time",
                        description: "The interpreted date and time."
                    }
                ]
            }
        };
    }
});

assert.deepEqual(loadCalls, [
    { assetType: "semantics", id: "journey-interpreter", version: 1 },
    { assetType: "semantics", id: "journey-interpreter", version: 2 }
]);
assert.match(result.descriptions.locationName, /journey-interpreter v1\): The v1 location meaning\./);
assert.match(result.descriptions.locationName, /journey-interpreter v2\): The v2 location meaning\./);
assert.equal(result.descriptions.time, "The interpreted date and time.");
assert.deepEqual(result.errors, []);
console.log("PASS: active semantics references are deduplicated and property meanings are loaded by exact asset version.");

const identicalResult = await loadSemanticPropertyDescriptions(rows.slice(0, 3), {
    loadAsset: async () => ({
        content: {
            propertyMeanings: [{
                property: "locationName",
                description: "The name, address or geographical description of the location relevant to the user's question."
            }]
        }
    })
});
assert.equal(
    identicalResult.descriptions.locationName,
    "The name, address or geographical description of the location relevant to the user's question."
);
console.log("PASS: identical semantic descriptions across versions are shown once without unnecessary version labels.");

const failedLoad = await loadSemanticPropertyDescriptions(rows.slice(0, 1), {
    loadAsset: async () => { throw new Error("Asset unavailable"); }
});
assert.deepEqual(failedLoad.descriptions, {});
assert.equal(failedLoad.errors.length, 1);
assert.match(failedLoad.errors[0].message, /Asset unavailable/);
console.log("PASS: missing semantics assets are reported without preventing the analysis model from being built.");

assert.throws(
    () => collectActiveSemanticAssetReferences({}),
    /Execution rows must be an array/
);
console.log("PASS: semantic reference collection validates its input.");
