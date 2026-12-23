import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { EXPERIMENT_CATALOGUE } from "../js/assets/experimentCatalogue.js";
import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";

const fetchLocalAsset = async url => {
    try {
        const source = await readFile(fileURLToPath(url), "utf8");
        return {
            ok: true,
            status: 200,
            statusText: "OK",
            text: async () => source
        };
    }
    catch (error) {
        return {
            ok: false,
            status: 404,
            statusText: error.message,
            text: async () => ""
        };
    }
};

for (const reference of EXPERIMENT_CATALOGUE) {
    const resolved = await loadAndResolveExperiment(reference, {
        fetchImpl: fetchLocalAsset
    });

    assert.equal(resolved.experiment.id, reference.id);
    assert.equal(resolved.experiment.version, reference.version);
    assert.ok(resolved.assets.modelConfig, `Missing model config for v${reference.version}`);
    assert.ok(resolved.assets.schema, `Missing schema for v${reference.version}`);
    assert.ok(resolved.assets.guidance, `Missing guidance for v${reference.version}`);
    assert.ok(resolved.assets.semantics, `Missing semantics for v${reference.version}`);
    assert.ok(resolved.assets.questionSet, `Missing question set for v${reference.version}`);
}

console.log(`PASS: all ${EXPERIMENT_CATALOGUE.length} catalogue experiments and their referenced assets resolve.`);
