import test from "node:test";
import assert from "node:assert/strict";
import { startTestApp } from "./helpers/appFixture.mjs";
import { sampleDomain } from "./helpers/domainFixture.mjs";
import { assetTypes } from "../js/asset/assetTypeRegistry.js";

const address = row => row.children[0].children[0];

test("Domain folder shows the sorted registry snapshot and opens the identified Domain", async () => {
    const first = { ...sampleDomain(2, "A.B", "active"), capability: "Plan a journey", updatedAt: "2026-12-23T14:47:57.774Z" };
    const app = startTestApp([sampleDomain(1, "Z"), first]);
    await app.enter();
    const rows = app.get("domain-rows");
    assert.equal(rows.children.length, 2);
    const row = rows.children[0];
    assert.deepEqual(row.children.map(c => c.textContent),
        ["[{ domain.A%2EB }]", "Active", first.createdAt, first.updatedAt, first.domainId]);
    assert.equal(address(row).title, "Capability: Plan a journey");
    assert.equal(row.children[1].children[0].dataset.state, "success");
    address(row).dispatch("click");
    await app.settle();
    assert.equal(app.get("domain-id").textContent, first.domainId);
    assert.ok(app.get("domain-folder").hidden);
});

test("an empty registry populates on refresh without leaving the collection", async () => {
    const app = startTestApp([]);
    await app.enter();
    assert.equal(app.get("domain-folder-empty").hidden, false);
    app.domain.records.push(sampleDomain(1, "A", "inactive"));
    app.get("domain-refresh-button").dispatch("click");
    await app.settle();
    assert.ok(app.get("domain-folder-empty").hidden);
    assert.equal(app.get("domain-rows").children[0].children[1].textContent, "Inactive");
});

test("Asset folder uses registry order, icons and singular paths without loading invented records", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    app.get("working-context-path").dispatch("click");
    const input = app.get("address-input");
    input.value = "domain.A.asset";
    await input.dispatch("keydown", { key: "Enter" });
    const calls = app.domain.calls.length;
    const rows = app.get("asset-rows").children;
    assert.equal(rows.length, assetTypes.length);
    assert.equal(app.get("asset-count").textContent, `(${assetTypes.length})`);
    rows.forEach((row, i) => {
        assert.equal(address(row).children[0].children[0].getAttribute("href"), assetTypes[i].icon);
        assert.ok(row.children[1].textContent);
    });
    assert.equal(address(rows.at(-1)).textContent, "[{ domain.A.asset.example }]");
    const policy = rows.find(row => address(row).textContent === "[{ domain.A.asset.policy }]");
    assert.equal(address(policy).children[0].children[0].getAttribute("href"),
        "./assets/icons/icon-concept-policy.svg#glyph");
    assert.match(policy.children[1].textContent, /required, permitted or forbidden/);
    address(rows[3]).dispatch("click");
    assert.equal(app.get("working-context-path").textContent, "[{ domain.A.asset.standard }]");
    assert.equal(app.get("asset-count").textContent, "(0)");
    assert.equal(app.get("asset-folder").hidden, true);
    assert.equal(app.domain.calls.length, calls);
});

test("copy a child address without opening it, changing the footer or reading the graph", async () => {
    const app = startTestApp([sampleDomain(1, "A.B")]);
    await app.enter();
    const copied = [];
    app.window.navigator = { clipboard: { writeText: async value => copied.push(value) } };
    async function check(rows, expected) {
        const calls = app.domain.calls.length;
        const footer = app.get("working-context-path").textContent;
        const copy = app.get(rows).children[0].children[0].children[1];
        assert.equal(copy.getAttribute("aria-label"), "Copy address " + expected);
        await copy.dispatch("click");
        assert.equal(copied.at(-1), expected);
        assert.equal(copy.dataset.copied, "true");
        assert.equal(app.get("working-context-path").textContent, footer);
        assert.equal(app.domain.calls.length, calls);
    }
    await check("domain-rows", "[{ domain.A%2EB }]");
    app.get("working-context-path").dispatch("click");
    const input = app.get("address-input");
    input.value = "domain.A%2EB.asset";
    await input.dispatch("keydown", { key: "Enter" });
    await check("asset-rows", "[{ domain.A%2EB.asset.ontology }]");
});

test("clipboard refusal selects only the address and keeps the collection open", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    let selection;
    app.window.getSelection = () => ({ selectAllChildren(node) { selection = node.textContent; } });
    app.window.navigator = { clipboard: { writeText: async () => { throw Error("Denied"); } } };
    const [, copy, status] = app.get("domain-rows").children[0].children[0].children;
    await copy.dispatch("click");
    assert.equal(selection, "[{ domain.A }]");
    assert.match(status.textContent, /manually/);
    assert.equal(copy.dataset.copied, "false");
    assert.equal(app.get("domain-folder").hidden, false);
});
