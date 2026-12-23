import test from "node:test";
import assert from "node:assert/strict";
import { startTestApp } from "./helpers/appFixture.mjs";
import { sampleDomain } from "./helpers/domainFixture.mjs";
import { writes } from "./helpers/graphFixture.mjs";

const field = (app, name) => app.get(`domain-field-${name}`);
const click = (app, id) => app.get(id).dispatch("click");
const chevron = app => app.get("breadcrumb-track").children[0]?.children[1];
const popup = app => app.get("breadcrumb-children");
// Inspect choices without leaving the popup open between assertions.
const rows = app => {
    const button = chevron(app);
    if (!button) return [];
    assert.equal(button.disabled, false);
    button.dispatch("click");
    const result = [...popup(app).children];
    button.dispatch("click");
    return result;
};
const choose = async (app, name) => {
    const button = chevron(app);
    assert.ok(button);
    button.dispatch("click");
    if (button.disabled) {
        assert.equal(popup(app).hidden, true);
        return;
    }
    const row = popup(app).children.find(button => button.getAttribute("aria-label") === name);
    assert.ok(row, `Missing Domain choice ${name}`);
    row.dispatch("click");
    await app.settle();
};
async function createDraft(app, name) {
    app.get("domain-new-name").value = name;
    app.get("domain-create-form").dispatch("submit");
    await app.settle();
}
async function edit(app, key, value) {
    const input = field(app, key);
    input.value = value;
    input.dispatch("input");
    input.dispatch("change");
    input.dispatch("blur");
    if (app.get("unsaved-changes").open) click(app, app.get("unsaved-save").hidden ? "unsaved-cancel" : "unsaved-save");
    await app.settle();
}

test("verified entry loads Domains read-only, no implicit selected Domain or DDL", async () => {
    const app = startTestApp([sampleDomain(1, "B"), sampleDomain(2, "A")]);
    app.setMode("ready");
    app.submit();
    await app.settle();
    assert.equal(app.domain.calls.length, 0);
    click(app, "continue-button");
    await app.settle();
    assert.deepEqual(rows(app).map(row => row.children[0].textContent), ["A", "B"]);
    assert.equal(app.get("domain-detail").hidden, true);
    assert.equal(app.get("working-context-path").textContent, "[{ domain }]");
    assert.equal(app.domain.calls.length, 1);
    assert.match(app.domain.calls[0].query, /^MATCH \(d:Domain\)/);
    assert.deepEqual(writes(app.state), []);
    await choose(app, "B");
    assert.equal(app.get("domain-detail").hidden, false);
    assert.equal(app.get("domain-id").textContent, sampleDomain(1, "B").domainId);
    assert.equal(app.get("working-context-path").textContent, "[{ domain.B }]");
    assert.equal(rows(app).find(r => r.children[0].textContent === "B").getAttribute("aria-current"), "true");
    assert.deepEqual(writes(app.state), []);
});

test("creating a draft is a single persisted node with GUID and name; no activation before completion", async () => {
    const app = startTestApp();
    await app.enter();
    assert.equal(app.get("domain-count").textContent, "(0)");
    await createDraft(app, "  Journey Interpretation  ");
    assert.equal(app.domain.records.length, 1);
    assert.equal(app.domain.records[0].domainName, "Journey Interpretation");
    assert.match(app.domain.records[0].domainId, /^[0-9a-f-]{36}$/);
    assert.equal(app.domain.records[0].status, "draft");
    assert.equal(app.get("domain-lifecycle").textContent, "Draft");
    assert.equal(app.get("domain-activate-button").disabled, true);
    assert.match(app.get("domain-activation-status").textContent, /Capability, Purpose, Scope, Boundaries/);
    assert.equal(app.get("working-context-path").textContent, "[{ domain.Journey Interpretation }]");
    assert.deepEqual(writes(app.state), []);
});

test("require explicit Save through production repository; only confirmed persisted state is displayed as saved", async () => {
    const app = startTestApp([sampleDomain(1, "Journey")]);
    await app.enter();
    await choose(app, "Journey");
    const initialCalls = app.domain.calls.length;
    field(app, "purpose").value = "  Interpret journeys  ";
    field(app, "purpose").dispatch("input");
    assert.equal(app.domain.calls.length, initialCalls);
    assert.equal(app.get("domain-save-button").disabled, false);
    assert.equal(app.get("domain-discard-button").hidden, true);
    assert.equal(app.get("domain-refresh-button").disabled, false);
    field(app, "purpose").dispatch("change");
    field(app, "purpose").dispatch("blur");
    assert.equal(app.get("unsaved-changes").open, true);
    assert.equal(app.domain.calls.length, initialCalls);
    click(app, "unsaved-save");
    await app.settle();
    assert.equal(app.domain.records[0].purpose, "Interpret journeys");
    assert.deepEqual(app.domain.calls.at(-1).parameters.properties, { purpose: "Interpret journeys" });
    assert.equal(field(app, "purpose").value, "Interpret journeys");
    assert.equal(app.get("domain-feedback").textContent, "Changes saved to Neo4j.");
    assert.equal(app.get("domain-recovery").hidden, true);
    assert.equal(app.get("domain-updated-at").textContent, "updated-1");
    assert.equal(field(app, "domainName").readOnly, true);
    assert.equal(app.get("working-context-path").textContent, "[{ domain.Journey }]");
    assert.equal(rows(app)[0].children[0].textContent, "Journey");
    assert.equal(app.get("domain-id").textContent, sampleDomain(1, "").domainId);
});

test("draft activation gate, active completeness, inactive read-only inspection and reactivation", async () => {
    const app = startTestApp([sampleDomain(1, "Journey")]);
    await app.enter();
    await choose(app, "Journey");
    const before = app.domain.calls.length;
    click(app, "domain-activate-button");
    await app.settle();
    assert.equal(app.domain.calls.length, before);
    for (const key of ["capability", "purpose", "scope", "boundaries"]) await edit(app, key, `Example ${key}`);
    assert.equal(app.get("domain-activate-button").disabled, false);
    click(app, "domain-activate-button");
    await app.settle();
    assert.equal(app.domain.records[0].status, "active");
    assert.equal(app.get("domain-lifecycle").textContent, "Active");
    assert.equal(app.get("working-context-path").textContent, "[{ domain.Journey }]");
    const activeCalls = app.domain.calls.length;
    await edit(app, "purpose", "");
    assert.equal(app.domain.calls.length, activeCalls);
    assert.match(app.get("domain-feedback").textContent, /active Domain.*Purpose/);
    assert.equal(app.get("domain-deactivate-button").disabled, true);
    click(app, "domain-discard-button");
    await app.settle();
    assert.equal(field(app, "purpose").value, "Example purpose");
    click(app, "domain-deactivate-button");
    await app.settle();
    assert.equal(app.domain.records[0].status, "inactive");
    assert.equal(app.get("domain-lifecycle").textContent, "Inactive");
    assert.equal(app.get("working-context-path").textContent, "[{ domain.Journey }]");
    for (const key of ["domainName", "capability", "purpose", "scope", "boundaries", "context"]) assert.equal(field(app, key).readOnly, true);
    const inactiveCalls = app.domain.calls.length;
    // Direct dispatch of an event on a readonly field still cannot mutate the database.
    await edit(app, "context", "Prohibited");
    assert.equal(app.domain.calls.length, inactiveCalls);
    click(app, "domain-reactivate-button");
    await app.settle();
    assert.equal(app.domain.records[0].status, "active");
    assert.equal(field(app, "context").readOnly, false);
    assert.equal(field(app, "context").value, "");
});

test("duplicate name creation and immutable name preserve selection and persisted identity", async () => {
    const app = startTestApp([sampleDomain(1, "A"), sampleDomain(2, "B")]);
    await app.enter();
    await choose(app, "A");
    await createDraft(app, "B");
    assert.equal(app.domain.records.length, 2);
    assert.match(app.get("domain-feedback").textContent, /uniqueness constraint/i);
    assert.equal(app.get("working-context-path").textContent, "[{ domain.A }]");
    assert.equal(field(app, "domainName").readOnly, true);
    const before = app.domain.calls.length;
    // A synthetic change event is not permitted to persist a renamed Domain.
    await edit(app, "domainName", "B");
    assert.equal(app.domain.calls.length, before);
    assert.equal(app.domain.records[0].domainName, "A");
    assert.equal(app.get("working-context-path").textContent, "[{ domain.A }]");
    assert.equal(app.get("domain-recovery").hidden, true);
});

test("failed write retains input and blocks navigation and lifecycle until explicit retry/discard", async () => {
    const app = startTestApp([sampleDomain(1, "A"), sampleDomain(2, "B")]);
    await app.enter();
    await choose(app, "A");
    app.domain.fail = new Error("Network failure");
    await edit(app, "scope", "Not saved yet");
    assert.equal(field(app, "scope").value, "Not saved yet");
    assert.equal(app.domain.records[0].scope, "");
    assert.equal(app.get("domain-feedback").dataset.state, "error");
    assert.equal(app.get("domain-create-button").disabled, true);
    const callCount = app.domain.calls.length;
    await choose(app, "B");
    assert.equal(app.domain.calls.length, callCount);
    click(app, "return-button");
    assert.equal(app.get("workspace-screen").hidden, false);
    let warned = false;
    app.window.dispatch("beforeunload", { preventDefault() { warned = true; } });
    assert.equal(warned, true);
    app.domain.fail = null;
    click(app, "domain-save-button");
    await app.settle();
    assert.equal(app.domain.records[0].scope, "Not saved yet");
    assert.equal(app.get("domain-recovery").hidden, true);
    await choose(app, "B");
    assert.equal(field(app, "scope").value, "");
});

test("failed save can only be resolved by explicit retry or reloading even if local value is reverted", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    await choose(app, "A");
    app.domain.fail = new Error("Commit acknowledgement lost");
    await edit(app, "purpose", "Maybe persisted");
    app.domain.fail = null;
    // Model a commit that occurred despite the lost acknowledgement.
    app.domain.records[0].purpose = "Maybe persisted";
    await edit(app, "purpose", "");
    assert.equal(app.get("domain-recovery").hidden, false);
    assert.equal(app.get("domain-save-button").disabled, true);
    click(app, "return-button");
    assert.equal(app.get("workspace-screen").hidden, false);
    click(app, "domain-discard-button");
    await app.settle();
    assert.equal(field(app, "purpose").value, "Maybe persisted");
    assert.equal(app.get("domain-recovery").hidden, true);
});

test("busy write serializes database operations and prevents leaving the workspace", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    await choose(app, "A");
    let resolve;
    app.domain.delay = new Promise(r => { resolve = r; });
    const before = app.domain.calls.length;
    field(app, "capability").value = "Capability";
    field(app, "capability").dispatch("input");
    click(app, "domain-save-button");
    assert.equal(field(app, "purpose").readOnly, true);
    assert.equal(app.get("return-button").disabled, true);
    click(app, "domain-save-button");
    click(app, "return-button");
    click(app, "disconnect-button");
    assert.equal(app.domain.calls.length, before + 1);
    assert.equal(app.closeCalls(), 0);
    assert.equal(app.get("workspace-screen").hidden, false);
    resolve();
    app.domain.delay = null;
    await app.settle();
    assert.equal(app.domain.records[0].capability, "Capability");
    assert.equal(app.get("return-button").disabled, false);
});

test("return and re-enter refresh selected Domain from the persisted ID; disconnect clears selection", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    await choose(app, "A");
    click(app, "return-button");
    assert.equal(app.get("workspace-screen").hidden, true);
    assert.equal(app.get("working-context-path").hidden, true);
    app.domain.records[0].domainName = "Renamed externally";
    click(app, "continue-button");
    await app.settle();
    assert.equal(app.get("working-context-path").textContent, "[{ domain.Renamed externally }]");
    assert.equal(app.get("domain-field-domainName").value, "Renamed externally");
    click(app, "return-button");
    click(app, "disconnect-button");
    await app.settle();
    await app.enter();
    assert.equal(app.get("working-context-path").textContent, "[{ domain }]");
    assert.equal(app.get("domain-detail").hidden, true);
});

test("registry access blocked until verified and hidden operational handlers cannot write", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    app.setMode("older");
    app.submit();
    await app.settle();
    click(app, "continue-button");
    await createDraft(app, "Do not create");
    assert.equal(app.domain.calls.length, 0);
    assert.equal(app.get("workspace-screen").hidden, true);
    assert.deepEqual(writes(app.state), []);
});

test("a server-side activation integrity failure leaves draft unchanged", async () => {
    const domain = { ...sampleDomain(1, "A"), capability: "C", purpose: "P", scope: "S", boundaries: "B" };
    const app = startTestApp([domain]);
    await app.enter();
    await choose(app, "A");
    app.domain.fail = new Error("Activation integrity check failed");
    click(app, "domain-activate-button");
    await app.settle();
    assert.equal(app.domain.records[0].status, "draft");
    assert.equal(app.get("domain-lifecycle").textContent, "Draft");
    assert.match(app.get("domain-feedback").textContent, /Activation integrity check failed/);
    assert.equal(app.get("domain-activate-button").disabled, false);
});

test("initial list failure is recoverable via refresh, no automatic creation", async () => {
    const app = startTestApp();
    app.domain.fail = new Error("List failed");
    await app.enter();
    assert.equal(app.get("domain-create-button").disabled, true);
    assert.equal(app.get("domain-refresh-button").disabled, false);
    assert.match(app.get("domain-feedback").textContent, /List failed/);
    app.domain.fail = null;
    click(app, "domain-refresh-button");
    await app.settle();
    assert.equal(app.get("domain-create-button").disabled, false);
    assert.equal(app.domain.records.length, 0);
});

test("explicit discard while disconnected clears stale editor and permits return to connection settings", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    await choose(app, "A");
    app.domain.fail = new Error("Database unavailable");
    await edit(app, "scope", "Discard me");
    click(app, "domain-discard-button");
    await app.settle();
    assert.equal(app.get("domain-detail").hidden, true);
    assert.equal(app.get("working-context-path").textContent, "[{ domain }]");
    assert.match(app.get("domain-feedback").textContent, /Local edits discarded.*could not be reloaded/);
    assert.equal(app.get("domain-refresh-button").disabled, false);
    click(app, "return-button");
    assert.equal(app.get("workspace-screen").hidden, true);
});

test("an outstanding read response cannot restore registry contents after connection invalidation", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    app.setMode("ready");
    app.submit();
    await app.settle();
    let resolve;
    app.domain.delay = new Promise(r => { resolve = r; });
    click(app, "continue-button");
    await app.settle();
    app.get("neo4j-user-name").value = "different";
    app.get("neo4j-user-name").dispatch("input");
    assert.equal(app.get("workspace-screen").hidden, true);
    resolve();
    await app.settle();
    assert.equal(chevron(app), undefined);
    assert.equal(app.get("domain-count").textContent, "(—)");
    assert.equal(app.get("working-context-path").hidden, true);
    assert.equal(app.get("continue-button").disabled, true);
});

test('inactive deletion requires preview and exact name; cancel preserves record; success clears selection', async () => {
    const app = startTestApp([sampleDomain(1, 'Disposable', 'inactive'), sampleDomain(2, 'Keep')]);
    await app.enter(); await choose(app, 'Keep');
    assert.equal(app.get('domain-delete-button').hidden, true);
    await choose(app, 'Disposable');
    click(app, 'domain-delete-button'); await app.settle();
    assert.equal(app.get('domain-delete-preview').hidden, false);
    assert.match(app.get('domain-delete-description').textContent, /1 Domain node, 0 relationships/);
    click(app, 'domain-delete-confirm'); await app.settle();
    assert.equal(app.domain.records.length, 2);
    click(app, 'domain-delete-cancel');
    assert.equal(app.get('domain-delete-preview').hidden, true);
    click(app, 'domain-delete-button'); await app.settle();
    app.get('domain-delete-name').value = 'Disposable';
    app.get('domain-delete-name').dispatch('input');
    click(app, 'domain-delete-confirm'); await app.settle();
    assert.deepEqual(app.domain.records.map(d => d.domainName), ['Keep']);
    assert.equal(app.get('working-context-path').textContent, '[{ domain }]');
    assert.equal(rows(app).length, 1);
    assert.equal(app.get("domain-count").textContent, "(1)");
});

test('deletion rejects relationships introduced after preview', async () => {
    const app = startTestApp([sampleDomain(1, 'Disposable', 'inactive')]);
    await app.enter(); await choose(app, 'Disposable');
    click(app, 'domain-delete-button'); await app.settle();
    app.domain.hasRelationships = true;
    app.get('domain-delete-name').value = 'Disposable';
    click(app, 'domain-delete-confirm'); await app.settle();
    assert.equal(app.domain.records.length, 1);
    assert.match(app.get('domain-feedback').textContent, /Deletion refused/);
    assert.equal(app.get('domain-delete-preview').hidden, true);
});

for (const action of ["cancel", "escape", "discard"]) {
    test(`leaving an edited field with ${action} never writes to Neo4j`, async () => {
        const app = startTestApp([{ ...sampleDomain(1, "A"), purpose: "Original" }]);
        await app.enter();
        await choose(app, "A");
        const calls = app.domain.calls.length;
        const source = field(app, "purpose");
        const target = field(app, "scope");
        let focused;
        source.focus = () => { focused = source; };
        target.focus = () => { focused = target; };
        source.value = "Edited";
        source.dispatch("input");
        source.dispatch("change");
        source.dispatch("blur", { relatedTarget: target });
        const dialog = app.get("unsaved-changes");
        assert.ok(dialog.open);
        assert.match(app.get("unsaved-message").textContent, /Purpose in A/);
        if (action === "escape") dialog.dispatch("cancel");
        else click(app, "unsaved-" + action);
        await app.settle();
        assert.equal(dialog.open, false);
        assert.equal(app.domain.calls.length, calls);
        assert.equal(source.value, action === "discard" ? "Original" : "Edited");
        assert.equal(focused, action === "discard" ? target : source);
    });
}

test("unchanged field does not prompt, failed Save stays in the edited field", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    await choose(app, "A");
    const source = field(app, "scope");
    source.dispatch("blur");
    assert.ok(!app.get("unsaved-changes").open);
    let focused = false;
    source.focus = () => { focused = true; };
    app.domain.fail = Error("Offline");
    await edit(app, "scope", "Keep me");
    assert.ok(focused);
    assert.equal(source.value, "Keep me");
    assert.equal(app.domain.records[0].scope, "");
});

test("auto-save defaults off and remembers the choice independently of connection settings", async () => {
    const values = new Map();
    const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
    const app = startTestApp([sampleDomain(1, "A")], storage);
    await app.enter();
    await choose(app, "A");
    const option = app.get("auto-save");
    assert.equal(option.checked, false);
    option.checked = true;
    option.dispatch("change");
    const input = field(app, "purpose");
    input.value = "Automatic";
    input.dispatch("input");
    input.dispatch("blur");
    await app.settle();
    assert.equal(app.domain.records[0].purpose, "Automatic");
    assert.ok(!app.get("unsaved-changes").open);
    input.value = "Ask first";
    input.dispatch("input");
    option.checked = false;
    option.dispatch("change");
    assert.equal(startTestApp([], storage).get("auto-save").checked, false);
    input.dispatch("blur");
    assert.equal(app.get("unsaved-changes").open, true);
    click(app, "unsaved-cancel");
    await app.settle();
    assert.equal(app.domain.records[0].purpose, "Automatic");
    option.checked = true;
    option.dispatch("change");
    assert.equal(startTestApp([], storage).get("auto-save").checked, true);
    assert.equal(app.domain.records[0].purpose, "Automatic");
    input.dispatch("blur");
    await app.settle();
    assert.equal(app.domain.records[0].purpose, "Ask first");
});

test("auto-save requires explicit recovery after a failed write", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    await choose(app, "A");
    app.get("auto-save").checked = true;
    app.domain.fail = Error("Offline");
    await edit(app, "purpose", "Keep me");
    const count = app.domain.calls.length;
    field(app, "purpose").dispatch("blur");
    assert.equal(app.get("unsaved-changes").open, true);
    click(app, "unsaved-cancel");
    await app.settle();
    assert.equal(app.domain.calls.length, count);
    assert.equal(field(app, "purpose").value, "Keep me");
});
