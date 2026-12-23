import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
    PROVIDER_SETTINGS_STORAGE_KEY,
    buildOllamaTagsUrl,
    createDefaultProviderSettings,
    loadProviderSettings,
    saveProviderSettings,
    validateLlmProviderSettings,
    validateNeo4jProviderSettings,
    validateProviderSettingsStructure
} from "../js/config/providerSettings.js";
import {
    installConnectionSetup,
    testLlmConnection,
    testNeo4jConnection
} from "../js/ui/connectionSetup.js";
import { buildOllamaRequest } from "../js/llm/providers/ollama/ollamaRequest.js";


class MemoryStorage {
    #values = new Map();
    getItem(key) { return this.#values.has(key) ? this.#values.get(key) : null; }
    setItem(key, value) { this.#values.set(key, String(value)); }
}


const storage = new MemoryStorage();
const defaults = createDefaultProviderSettings();

const missing = loadProviderSettings(storage);
assert.equal(missing.exists, false);
assert.equal(missing.valid, false);
assert.equal(missing.settings.providers.neo4j.url, "neo4j://localhost:7687");
assert.equal(missing.settings.providers.llm.url, "http://localhost:11434/api/chat");
console.log("PASS: missing settings produce safe local endpoint defaults without credentials.");

const settings = createDefaultProviderSettings();
settings.providers.neo4j.instanceName = "assist";
settings.providers.neo4j.password = "test-password";

assert.equal(validateProviderSettingsStructure(settings).valid, true);
assert.equal(validateNeo4jProviderSettings(settings).valid, true);
assert.equal(validateLlmProviderSettings(settings).valid, true);

const saved = saveProviderSettings(settings, storage);
assert.equal(saved.version, 1);
assert.equal(storage.getItem(PROVIDER_SETTINGS_STORAGE_KEY).includes("test-password"), true);

const loaded = loadProviderSettings(storage);
assert.equal(loaded.exists, true);
assert.equal(loaded.valid, true);
assert.deepEqual(loaded.settings, settings);
console.log("PASS: structuredOutputWorkbench settings persist and reload in the declared version-1 shape.");

const requestWithLocalProviderUrl = buildOllamaRequest({
    composedRequest: {
        modelConfig: { model: { provider: "ollama", tag: "qwen3.5:4b" } },
        messages: []
    }
});
assert.equal(requestWithLocalProviderUrl.url, settings.providers.llm.url);
console.log("PASS: Ollama requests resolve their endpoint from the structuredOutputWorkbench localStorage settings.");

const malformed = loadProviderSettings({
    getItem: () => "{not-json"
});
assert.equal(malformed.exists, true);
assert.equal(malformed.valid, false);
assert.match(malformed.error, /not valid JSON/);
console.log("PASS: malformed stored settings are rejected without being treated as valid configuration.");

assert.equal(
    buildOllamaTagsUrl("http://localhost:11434/api/chat"),
    "http://localhost:11434/api/tags"
);
assert.equal(
    buildOllamaTagsUrl("http://127.0.0.1:11434/ollama/api/chat?x=1"),
    "http://127.0.0.1:11434/ollama/api/tags"
);
assert.throws(() => buildOllamaTagsUrl("http://localhost:11434/v1/chat/completions"), /end in \/api\/chat/);
console.log("PASS: Ollama connection testing derives the corresponding /api/tags endpoint.");

let llmRequest = null;
const llmResult = await testLlmConnection(settings, {
    fetchImpl: async (url, options) => {
        llmRequest = { url, options };
        return {
            ok: true,
            status: 200,
            json: async () => ({ models: [{ name: "qwen3.5:4b" }] })
        };
    }
});
assert.equal(llmResult.connected, true);
assert.equal(llmResult.modelCount, 1);
assert.equal(llmRequest.url, "http://localhost:11434/api/tags");
assert.equal(llmRequest.options.method, "GET");
console.log("PASS: LLM connection test validates an Ollama model-list response.");

await assert.rejects(
    () => testLlmConnection(settings, {
        fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({ status: "not-ollama" })
        })
    }),
    /models array/
);
console.log("PASS: LLM connection test rejects non-Ollama responses.");

const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: new MemoryStorage()
});

const clientCalls = [];
const fakeClient = {
    close: async () => { clientCalls.push("close"); },
    connect: async () => {
        clientCalls.push("connect");
        return { connected: true, instanceName: "assist", database: "neo4j" };
    }
};

try {
    const neo4jResult = await testNeo4jConnection(settings, {
        loadClient: async () => fakeClient
    });
    assert.equal(neo4jResult.connected, true);
    assert.deepEqual(clientCalls, ["close", "connect", "close"]);
}
finally {
    if (originalStorageDescriptor) {
        Object.defineProperty(globalThis, "localStorage", originalStorageDescriptor);
    }
    else {
        delete globalThis.localStorage;
    }
}
console.log("PASS: Neo4j connection test closes stale drivers, verifies the connection and releases the test driver.");

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const appSource = await readFile(
    fileURLToPath(new URL("../js/app.js", import.meta.url)),
    "utf8"
);
assert.match(html, /<body data-app-state="locked">/);
assert.match(html, /<section id="connection-setup"[\s\S]*?id="neo4j-url"[\s\S]*?id="llm-url"[\s\S]*?id="connection-continue"[^>]*disabled/);
assert.match(html, /class="connection-provider-install"[\s\S]*?Not got a local instance installed\?[\s\S]*?href="https:\/\/neo4j\.com\/docs\/desktop\/current\/installation\/"[^>]*>Neo4j Installer<\/a>/);
assert.match(html, /class="connection-provider-install"[\s\S]*?Not got a local instance installed\?[\s\S]*?href="https:\/\/ollama\.com\/download"[^>]*>Ollama Installer<\/a>/);
assert.match(html, /<div id="protocol" class="panel-content protocol-scroll"[^>]*>[\s\S]*?<section id="connection-setup"/);
assert.match(html, /<section class="provider-safety-warning"[\s\S]*?<h3 id="provider-safety-warning-heading">WARNING<\/h3>[\s\S]*?NOT a product[\s\S]*?browser's localStorage[\s\S]*?Do not use connection credentials[\s\S]*?Do not run experiments[\s\S]*?Capability boundary separation between application and LLM[\s\S]*?Asset design \(aka prompt structure\/content\/role\)[\s\S]*?Stability[\s\S]*?Probabilistic Profiling[\s\S]*?Capability Boundary Testing[\s\S]*?domain-neutral workbench[\s\S]*?<\/section>[\s\S]*?protocol-placeholder/);
assert.match(html, /#protocol\.protocol-scroll\s*\{[\s\S]*?overflow-y:\s*auto/);
assert.doesNotMatch(html, /<div id="protocol"[^>]*inert/);
assert.doesNotMatch(html, /body\[data-app-state="locked"\]\s+#protocol/);
assert.doesNotMatch(appSource, /const lockedElements = \[\s*document\.getElementById\("workspace-tabs"\),\s*document\.getElementById\("answer-panel"\),\s*protocol,/);
assert.match(html, /<section\s+id="analysis-view"[^>]*inert/);
assert.match(appSource, /setApplicationUnlocked\(false\)/);
assert.match(appSource, /onContinue:\s*\(\)\s*=>\s*\{[\s\S]*?setApplicationUnlocked\(true\)[\s\S]*?initializeExperimentContext\(\)/);
assert.match(appSource, /if \(!applicationUnlocked\) \{[\s\S]*?return;[\s\S]*?\}/);
console.log("PASS: provider setup remains visible while workspace views and execution controls start locked until Continue.");

class FakeElement {
    constructor(value = "") {
        this.value = value;
        this.textContent = "";
        this.disabled = false;
        this.dataset = {};
        this.listeners = new Map();
    }
    addEventListener(type, callback) {
        if (!this.listeners.has(type)) this.listeners.set(type, []);
        this.listeners.get(type).push(callback);
    }
    async dispatch(type) {
        for (const callback of this.listeners.get(type) ?? []) {
            await callback({ target: this });
        }
    }
}

function createConnectionFormDocument() {
    const ids = [
        "connection-setup", "neo4j-url", "neo4j-instance-name", "neo4j-database-name",
        "neo4j-user-name", "neo4j-password", "neo4j-test-button", "llm-url",
        "llm-test-button", "connection-continue", "connection-setup-status",
        "neo4j-test-status", "llm-test-status"
    ];
    const elements = new Map(ids.map(id => [id, new FakeElement()]));
    return {
        elements,
        getElementById: id => elements.get(id) ?? null
    };
}

const savedDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
const savedLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const connectionStorage = new MemoryStorage();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: connectionStorage });
const formDocument = createConnectionFormDocument();
Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { getElementById: formDocument.getElementById }
});

let continueCount = 0;
let lockCount = 0;
let neo4jTestCount = 0;
let llmTestCount = 0;
const setup = installConnectionSetup({
    onContinue: () => { continueCount++; },
    onLock: () => { lockCount++; },
    canTestConnections: () => true,
    testNeo4j: async settings => {
        neo4jTestCount++;
        return { connected: true, instanceName: settings.providers.neo4j.instanceName, database: settings.providers.neo4j.databaseName };
    },
    testLlm: async () => {
        llmTestCount++;
        return { connected: true, modelCount: 1 };
    }
});

const form = formDocument.elements;
assert.equal(form.get("connection-continue").disabled, true);
assert.equal(form.get("neo4j-url").value, "neo4j://localhost:7687");
assert.equal(form.get("llm-url").value, "http://localhost:11434/api/chat");

form.get("neo4j-password").value = "test-password";
await form.get("neo4j-password").dispatch("input");
await Promise.all([
    form.get("neo4j-test-button").dispatch("click"),
    form.get("llm-test-button").dispatch("click")
]);
assert.equal(neo4jTestCount, 1);
assert.equal(llmTestCount, 1);
assert.equal(form.get("connection-continue").disabled, false);
await form.get("connection-continue").dispatch("click");
assert.equal(continueCount, 1);

form.get("neo4j-url").value = "neo4j://localhost:7688";
await form.get("neo4j-url").dispatch("input");
assert.equal(lockCount, 1);
assert.equal(form.get("connection-continue").disabled, true);
await form.get("neo4j-test-button").dispatch("click");
assert.equal(neo4jTestCount, 2);
assert.equal(form.get("connection-continue").disabled, false);
await form.get("connection-continue").dispatch("click");
assert.equal(continueCount, 2);
assert.equal(JSON.parse(connectionStorage.getItem(PROVIDER_SETTINGS_STORAGE_KEY)).providers.neo4j.url, "neo4j://localhost:7688");
console.log("PASS: connection form persists edits, requires successful tests, unlocks only on Continue and relocks after settings change.");

// A valid existing settings object automatically initiates both provider tests.
const autoDocument = createConnectionFormDocument();
Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { getElementById: autoDocument.getElementById }
});
let autoNeo4jCount = 0;
let autoLlmCount = 0;
const autoSetup = installConnectionSetup({
    testNeo4j: async () => { autoNeo4jCount++; return { connected: true, instanceName: "assist", database: "neo4j" }; },
    testLlm: async () => { autoLlmCount++; return { connected: true, modelCount: 1 }; }
});
await autoSetup.ready;
assert.equal(autoNeo4jCount, 1);
assert.equal(autoLlmCount, 1);
assert.equal(autoDocument.elements.get("connection-continue").disabled, false);
console.log("PASS: valid saved provider settings are loaded and both connections are tested automatically on startup.");

if (savedDocument) Object.defineProperty(globalThis, "document", savedDocument);
else delete globalThis.document;
if (savedLocalStorage) Object.defineProperty(globalThis, "localStorage", savedLocalStorage);
else delete globalThis.localStorage;
