import test from "node:test";
import assert from "node:assert/strict";
import { startTestApp } from "./helpers/appFixture.mjs";
import { sampleDomain } from "./helpers/domainFixture.mjs";
import { addressFor, resolveAddress, addressContinuations } from "../js/ui/workbenchAddress.js";

async function workspace() {
    const app = startTestApp([sampleDomain(1, "A"), sampleDomain(2, "B", "inactive")]);
    await app.enter();
    const label = app.get("working-context-path");
    const input = app.get("address-input");
    async function go(value) {
        label.dispatch("click");
        input.value = value;
        await input.dispatch("keydown", { key: "Enter" });
    }
    return { ...app, label, input, go };
}

test("reserved characters in Domain names round trip without becoming path components", () => {
    for (const name of ["A.B", "A%2EB", "two words", "A }] B", "北"]) {
        const domain = sampleDomain(1, name);
        const path = addressFor(["domain", name, "scope"]);
        assert.equal(resolveAddress(path, [domain], []).domain, domain);
        assert.equal(resolveAddress(path, [domain], []).field, "domain-field-scope");
    }
    assert.throws(() => resolveAddress("domain.A", [sampleDomain(1, "A"), sampleDomain(2, "A")], []));
});

test("copy captures the focused field address only, Escape restores it", async () => {
    const { go, get, window, input, label } = await workspace();
    await go("[{ domain.A }]");
    get("domain-field-purpose").value = "Private text";
    get("domain-field-purpose").dispatch("focus");
    let copied;
    window.navigator = { clipboard: { writeText: async text => { copied = text; } } };
    await get("copy-address").dispatch("click");
    assert.equal(copied, "[{ domain.A.purpose }]");
    label.dispatch("click");
    input.value = "domain.B";
    await input.dispatch("keydown", { key: "Escape" });
    assert.equal(label.textContent, copied);
    assert.ok(input.hidden);
});

test("registered fields, collection forms, cross-Domain and inactive targets", async () => {
    const { go, get, label, domain } = await workspace();
    for (const suffix of ["domainName","capability","purpose","scope","boundaries","context","asset",
        "asset.standard.assetName","asset.policy.description","asset.example.description","text","experiment"]) {
        await go("domain.A." + suffix);
        assert.equal(label.textContent, "[{ domain.A." + suffix + " }]");
    }
    await go("domain.B.asset.taxonomy.description");
    assert.equal(get("asset-field-description").readOnly, true);
    await go("domain.field.newDomainName");
    assert.equal(get("domain-detail").hidden, true);
    assert.equal(label.textContent, "[{ domain.field.newDomainName }]");
    assert.ok(domain.calls.every(c => !/SET |DELETE |CREATE /.test(c.query)));
});

test("invalid and cancelled addresses leave the current preview intact", async () => {
    const { go, get, label, input, window, domain } = await workspace();
    await go("domain.A.asset.schema");
    get("asset-field-description").value = "Keep";
    const calls = domain.calls.length;
    const navigating = go("domain.B");
    assert.equal(get("unsaved-changes").open, true);
    get("unsaved-cancel").dispatch("click");
    await navigating;
    assert.equal(get("asset-field-description").value, "Keep");
    for (const value of ["a3.domain.A", "domain.missing", "domain.B.asset.unknown",
        "domain.B.asset.schema.bad", "domain.A..", "domain.A.experiment.17"]) {
        await go(value);
        assert.ok(get("address-status").textContent);
        assert.equal(label.textContent, "[{ domain.A.asset.schema }]");
        assert.equal(get("asset-field-description").value, "Keep");
        await input.dispatch("keydown", { key: "Escape" });
    }
    assert.equal(domain.calls.length, calls);
});

test("dirty edits and failed Domain reads cannot redirect the editor", async () => {
    const { go, get, label, input, domain } = await workspace();
    await go("domain.A");
    const field = get("domain-field-purpose");
    field.value = "pending";
    field.dispatch("input");
    await go("domain.B");
    assert.equal(field.value, "pending");
    assert.equal(label.textContent, "[{ domain.A }]");
    await input.dispatch("keydown", { key: "Escape" });
    field.value = "";
    field.dispatch("input");
    domain.fail = new Error("unavailable");
    await go("domain.B.asset.schema");
    assert.equal(label.textContent, "[{ domain.A }]");
    assert.equal(get("asset-workspace").hidden, true);
    assert.match(get("address-status").textContent, /Could not open/);
});

test("address colours follow the location role and preserve the plain address", async () => {
    const { go, label, input } = await workspace();
    for (const [navigation, field] of [
        ["domain.A.asset.semantics", ""],
        ["domain.A.asset.semantics", "description"],
        ["domain.A", "capability"],
        ["domain", "field.newDomainName"]
    ]) {
        const address = `[{ ${navigation}${field ? "." + field : ""} }]`;
        await go(address);
        const spans = label.children.filter(node => node.className);
        assert.equal(spans[0].className, "address-navigation");
        assert.equal(spans[0].textContent, navigation);
        assert.equal(spans.length, field ? 2 : 1);
        if (field) {
            assert.equal(spans[1].className, "address-field");
            assert.equal(spans[1].textContent, field);
        }
        assert.equal(label.textContent, address);
        label.dispatch("click");
        assert.equal(input.value, address);
        await input.dispatch("keydown", { key: "Escape" });
    }
});

test("continuations resolve at the current level, including escaped names and singular Asset Types", () => {
    const domains = [sampleDomain(1, "A.B")];
    const collections = [{ key: "assets", pathPart: "asset", icon: "asset" }];
    const choices = path => addressContinuations(path, domains, collections);
    assert.equal(choices("domain.a")[0].value, "domain.A%2EB");
    assert.deepEqual(choices("[{ domain.A%2EB.c }]").map(o => o.name), ["capability", "context"]);
    assert.deepEqual(choices("domain.A%2EB.scope."), []);
    assert.deepEqual(choices("domain.unknown."), []);
    assert.deepEqual(choices("domain.A%2EB.asset.").map(o => o.name),
        ["ontology", "semantics", "schema", "standard", "taxonomy", "policy", "guidance", "example"]);
    for (const path of ["domain.", "domain.A%2EB.", "domain.A%2EB.asset.", "domain.A%2EB.asset.schema."]) {
        for (const item of choices(path)) {
            assert.ok(item.summary);
            assert.ok(resolveAddress(item.value, domains, collections).form);
        }
    }
});

test("Tab completes without navigation, Escape restores and Enter opens the selected field", async () => {
    const { get, go, input, label } = await workspace();
    await go("domain.A");
    function start() {
        label.dispatch("click");
        input.value = "[{ domain.A.c }]";
        input.dispatch("input");
        assert.equal(get("address-options").children.length, 2);
        input.dispatch("keydown", { key: "ArrowDown" });
    }
    start();
    input.dispatch("keydown", { key: "Tab" });
    assert.equal(input.value, "[{ domain.A.context }]");
    input.dispatch("keydown", { key: "Escape" });
    assert.equal(label.textContent, "[{ domain.A }]");
    start();
    await input.dispatch("keydown", { key: "Enter" });
    assert.equal(label.textContent, "[{ domain.A.context }]");
});
