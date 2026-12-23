import test from "node:test";
import assert from "node:assert/strict";
import { startTestApp } from "./helpers/appFixture.mjs";
import { createBreadcrumb } from "../js/ui/breadcrumb.js";
import { fakeDocument, fakeElement } from "./helpers/domFixture.mjs";
import { sampleDomain } from "./helpers/domainFixture.mjs";

const track = app => app.get("breadcrumb-track");
const popup = app => app.get("breadcrumb-children");
const root = app => track(app).children[0].children[0];
const chevron = app => track(app).children[0].children[1];
const selected = app => track(app).children[1]?.children[0];
const click = (app, id) => app.get(id).dispatch("click");
const selectFromMenu = async (app, name) => {
    chevron(app).dispatch("click");
    assert.equal(popup(app).hidden, false);
    const item = popup(app).children.find(row => row.getAttribute("aria-label") === name);
    assert.ok(item);
    item.dispatch("click");
    await app.settle();
};
const label = node => node?.getAttribute("aria-label");

test("breadcrumb is hidden before verified entry and contains only real contexts", async () => {
    const app = startTestApp();
    assert.equal(app.get("workbench-breadcrumb").hidden, true);
    await app.enter();
    assert.equal(app.get("workbench-breadcrumb").hidden, false);
    assert.equal(label(root(app)), "Domains");
    assert.equal(track(app).children.length, 1);
    assert.equal(chevron(app), undefined);
    assert.equal(root(app).children[0].children[0].getAttribute("pointer-events"), "all");
    click(app, "return-button");
    assert.equal(app.get("workbench-breadcrumb").hidden, true);
});

test("graph-derived children switch by stable ID; icon returns to collection", async () => {
    const app = startTestApp([sampleDomain(1, "B"), sampleDomain(2, "A", "inactive")]);
    await app.enter();
    chevron(app).dispatch("click");
    assert.equal(chevron(app).getAttribute("aria-expanded"), "true");
    assert.equal(chevron(app).textContent, "⌄");
    assert.deepEqual(popup(app).children.map(label), ["A", "B"]);
    popup(app).children[0].dispatch("click");
    await app.settle();
    assert.equal(popup(app).hidden, true);
    assert.equal(chevron(app).getAttribute("aria-expanded"), "false");
    assert.equal(label(selected(app)), "A");
    assert.equal(selected(app).getAttribute("aria-current"), "location");
    assert.equal(app.get("domain-id").textContent, sampleDomain(2, "A").domainId);
    assert.equal(app.get("domain-field-purpose").readOnly, true);
    assert.equal(track(app).children[1].children.length, 2); // implemented Assets child context
    await selectFromMenu(app, "B");
    assert.equal(label(selected(app)), "B");
    assert.match(app.get("working-context-path").textContent, /^\[\{ domain\.B \}\]$/);
    const count = app.domain.calls.length;
    root(app).dispatch("click");
    assert.equal(track(app).children.length, 1);
    assert.equal(app.get("domain-detail").hidden, true);
    assert.equal(app.domain.calls.length, count);
});

test("collection actions creation, deletion and refresh update the same breadcrumb and count", async () => {
    const app = startTestApp([sampleDomain(1, "Delete me", "inactive")]);
    await app.enter();
    assert.equal(app.get("domain-count").textContent, "(1)");
    await selectFromMenu(app, "Delete me");
    assert.equal(label(selected(app)), "Delete me");
    click(app, "domain-delete-button");
    await app.settle();
    app.get("domain-delete-name").value = "Delete me";
    click(app, "domain-delete-confirm");
    await app.settle();
    assert.equal(chevron(app), undefined);
    assert.equal(selected(app), undefined);
    assert.equal(app.get("domain-count").textContent, "(0)");
    app.get("domain-new-name").value = "New";
    app.get("domain-create-form").dispatch("submit");
    await app.settle();
    assert.equal(label(selected(app)), "New");
    assert.equal(app.get("domain-count").textContent, "(1)");
    app.domain.records.push(sampleDomain(2, "Externally added"));
    click(app, "domain-refresh-button");
    await app.settle();
    chevron(app).dispatch("click");
    assert.deepEqual(popup(app).children.map(label), ["Externally added", "New"]);
    assert.equal(app.get("domain-count").textContent, "(2)");
});

test("failed edit blocks breadcrumb navigation, including synthetic events", async () => {
    const app = startTestApp([sampleDomain(1, "A"), sampleDomain(2, "B")]);
    await app.enter();
    await selectFromMenu(app, "A");
    const input = app.get("domain-field-purpose");
    input.value = "Not yet saved";
    input.dispatch("input");
    assert.equal(root(app).disabled, false);
    assert.equal(chevron(app).disabled, false);
    root(app).dispatch("click");
    assert.equal(label(selected(app)), "A");
    app.domain.fail = Error("Network failure");
    input.dispatch("blur");
    click(app, "unsaved-save");
    await app.settle();
    root(app).dispatch("click");
    assert.equal(label(selected(app)), "A");
    app.domain.fail = null;
    click(app, "domain-save-button");
    await app.settle();
    assert.equal(root(app).disabled, false);
    await selectFromMenu(app, "B");
    assert.equal(label(selected(app)), "B");
});

test("popup closes on Escape, outside click, scroll and screen change", async () => {
    const app = startTestApp([sampleDomain(1, "A")]);
    await app.enter();
    chevron(app).dispatch("click");
    app.document.dispatch("keydown", { key: "Escape" });
    assert.equal(popup(app).hidden, true);
    chevron(app).dispatch("click");
    app.document.dispatch("click", { target: app.get("domain-create-form") });
    assert.equal(popup(app).hidden, true);
    chevron(app).dispatch("click");
    track(app).dispatch("scroll");
    assert.equal(popup(app).hidden, true);
    chevron(app).dispatch("click");
    click(app, "return-button");
    assert.equal(popup(app).hidden, true);
    assert.equal(app.get("workbench-breadcrumb").hidden, true);
});

test("failed or missing Domain lookup never advances breadcrumb", async () => {
    const app = startTestApp([sampleDomain(1, "A"), sampleDomain(2, "B")]);
    await app.enter();
    await selectFromMenu(app, "A");
    app.domain.fail = Error("Unavailable");
    await selectFromMenu(app, "B");
    assert.equal(label(selected(app)), "A");
    app.domain.fail = null;
    app.domain.records = app.domain.records.filter(domain => domain.domainName !== "B");
    await selectFromMenu(app, "B");
    assert.equal(label(selected(app)), "A");
    chevron(app).dispatch("click");
    assert.deepEqual(popup(app).children.map(label), ["A"]);
});


test("shared breadcrumb supports multiple ancestor selectors and localities without Domain semantics", () => {
    const document = fakeDocument('<div id="track"></div><div id="popup"></div>');
    const window = Object.assign(fakeElement(), { innerWidth: 1000, innerHeight: 800 });
    const track = document.getElementById("track");
    const popup = document.getElementById("popup");
    const breadcrumb = createBreadcrumb({ document, window, track, popup });
    const navigated = [];
    const item = (id, text) => ({ id, text, label: text, navigate: () => navigated.push(id) });
    const b = item("b", "B");
    breadcrumb.setPath([
        { ...item("a", "A"), children: [b, item("a2", "A2")] },
        { ...b, children: [item("c", "C"), item("b2", "B2")] },
        item("c", "C")
    ]);
    track.children[1].children[1].dispatch("click");
    assert.deepEqual(popup.children.map(label), ["C", "B2"]);
    track.children[0].children[1].dispatch("click");
    assert.deepEqual(popup.children.map(label), ["B", "A2"]);
    popup.children[1].dispatch("click");
    assert.deepEqual(navigated, ["a2"]);
    assert.equal(popup.hidden, true);
});

test("Domain hover descriptions disclose persisted Capability without changing identity or querying on hover", async () => {
    const app = startTestApp([{ ...sampleDomain(1, "A"), capability: "Interpret journeys" }, sampleDomain(2, "B")]);
    await app.enter();
    assert.match(root(app).title, /^Domains: A Domain defines a bounded application capability/);
    assert.equal(root(app).getAttribute("aria-description"), root(app).title);
    const count = app.domain.calls.length;
    chevron(app).dispatch("click");
    const choices = popup(app).children;
    assert.equal(choices[0].title, "Capability: Interpret journeys");
    assert.equal(choices[0].getAttribute("aria-label"), "A");
    assert.equal(choices[1].title, "Capability not yet defined.");
    assert.equal(app.domain.calls.length, count);
    choices[0].dispatch("click");
    await app.settle();
    assert.equal(selected(app).title, "Capability: Interpret journeys");
    assert.equal(selected(app).getAttribute("aria-description"), "Capability: Interpret journeys. Status: Draft");
    const input = app.get("domain-field-capability");
    input.value = "Revised capability";
    input.dispatch("input");
    assert.equal(selected(app).title, "Capability: Interpret journeys");
    input.dispatch("blur");
    click(app, "unsaved-save");
    await app.settle();
    assert.equal(selected(app).title, "Capability: Revised capability");
    assert.equal(label(selected(app)), "A");
    chevron(app).dispatch("click");
    assert.equal(popup(app).children[0].title, "Capability: Revised capability");
});

test("Domain picker uses the editor lifecycle palette and updates after deactivation", async () => {
    const complete = { capability: "C", purpose: "P", scope: "S", boundaries: "B" };
    const app = startTestApp([
        { ...sampleDomain(1, "A", "active"), ...complete },
        sampleDomain(2, "B", "draft"),
        sampleDomain(3, "C", "inactive")
    ]);
    await app.enter();
    assert.equal(app.get("domain-count").textContent, "(3)");
    chevron(app).dispatch("click");
    const pills = () => popup(app).children.map(row => {
        const pill = row.children.find(node => node.className === "state-pill");
        return [pill.textContent, pill.dataset.state];
    });
    assert.deepEqual(pills(), [["Active", "success"], ["Draft", "warning"], ["Inactive", "neutral"]]);
    popup(app).children[0].dispatch("click");
    await app.settle();
    assert.equal(app.get("domain-lifecycle").dataset.state, "success");
    assert.equal(selected(app).dataset.state, "success");
    assert.equal(selected(app).children.length, 1);
    assert.equal(root(app).dataset.state, undefined);
    click(app, "domain-deactivate-button");
    await app.settle();
    assert.equal(app.get("domain-lifecycle").dataset.state, "neutral");
    assert.equal(selected(app).dataset.state, "neutral");
    chevron(app).dispatch("click");
    assert.deepEqual(pills(), [["Inactive", "neutral"], ["Draft", "warning"], ["Inactive", "neutral"]]);
});

test("named breadcrumb text tracks confirmed lifecycle, without an extra status badge", async () => {
    const app = startTestApp([
        { ...sampleDomain(1, "journeyAssist", "active"), capability: "C", purpose: "P", scope: "S", boundaries: "B" },
        { ...sampleDomain(2, "test"), capability: "C", purpose: "P", scope: "S", boundaries: "B" }
    ]);
    await app.enter();
    await selectFromMenu(app, "journeyAssist");
    assert.equal(selected(app).dataset.state, "success");
    await selectFromMenu(app, "test");
    assert.equal(selected(app).dataset.state, "warning");
    assert.equal(selected(app).children.length, 1);
    assert.equal(selected(app).children[0].textContent, "test");
    click(app, "domain-activate-button");
    await app.settle();
    assert.equal(selected(app).dataset.state, "success");
    assert.equal(selected(app).title, "Capability: C");
    assert.equal(selected(app).getAttribute("aria-description"), "Capability: C. Status: Active");
});
