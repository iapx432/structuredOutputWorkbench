import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { retrieveExperimentTaxonomy } from "../js/assets/experimentTaxonomyRetrieval.js";
import { composeExternalRequest } from "../js/interpretation/externalRequestComposer.js";
import { resolveReferenceContextValues } from "../js/interpretation/referenceContext.js";

const fetchLocalAsset = async url => {
    try {
        const source = await readFile(fileURLToPath(url), "utf8");
        return { ok: true, status: 200, statusText: "OK", text: async () => source };
    }
    catch (error) {
        return { ok: false, status: 404, statusText: error.message, text: async () => "" };
    }
};

const resolve = version => loadAndResolveExperiment(
    { id: "guidance-isolation", version },
    { fetchImpl: fetchLocalAsset }
);

const [e9, e10] = await Promise.all([resolve(9), resolve(10)]);
const question = "I want to travel to Welwyn Garden City with my friend James in 20 minutes time.";

assert.equal(retrieveExperimentTaxonomy({ resolvedExperiment: e9, question }), null);
console.log("PASS: experiments without a taxonomy asset, including E@9, skip retrieval entirely.");

const retrieval = retrieveExperimentTaxonomy({ resolvedExperiment: e10, question });
assert.equal(retrieval.strategy, "lexical");
assert.equal(retrieval.strategyVersion, 1);
assert.equal(retrieval.taxonomy.id, "journey-interpreter");
assert.equal(retrieval.taxonomy.version, 1);
assert.equal(retrieval.candidateCount, 14);
assert.ok(retrieval.selectedCount > 0);
assert.ok(retrieval.selectedTerms.some(term => term.id === "t-7"));
const defaultNone = retrieveExperimentTaxonomy({
    resolvedExperiment: {
        experiment: {
            id: "taxonomy-default-none",
            assets: { taxonomy: { id: "journey-interpreter", version: 1 } }
        },
        assets: { taxonomy: e10.assets.taxonomy }
    },
    question
});
assert.equal(defaultNone.strategy, "none");
assert.equal(defaultNone.selectedCount, 14);
console.log("PASS: an Experiment that references taxonomy but omits a retrieval strategy defaults to 'none'.");

const synonymOnlyMatch = retrieveExperimentTaxonomy({
    resolvedExperiment: e10,
    question: "highway"
});
assert.equal(synonymOnlyMatch.selectedTerms.some(term => term.id === "t-1"), false,
    "The lexical strategy must not use synonym-only matches.");
console.log("PASS: E@10 produces a per-Question retrieval snapshot using the manifest-pinned lexical strategy.");

assert.throws(() => retrieveExperimentTaxonomy({
    resolvedExperiment: {
        experiment: {
            id: "bad-retrieval",
            retrieval: { taxonomy: { strategy: "vector" } },
            assets: { taxonomy: { id: "journey-interpreter", version: 1 } }
        },
        assets: { taxonomy: e10.assets.taxonomy }
    },
    question
}), /unsupported taxonomy retrieval strategy 'vector'/);
console.log("PASS: unsupported manifest strategies fail explicitly rather than silently changing retrieval behaviour.");

// E@10 adds retrieval diagnostics only. Its actual StructuredOutput prompt
// must remain byte-for-byte equivalent to E@9 for the same mode and runtime.
const fixedNow = new Date("2026-12-14T12:00:00.000Z");
const e9Values = resolveReferenceContextValues(e9.assets.referenceContext, { now: fixedNow });
const e10Values = resolveReferenceContextValues(e10.assets.referenceContext, { now: fixedNow });
const e9Request = composeExternalRequest({
    resolvedExperiment: e9,
    userQuestion: question,
    mode: "schema",
    runtimeContext: { now: fixedNow, values: e9Values }
});
const e10Request = composeExternalRequest({
    resolvedExperiment: e10,
    userQuestion: question,
    mode: "schema",
    runtimeContext: { now: fixedNow, values: e10Values }
});
assert.deepEqual(e10Request.messages, e9Request.messages);
assert.deepEqual(e10Request.providerOptions, e9Request.providerOptions);
console.log("PASS: E@10 taxonomy retrieval is diagnostic-only; composed StructuredOutput messages and provider options remain identical to E@9.");
