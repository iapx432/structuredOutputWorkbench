import { readFile } from "node:fs/promises";
import { startA3Application } from "../../js/app.js";
import { graphFixture, migrations, metadata } from "./graphFixture.mjs";
import { A3_GRAPH_STATUS_QUERY } from "../../js/graph/graphSchema.js";
import { fakeDocument, fakeElement } from "./domFixture.mjs";
import { domainFixture } from "./domainFixture.mjs";

const html = await readFile(new URL("../../index.html", import.meta.url), "utf8");

export function startTestApp(initialDomains = [], storage = { getItem: () => null, setItem() {} }) {
    const document = fakeDocument(html);
    const window = Object.assign(fakeElement(), { innerWidth: 1000, innerHeight: 800 });
    let loadCalls = 0, closeCalls = 0;
    const fixture = graphFixture();
    const { state } = fixture;
    const domain = domainFixture(initialDomains);
    const client = {
        async execute(query, params) {
            if (/^(CREATE|MATCH) \(d:Domain/.test(query)) return domain.execute(query, params);
            return fixture.client.execute(query, params);
        },
        async connect() { return { database: "structuredoutputworkbench" }; },
        async close() { closeCalls++; }
    };
    function setMode(mode) {
        state.failQuery = mode === "error" ? A3_GRAPH_STATUS_QUERY : null;
        state.nodes = mode === "missing" || mode === "foreign" ? [] : [metadata(mode === "ready" ? 2 : mode === "incompatible" ? 3 : 1)];
        state.otherNodes = mode === "foreign" ? 1 : 0;
        state.installed = graphFixture(mode === "ready" || mode === "incompatible" ? 2 : mode === "older" ? 1 : null).state.installed;
    }
    startA3Application({
        document, window,
        storage,
        loadClient: async () => { loadCalls++; return client; },
        loadMigrations: async () => migrations
    });
    const get = id => document.getElementById(id);
    const submit = () => {
        get("neo4j-password").value = "fake-test-password";
        get("connection-form").dispatch("submit");
    };
    const settle = () => new Promise(resolve => setImmediate(resolve));
    const enter = async () => {
        setMode("ready");
        submit();
        await settle();
        get("continue-button").dispatch("click");
        await settle();
    };
    return { get, window, document, submit, enter, settle, setMode, state, domain: domain.state, loadCalls: () => loadCalls, closeCalls: () => closeCalls };
}
