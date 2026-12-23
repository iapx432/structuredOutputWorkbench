import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
    createExperimentContext,
    toResolvedExperimentSnapshot
} from "../js/experiment/experimentContext.js";
import {
    EXPERIMENT_CATALOGUE,
    getExperimentReferenceKey
} from "../js/assets/experimentCatalogue.js";

function createResolvedExperiment({ id, version, name = `${id} v${version}` }) {
    return {
        experiment: { id, version, name, description: "Test experiment." },
        assets: { schema: { id: "test-schema", version: 1 } },
        references: { schema: { assetType: "schema", id: "test-schema", version: 1 } }
    };
}

async function testCatalogueContainsFifteenUniqueCurrentManifests() {
    assert.equal(EXPERIMENT_CATALOGUE.length, 15);
    assert.deepEqual(
        EXPERIMENT_CATALOGUE.map(({ id, version }) => getExperimentReferenceKey({ id, version })),
        [
            "journey-baseline@1",
            "journey-baseline@2",
            "journey-baseline@3",
            "journey-baseline@4",
            "guidance-isolation@1",
            "guidance-isolation@2",
            "guidance-isolation@3",
            "guidance-isolation@4",
            "guidance-isolation@5",
            "guidance-isolation@6",
            "guidance-isolation@7",
            "guidance-isolation@8",
            "guidance-isolation@9",
            "guidance-isolation@10",
            "guidance-isolation@11"
        ]
    );
    assert.equal(new Set(EXPERIMENT_CATALOGUE.map(getExperimentReferenceKey)).size, 15);
}

async function testContextStartsUnselectedAndPublishesSelection() {
    const events = [];
    const context = createExperimentContext({
        availableExperiments: EXPERIMENT_CATALOGUE,
        resolveExperiment: async reference => createResolvedExperiment(reference)
    });
    context.subscribe(event => events.push(event.type));

    assert.equal(context.getCurrent(), null);
    assert.equal(context.isLoading(), false);

    const selected = await context.select({ id: "journey-baseline", version: 4 });

    assert.equal(selected.id, "journey-baseline");
    assert.equal(selected.version, 4);
    assert.equal(selected.name, "journey-baseline v4");
    assert.equal(context.getCurrent(), selected);
    assert.deepEqual(events, ["loading", "selected"]);
}

async function testResolvedContextIsDeeplyImmutable() {
    const context = createExperimentContext({
        availableExperiments: EXPERIMENT_CATALOGUE,
        resolveExperiment: async reference => createResolvedExperiment(reference)
    });

    const selected = await context.select({ id: "journey-baseline", version: 2 });

    assert.ok(Object.isFrozen(selected));
    assert.ok(Object.isFrozen(selected.manifest));
    assert.ok(Object.isFrozen(selected.assets));
    assert.ok(Object.isFrozen(selected.assets.schema));
    assert.ok(Object.isFrozen(selected.references));
    assert.throws(() => {
        selected.assets.schema.version = 99;
    }, TypeError);
}

async function testFailedSelectionRetainsPreviousContext() {
    const context = createExperimentContext({
        availableExperiments: EXPERIMENT_CATALOGUE,
        resolveExperiment: async reference => {
            if (reference.version === 3) {
                throw new Error("Manifest fetch failed.");
            }
            return createResolvedExperiment(reference);
        }
    });

    const original = await context.select({ id: "journey-baseline", version: 4 });
    await assert.rejects(
        context.select({ id: "journey-baseline", version: 3 }),
        /Manifest fetch failed/
    );

    assert.equal(context.getCurrent(), original);
    assert.equal(context.isLoading(), false);
    assert.match(context.getLastError().message, /Manifest fetch failed/);
}

async function testUnknownExperimentCannotBeSelected() {
    let resolveCount = 0;
    const context = createExperimentContext({
        availableExperiments: EXPERIMENT_CATALOGUE,
        resolveExperiment: async reference => {
            resolveCount++;
            return createResolvedExperiment(reference);
        }
    });

    await assert.rejects(
        context.select({ id: "unknown-experiment", version: 1 }),
        /not in the workspace catalogue/
    );
    assert.equal(resolveCount, 0);
    assert.equal(context.getCurrent(), null);
}

async function testLatestConcurrentSelectionWins() {
    let resolveVersionThree;
    let resolveVersionFour;
    const context = createExperimentContext({
        availableExperiments: EXPERIMENT_CATALOGUE,
        resolveExperiment: reference => new Promise(resolve => {
            if (reference.version === 3) {
                resolveVersionThree = () => resolve(createResolvedExperiment(reference));
            }
            else {
                resolveVersionFour = () => resolve(createResolvedExperiment(reference));
            }
        })
    });

    const first = context.select({ id: "journey-baseline", version: 3 });
    const second = context.select({ id: "journey-baseline", version: 4 });

    resolveVersionFour();
    const selected = await second;
    resolveVersionThree();
    const superseded = await first;

    assert.equal(selected.version, 4);
    assert.equal(superseded.status, "superseded");
    assert.equal(context.getCurrent().version, 4);
}

async function testSelectedWorkspaceExperimentIsTheExecutionSource() {
    const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
    const ui = await readFile(new URL("../js/ui/ui.js", import.meta.url), "utf8");
    const app = await readFile(new URL("../js/app.js", import.meta.url), "utf8");

    assert.match(html, /<div id="execution-control-row"[^>]*>[\s\S]*?id="current-experiment-context"[\s\S]*?id="current-experiment-select"[\s\S]*?id="status"/);
    assert.match(ui, /currentExperimentSelect:\s*document\.getElementById\("current-experiment-select"\)/);
    assert.match(app, /currentExperimentContext\.select\(reference\)/);
    assert.match(app, /initializeExperimentContext\(\)/);
    assert.match(app, /experimentContextReady/);

    // The startup configuration only chooses the initial workspace context.
    assert.match(app, /const defaultReference = CONFIG\.execution\?\.externalExperiment/);
    assert.doesNotMatch(app, /const experimentReference = CONFIG\.execution\?\.externalExperiment/);
    assert.doesNotMatch(app, /loadAndResolveExperiment/);

    // Each Question batch adapts the selected context once and uses that
    // resolved snapshot for all requests and execution records in the batch.
    assert.match(app, /toResolvedExperimentSnapshot\(\s*currentExperimentContext\.getCurrent\(\)\s*\)/);
    assert.match(app, /resolvedExperiment = resolvedExperimentSnapshot/);
    assert.match(app, /retrieveExperimentTaxonomy\(\s*\{\s*resolvedExperiment,\s*question:\s*userQuestion\s*\}\s*\)/);
    assert.match(app, /taxonomyRetrieval\s*\)/);
    assert.match(app, /console\.info\("Taxonomy Retrieval"/);
    assert.match(app, /Question execution context captured/);
    assert.doesNotMatch(app, /isSelectedExperimentConfiguredForExecution/);
}

async function testResolvedExperimentSnapshotRetainsSelectedAssetsAndIdentity() {
    const context = createExperimentContext({
        availableExperiments: EXPERIMENT_CATALOGUE,
        resolveExperiment: async reference => createResolvedExperiment(reference)
    });

    const selected = await context.select({ id: "journey-baseline", version: 3 });
    const resolved = toResolvedExperimentSnapshot(selected);

    assert.equal(resolved.experiment.id, "journey-baseline");
    assert.equal(resolved.experiment.version, 3);
    assert.strictEqual(resolved.assets, selected.assets);
    assert.strictEqual(resolved.references, selected.references);
    assert.ok(Object.isFrozen(resolved));
    assert.ok(Object.isFrozen(resolved.assets));

    await context.select({ id: "journey-baseline", version: 4 });

    // The earlier execution snapshot remains tied to the earlier selection.
    assert.equal(resolved.experiment.version, 3);
    assert.equal(context.getCurrent().version, 4);

    assert.throws(
        () => toResolvedExperimentSnapshot(null),
        /valid Current Experiment context/
    );
}

await testCatalogueContainsFifteenUniqueCurrentManifests();
await testContextStartsUnselectedAndPublishesSelection();
await testResolvedContextIsDeeplyImmutable();
await testFailedSelectionRetainsPreviousContext();
await testUnknownExperimentCannotBeSelected();
await testLatestConcurrentSelectionWins();
await testSelectedWorkspaceExperimentIsTheExecutionSource();
await testResolvedExperimentSnapshotRetainsSelectedAssetsAndIdentity();

console.log("PASS: Current Experiment selection, immutable execution snapshots and Question execution context wiring.");
