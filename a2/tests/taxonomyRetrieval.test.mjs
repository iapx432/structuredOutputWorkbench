import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { loadTaxonomy, validateTaxonomyAsset } from "../js/assets/taxonomy.js";
import { retrieveTaxonomyTerms } from "../js/assets/taxonomyRetrieval.js";
import { resolveExperimentAssets, loadAndResolveExperiment } from "../js/assets/assetResolver.js";
import { EXPERIMENT_CATALOGUE } from "../js/assets/experimentCatalogue.js";

async function fetchLocalAsset(url) {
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
}

const taxonomyRecord = await loadTaxonomy({
    id: "journey-interpreter",
    version: 1,
    fetchImpl: fetchLocalAsset
});
const taxonomy = taxonomyRecord.content;

assert.equal(taxonomyRecord.assetType, "taxonomy");
assert.equal(taxonomyRecord.id, "journey-interpreter");
assert.equal(taxonomyRecord.version, 1);
assert.equal(taxonomy.terms.length, 14);
for (const term of taxonomy.terms) {
    for (const property of ["id", "canonicalName", "description"]) {
        assert.equal(typeof term[property], "string", `Term ${term.id} must retain ${property}.`);
        assert.ok(term[property].trim());
    }
}
assert.deepEqual(taxonomy.terms[0].synonyms, ["street", "highway"]);
assert.equal(taxonomy.terms[0].form, "noun");
assert.equal(taxonomy.terms[1].form, "verb");
console.log("PASS: exact taxonomy asset version loads all 14 terms and preserves additional descriptive properties.");

assert.throws(
    () => validateTaxonomyAsset({
        id: "test",
        version: 1,
        terms: [
            { id: "t-1", canonicalName: "Road", description: "A road." },
            { id: "t-1", canonicalName: "Street", description: "A street." }
        ]
    }),
    /duplicate term id/
);
assert.throws(
    () => validateTaxonomyAsset({
        id: "test",
        version: 1,
        terms: [{ id: "t-1", canonicalName: "Road" }]
    }),
    /description/
);
console.log("PASS: taxonomy validation rejects duplicate identities and incomplete term definitions while allowing additional properties.");

const all = retrieveTaxonomyTerms({
    question: "Can a road be used by cars?",
    taxonomy,
    strategy: "none"
});
assert.equal(all.strategy, "none");
assert.equal(all.candidateCount, taxonomy.terms.length);
assert.equal(all.selectedCount, taxonomy.terms.length);
assert.deepEqual(all.selectedTerms, taxonomy.terms);
assert.deepEqual(all.matches, []);
console.log("PASS: strategy 'none' returns the complete taxonomy without filtering.");

const lexical = retrieveTaxonomyTerms({
    question: "Can a road be used by cars?",
    taxonomy,
    strategy: "lexical"
});
assert.equal(lexical.strategy, "lexical");
assert.equal(lexical.strategyVersion, 1);
assert.equal(lexical.candidateCount, taxonomy.terms.length);
assert.ok(lexical.selectedCount > 0);
assert.ok(lexical.selectedTerms.some(term => term.id === "t-1"));
const roadMatch = lexical.matches.find(match => match.termId === "t-1");
assert.ok(roadMatch);
assert.ok(roadMatch.matchedFields.includes("canonicalName"));
assert.ok(roadMatch.matchedFields.includes("description"));
assert.ok(roadMatch.matchedTokens.includes("road"));
assert.ok(roadMatch.matchedTokens.includes("cars"));
// Additional properties remain on selected source terms but are not yet
// consulted by lexical matching.
assert.deepEqual(lexical.selectedTerms.find(term => term.id === "t-1").synonyms, ["street", "highway"]);
console.log(`PASS: lexical retrieval selects ${lexical.selectedCount} of ${lexical.candidateCount} terms with inspectable evidence; additional properties are preserved but unused.`);

const noMatch = retrieveTaxonomyTerms({
    question: "quartz isotope spectroscopy",
    taxonomy,
    strategy: "lexical"
});
assert.equal(noMatch.selectedCount, 0);
assert.deepEqual(noMatch.selectedTerms, []);
console.log("PASS: lexical retrieval returns no terms when there is no content-word overlap.");

assert.throws(
    () => retrieveTaxonomyTerms({ question: "Road", taxonomy, strategy: "vector" }),
    /Unknown taxonomy retrieval strategy/
);
assert.throws(
    () => retrieveTaxonomyTerms({ question: 42, taxonomy, strategy: "none" }),
    /requires question text/
);
console.log("PASS: retrieval interface rejects unknown strategies and invalid Question inputs.");

// Taxonomy remains an optional and independently resolved Experiment asset.
const resolved = await resolveExperimentAssets({
    id: "taxonomy-resolution-test",
    version: 1,
    assets: {
        taxonomy: { id: "journey-interpreter", version: 1 }
    }
}, { fetchImpl: fetchLocalAsset });
assert.equal(resolved.assets.taxonomy.id, "journey-interpreter");
assert.equal(resolved.references.taxonomy.assetType, "taxonomy");
assert.equal(resolved.references.taxonomy.version, 1);
console.log("PASS: an Experiment can resolve an exact taxonomy version as an optional asset.");

const e9 = await loadAndResolveExperiment(
    { id: "guidance-isolation", version: 9 },
    { fetchImpl: fetchLocalAsset }
);
assert.equal(Object.hasOwn(e9.assets, "taxonomy"), false);
console.log("PASS: E@9 remains unchanged and does not resolve a taxonomy asset.");

const e10Reference = EXPERIMENT_CATALOGUE.find(item =>
    item.id === "guidance-isolation" && item.version === 10
);
assert.ok(e10Reference, "E@10 must be available in the experiment catalogue.");
const e10 = await loadAndResolveExperiment(e10Reference, { fetchImpl: fetchLocalAsset });
assert.equal(e10.references.taxonomy.id, "journey-interpreter");
assert.equal(e10.references.taxonomy.version, 1);
assert.equal(e10.experiment.retrieval.taxonomy.strategy, "lexical");
console.log("PASS: E@10 pins taxonomy v1 and the lexical retrieval strategy.");
