import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { startTestApp } from "./helpers/appFixture.mjs";
import { sampleDomain } from "./helpers/domainFixture.mjs";
import { assetTypes } from "../js/asset/assetTypeRegistry.js";

const track = app => app.get("breadcrumb-track");
const label = node => node.getAttribute("aria-label");
const path = app => track(app).children.map(segment => label(segment.children[0]));
const popup = app => app.get("breadcrumb-children");
async function choose(app, depth, name) {
    track(app).children[depth].children[1].dispatch("click");
    const option = popup(app).children.find(row => label(row) === name);
    assert.ok(option, `Expected child ${name}`);
    option.dispatch("click");
    await app.settle();
}
const domains = () => [sampleDomain(1, "journeyAssist", "active"), sampleDomain(2, "other", "draft"), sampleDomain(3, "retired", "inactive")];

test("Domain > Assets > type: fixed icon contexts, no invented named instances and no graph operations", async () => {
    const app = startTestApp(domains());
    await app.enter();
    assert.equal(app.get("asset-workspace").hidden, true);
    await choose(app, 0, "journeyAssist");
    const count = app.domain.calls.length;
    track(app).children[1].children[1].dispatch("click");
    assert.deepEqual(popup(app).children.map(label), ["Assets", "Texts", "Experiments"]);
    popup(app).children[0].dispatch("click");
    assert.deepEqual(path(app), ["Domains", "journeyAssist", "Assets"]);
    assert.equal(app.get("asset-workspace").hidden, false);
    assert.equal(app.get("domain-actions-panel").hidden, true);
    assert.equal(app.get("domain-detail-panel").hidden, true);
    assert.equal(app.get("asset-identity-editor").hidden, true);
    assert.equal(track(app).children[2].children[0].children[0].children[1].getAttribute("href"),
        "./assets/icons/icon-concept-asset.svg#glyph");
    track(app).children[2].children[1].dispatch("click");
    assert.deepEqual(popup(app).children.map(label), [
        "Ontology", "Semantics", "Schema", "Standards", "Taxonomy", "Policy", "Guidance", "Examples"
    ]);
    popup(app).children.find(row => label(row) === "Semantics").dispatch("click");
    assert.deepEqual(path(app), ["Domains", "journeyAssist", "Assets", "Semantics"]);
    const typeSegment = track(app).children[3];
    assert.equal(typeSegment.children.length, 1);
    assert.equal(typeSegment.children[0].children.length, 1); // icon only
    assert.equal(app.get("asset-heading").textContent, "Semantics");
    assert.equal(app.get("asset-identity-editor").hidden, false);
    assert.equal(app.get("asset-field-name").readOnly, false);
    assert.match(app.get("asset-editor-note").textContent, /not saved/);
    assert.equal(app.domain.calls.length, count);
    assert.equal(app.state.nodes[0].schemaVersion, 2);
});

test("all collection and asset type explanations are shared by picker and path", async () => {
    const app = startTestApp(domains());
    await app.enter();
    await choose(app, 0, "journeyAssist");
    const count = app.domain.calls.length;
    const checkExplanation = (button, name, expected) => {
        assert.ok(button.title.startsWith(name + ": "));
        assert.match(button.title, expected);
        assert.equal(button.getAttribute("aria-description"), button.title);
        return button.title;
    };
    for (const [name, expected] of [
        ["Assets", /Reusable design material/],
        ["Texts", /own corpus/],
        ["Experiments", /Sealing freezes/]
    ]) {
        track(app).children[1].children[1].dispatch("click");
        const option = popup(app).children.find(row => label(row) === name);
        const explanation = checkExplanation(option, name, expected);
        option.dispatch("click");
        await app.settle();
        assert.equal(checkExplanation(track(app).children[2].children[0], name, expected), explanation);
    }
    await choose(app, 1, "Assets");
    const distinctions = {
        ontology: /right concepts/,
        semantics: /semantically wrong/,
        schema: /does not, by itself/,
        standards: /authored once and adopted/,
        taxonomy: /language used to describe/,
        policy: /must, may or must not do/,
        guidance: /how the model can approach interpretation/,
        examples: /not observations/
    };
    for (const type of assetTypes) {
        track(app).children[2].children[1].dispatch("click");
        const option = popup(app).children.find(row => label(row) === type.label);
        const explanation = checkExplanation(option, type.label, distinctions[type.assetType]);
        assert.equal(explanation, type.label + ": " + type.description);
        option.dispatch("click");
        await app.settle();
        assert.equal(checkExplanation(track(app).children[3].children[0], type.label, distinctions[type.assetType]), explanation);
    }
    assert.equal(app.domain.calls.length, count);
    assert.equal(app.state.nodes[0].schemaVersion, 2);
});

test("Standards uses its supplied icon and logical path without graph operations", async () => {
    const app = startTestApp(domains());
    await app.enter();
    await choose(app, 0, "journeyAssist");
    const count = app.domain.calls.length;
    await choose(app, 1, "Assets");
    await choose(app, 2, "Standards");
    assert.deepEqual(path(app), ["Domains", "journeyAssist", "Assets", "Standards"]);
    const segment = track(app).children[3];
    assert.equal(segment.children.length, 1);
    assert.equal(segment.children[0].children[0].children[1].getAttribute("href"),
        "./assets/icons/icon-concept-standards.svg#glyph");
    assert.equal(app.get("working-context-path").textContent,
        "[{ domain.journeyAssist.asset.standard }]");
    assert.equal(app.get("asset-heading").textContent, "Standards");
    assert.equal(app.get("asset-identity-editor").hidden, false);
    assert.match(app.get("asset-editor-note").textContent, /not saved/);
    assert.equal(app.domain.calls.length, count);
    assert.equal(app.state.nodes[0].schemaVersion, 2);
});

test("type switch, ancestor navigation and change of Domain clear preview and preserve scope isolation", async () => {
    const app = startTestApp(domains());
    await app.enter();
    await choose(app, 0, "journeyAssist");
    await choose(app, 1, "Assets");
    await choose(app, 2, "Schema");
    app.get("asset-field-name").value = "Temporary";
    app.get("asset-field-description").value = "Not persisted";
    await choose(app, 2, "Guidance");
    assert.equal(app.get("unsaved-changes").open, true);
    assert.equal(app.get("unsaved-save").hidden, true);
    app.get("unsaved-cancel").dispatch("click");
    await app.settle();
    assert.equal(app.get("asset-field-name").value, "Temporary");
    await choose(app, 2, "Guidance");
    app.get("unsaved-discard").dispatch("click");
    await app.settle();
    assert.equal(app.get("asset-field-name").value, "");
    assert.equal(app.get("asset-field-description").value, "");
    track(app).children[2].children[0].dispatch("click");
    assert.deepEqual(path(app), ["Domains", "journeyAssist", "Assets"]);
    await choose(app, 2, "Ontology");
    track(app).children[1].children[0].dispatch("click");
    assert.deepEqual(path(app), ["Domains", "journeyAssist"]);
    assert.equal(app.get("domain-detail-panel").hidden, false);
    assert.equal(app.get("asset-workspace").hidden, true);
    await choose(app, 1, "Assets");
    await choose(app, 2, "Examples");
    await choose(app, 0, "other");
    assert.deepEqual(path(app), ["Domains", "other"]);
    assert.equal(app.get("asset-workspace").hidden, true);
    await choose(app, 1, "Assets");
    await choose(app, 2, "Examples");
    assert.equal(app.get("asset-field-name").value, "");
    track(app).children[0].children[0].dispatch("click");
    assert.deepEqual(path(app), ["Domains"]);
    assert.equal(app.get("asset-workspace").hidden, true);
});

test("inactive Domain allows inspection but not preview edits; connection navigation resets asset locality", async () => {
    const app = startTestApp(domains());
    await app.enter();
    await choose(app, 0, "retired");
    await choose(app, 1, "Assets");
    await choose(app, 2, "Schema");
    assert.equal(app.get("asset-field-name").readOnly, true);
    assert.equal(app.get("asset-field-description").readOnly, true);
    app.get("return-button").dispatch("click");
    assert.equal(app.get("workspace-screen").hidden, true);
    assert.equal(app.get("asset-workspace").hidden, true);
    app.get("continue-button").dispatch("click");
    await app.settle();
    assert.deepEqual(path(app), ["Domains", "retired"]);
});

test("Texts and Experiments are sibling Domain contexts with empty collections, not asset types", async () => {
    const app = startTestApp(domains());
    await app.enter();
    await choose(app, 0, "journeyAssist");
    const count = app.domain.calls.length;
    await choose(app, 1, "Assets");
    await choose(app, 2, "Taxonomy");
    app.get("asset-field-name").value = "Temporary";
    for (const name of ["Texts", "Experiments"]) {
        await choose(app, 1, name);
        if (name === "Texts") {
            app.get("unsaved-discard").dispatch("click");
            await app.settle();
        }
        assert.deepEqual(path(app), ["Domains", "journeyAssist", name]);
        const segment = track(app).children[2];
        assert.equal(segment.children.length, 1); // empty collection, no named children
        assert.equal(segment.children[0].children.length, 1); // icon only
        assert.equal(segment.children[0].children[0].children[1].getAttribute("href"),
            `./assets/icons/icon-concept-${name.toLowerCase()}.svg#glyph`);
        assert.equal(app.get("empty-domain-collection").hidden, false);
        assert.equal(app.get("empty-collection-heading").textContent, name);
        assert.match(app.get("empty-collection-note").textContent, /not enabled/);
        assert.equal(app.get("domain-actions-panel").hidden, true);
        assert.equal(app.get("domain-detail-panel").hidden, true);
        assert.equal(app.get("asset-workspace").hidden, true);
    }
    await choose(app, 1, "Assets");
    await choose(app, 2, "Taxonomy");
    assert.equal(app.get("asset-field-name").value, "");
    assert.equal(app.get("empty-domain-collection").hidden, true);
    assert.equal(app.domain.calls.length, count);
    assert.equal(app.state.nodes[0].schemaVersion, 2);
    await choose(app, 1, "Texts");
    await choose(app, 0, "other");
    assert.deepEqual(path(app), ["Domains", "other"]);
    assert.equal(app.get("empty-domain-collection").hidden, true);
    assert.equal(app.get("domain-detail-panel").hidden, false);
    await choose(app, 1, "Experiments");
    app.get("return-button").dispatch("click");
    assert.equal(app.get("empty-domain-collection").hidden, true);
    app.get("continue-button").dispatch("click");
    await app.settle();
    assert.deepEqual(path(app), ["Domains", "other"]);
});

test("all registered type icons and the supplied Gem have nonempty glyph groups", async () => {
    for (const icon of ["./assets/icons/icon-concept-asset.svg#glyph", ...assetTypes.map(type => type.icon)]) {
        const svg = await readFile(new URL("../" + icon.split("#")[0], import.meta.url), "utf8");
        assert.match(svg, /<g\b[^>]*\bid="glyph"[^>]*>\s*<(?:path|rect|circle|ellipse|line|polyline|polygon|g)\b/s);
    }
});

for (const concept of ["texts", "experiments"]) {
    test(`Domain collection icon ${concept} has a nonempty glyph group`, async () => {
        const svg = await readFile(new URL(`../assets/icons/icon-concept-${concept}.svg`, import.meta.url), "utf8");
        assert.match(svg, /<g\b[^>]*\bid="glyph"[^>]*>\s*<(?:path|rect|circle|ellipse|line|polyline|polygon|g)\b/s);
    });
}

test("logical footer follows breadcrumb locality, including peer and ancestor navigation", async () => {
    const app = startTestApp(domains());
    const footer = app.get("working-context-path");
    const root = "domain";
    assert.equal(footer.hidden, true);
    await app.enter();
    assert.equal(footer.textContent, "[{ domain }]");
    await choose(app, 0, "journeyAssist");
    assert.equal(footer.textContent, `[{ ${root}.journeyAssist }]`);
    await choose(app, 1, "Assets");
    assert.equal(footer.textContent, `[{ ${root}.journeyAssist.asset }]`);
    for (const [label, segment] of [
        ["Guidance", "guidance"], ["Semantics", "semantics"], ["Examples", "example"],
        ["Ontology", "ontology"], ["Schema", "schema"], ["Taxonomy", "taxonomy"],
        ["Standards", "standard"], ["Policy", "policy"]
    ]) {
        await choose(app, 2, label);
        assert.equal(footer.textContent, `[{ ${root}.journeyAssist.asset.${segment} }]`);
    }
    await choose(app, 1, "Texts");
    assert.equal(footer.textContent, `[{ ${root}.journeyAssist.text }]`);
    await choose(app, 1, "Experiments");
    assert.equal(footer.textContent, `[{ ${root}.journeyAssist.experiment }]`);
    track(app).children[1].children[0].dispatch("click");
    assert.equal(footer.textContent, `[{ ${root}.journeyAssist }]`);
    app.get("return-button").dispatch("click");
    assert.equal(footer.hidden, true);
});
