import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("index.html", root), "utf8");

test("opening screen identifies the project, warning and licences before connection", async () => {
    assert.match(html, /NOT a product/);
    assert.match(html, /localStorage/);
    assert.match(html, /Do not run experiments containing secure information or personal details/);
    assert.match(html, /Copyright Paul Elford 2026/);
    for (const id of ["warning-heading", "licences"]) {
        assert.ok(html.indexOf(`id="${id}"`) < html.indexOf('id="connection-form"'));
        assert.ok(html.indexOf(`id="${id}"`) >= 0);
    }
    for (const relative of ["assets/icons/icon-logo-openmatrixproject.webp", "LICENSE", "docs/licenses/Apache-2.0.txt"]) {
        assert.ok(html.includes(`"./${relative}"`));
        assert.ok((await readFile(new URL(relative, root))).length > 0);
    }
});

test("workspace is hidden and Continue disabled until the application checks readiness", () => {
    assert.match(html, /<main id="workspace-screen"[^>]*\bhidden\b/);
    assert.match(html, /id="continue-button"[^>]*\bdisabled\b/);
    assert.match(html, /id="connect-button"[^>]*\bdisabled\b/);
});

// Exercise the real application event handlers with a small DOM double
// and a Neo4j client double. No browser, CDN or live database is needed.
import { startTestApp } from "./helpers/appFixture.mjs";
import { migrations, writes } from "./helpers/graphFixture.mjs";

test("opening screen requires compatible metadata and an explicit Continue action", async () => {
    const app = startTestApp();
    const { get, submit, settle } = app;
    assert.equal(app.loadCalls(), 0);
    assert.equal(get("continue-button").disabled, true);
    submit();
    await settle();
    assert.equal(app.loadCalls(), 1);
    assert.equal(get("graph-status").textContent, "Initialisation required");
    assert.equal(get("continue-button").disabled, true);

    assert.deepEqual(writes(app.state), []);
    assert.equal(get("applied-version").textContent, "None");
    assert.equal(get("available-version").textContent, "2");
    assert.equal(get("outstanding-migrations").textContent, "3");
    assert.equal(get("apply-migrations-button").disabled, false);
    get("apply-migrations-button").dispatch("click");
    assert.equal(get("continue-button").disabled, true);
    await settle();
    assert.equal(get("graph-status").textContent, "Ready");
    assert.equal(get("applied-version").textContent, "2");
    assert.equal(get("apply-migrations-button").disabled, true);
    assert.equal(get("continue-button").disabled, false);
    assert.equal(get("workspace-screen").hidden, true);

    get("continue-button").dispatch("click");
    assert.equal(get("workspace-screen").hidden, false);
    await settle();
    assert.equal(get("opening-screen").hidden, true);
    get("return-button").dispatch("click");
    assert.equal(get("opening-screen").hidden, false);
    assert.equal(get("continue-button").disabled, false);
    assert.equal(app.closeCalls(), 0);
});

test("incompatible graph, failed verification, changed settings and disconnect invalidate readiness", async () => {
    const { get, submit, settle, setMode, closeCalls } = startTestApp();
    setMode("ready");
    submit();
    await settle();
    assert.equal(get("continue-button").disabled, false);

    for (const mode of ["incompatible", "error"]) {
        setMode(mode);
        get("verify-graph-button").dispatch("click");
        assert.equal(get("continue-button").disabled, true);
        await settle();
        assert.equal(get("continue-button").disabled, true);
        // Even a direct invocation of the event handler cannot bypass the gate.
        get("continue-button").dispatch("click");
        assert.equal(get("workspace-screen").hidden, true);
        setMode("ready");
        get("verify-graph-button").dispatch("click");
        await settle();
        assert.equal(get("continue-button").disabled, false);
    }

    const userName = get("neo4j-user-name");
    userName.value = "different-user";
    userName.dispatch("input");
    assert.equal(get("continue-button").disabled, true);
    assert.equal(get("verify-graph-button").disabled, true);
    userName.value = "neo4j";
    userName.dispatch("input");
    assert.equal(get("continue-button").disabled, true);
    get("verify-graph-button").dispatch("click");
    await settle();
    assert.equal(get("continue-button").disabled, false);

    get("disconnect-button").dispatch("click");
    await settle();
    assert.equal(closeCalls(), 1);
    assert.equal(get("continue-button").disabled, true);
    assert.equal(get("graph-status").textContent, "Not checked");
});

test("older schema needs explicit Apply; foreign graph cannot be initialised", async () => {
    const { get, submit, settle, setMode, state } = startTestApp();
    setMode("older");
    submit();
    await settle();
    assert.equal(get("graph-status").textContent, "Migration required");
    assert.equal(get("applied-version").textContent, "1");
    assert.equal(get("continue-button").disabled, true);
    assert.equal(get("apply-migrations-button").disabled, false);
    assert.deepEqual(writes(state), []);

    setMode("foreign");
    get("verify-graph-button").dispatch("click");
    await settle();
    assert.equal(get("graph-status").textContent, "Database consistency error");
    assert.equal(get("apply-migrations-button").disabled, true);
    get("apply-migrations-button").dispatch("click");
    await settle();
    assert.deepEqual(writes(state), []);
    assert.equal(get("continue-button").disabled, true);
});

test("failed migration disables Continue and requires read-only recheck before retry", async () => {
    const { get, submit, settle, setMode, state } = startTestApp();
    setMode("older");
    submit();
    await settle();
    state.failQuery = migrations[2].apply[1];
    get("apply-migrations-button").dispatch("click");
    await settle();
    assert.equal(get("graph-status").textContent, "Migration failed");
    assert.match(get("graph-details").textContent, /2-Domain.cypher failed/);
    assert.equal(get("continue-button").disabled, true);
    assert.equal(get("apply-migrations-button").disabled, true);
    assert.equal(state.nodes[0].schemaVersion, 1);
    state.failQuery = null;
    get("verify-graph-button").dispatch("click");
    await settle();
    assert.equal(get("apply-migrations-button").disabled, false);
    get("apply-migrations-button").dispatch("click");
    await settle();
    assert.equal(get("continue-button").disabled, false);
});

test("Connections is a Workbench-level header action, after Licences, not a Domain action", async () => {
    const header = html.match(/<header class="app-header">[\s\S]*?<\/header>/)?.[0];
    assert.ok(header);
    assert.match(header, /id="licences-link"[\s\S]*?id="return-button"[^>]*hidden>Connections<\/button>/);
    assert.doesNotMatch(html.match(/<main id="workspace-screen"[\s\S]*?<\/main>/)[0], /id="return-button"/);
    const app = startTestApp();
    assert.equal(app.get("return-button").hidden, true);
    await app.enter();
    assert.equal(app.get("return-button").hidden, false);
    app.get("return-button").dispatch("click");
    assert.equal(app.get("return-button").hidden, true);
    assert.equal(app.get("opening-screen").hidden, false);
});

test("the opening screen links to independent browser demos after the activity log", async () => {
    const opening = html.match(/<main id="opening-screen"[\s\S]*?<\/main>/)[0];
    assert.ok(opening.includes('href="#proofs-of-concept"'));
    assert.ok(opening.indexOf('id="proofs-of-concept"') > opening.indexOf('id="activity-log"'));
    const gallery = opening.slice(opening.indexOf('id="proofs-of-concept"'));
    const demos = [...gallery.matchAll(/<a\b[^>]*href="\.\/poc\/([\w-]+)\/index\.html"[^>]*>[\s\S]*?<\/a>/g)];
    assert.deepEqual(demos.map(([, name]) => name).sort(),
        ["caller-independence", "dimension-of-understanding", "instrument-detail", "instrument-reach",
            "linked-signals", "portable-research", "ways-of-seeing"]);
    for (const [link, name] of demos) {
        if (name === "instrument-reach") assert.match(link, /recursive self-improvement \(RSI\)/i);
        assert.match(link, /target="_blank"/);
        assert.match(link, /rel="noopener"/);
        const image = link.match(/<img [^>]*src="([^"]+)"/)[1];
        const png = await readFile(new URL(image, root));
        assert.equal(png.toString("ascii", 1, 4), "PNG");
        assert.equal(png.readUInt32BE(16), png.readUInt32BE(20), name);
        assert.ok((await readFile(new URL("poc/" + name + "/index.html", root), "utf8")).includes("<title>"));
    }
    assert.doesNotMatch(html, /<(?:script|iframe)\b[^>]*src="[^"]*poc\//);
});
