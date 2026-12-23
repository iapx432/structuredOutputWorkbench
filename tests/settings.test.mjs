import test from "node:test";
import assert from "node:assert/strict";
import {
    A3_DATABASE_NAME,
    A3_SETTINGS_STORAGE_KEY,
    createDefaultA3Settings,
    loadA3Settings,
    saveA3Settings,
    validateA3Settings,
    validateA3SettingsStructure
} from "../js/config/settings.js";

class MemoryStorage {
    #values = new Map();
    getItem(key) { return this.#values.has(key) ? this.#values.get(key) : null; }
    setItem(key, value) { this.#values.set(key, String(value)); }
}

test("A3 settings use a distinct storage key and target the dedicated database", () => {
    const settings = createDefaultA3Settings();
    assert.equal(A3_SETTINGS_STORAGE_KEY, "structuredOutputWorkbenchA3");
    assert.equal(settings.neo4j.databaseName, "structuredoutputworkbench");
    assert.equal(validateA3SettingsStructure(settings).valid, true);
});

test("A3 settings save and reload independently", () => {
    const storage = new MemoryStorage();
    const settings = createDefaultA3Settings();
    settings.neo4j.password = "local-test-password";

    const saved = saveA3Settings(settings, storage);
    const loaded = loadA3Settings(storage);

    assert.equal(saved.neo4j.databaseName, A3_DATABASE_NAME);
    assert.equal(loaded.exists, true);
    assert.equal(loaded.valid, true);
    assert.deepEqual(loaded.settings, saved);
});

test("A3 settings reject a database other than the dedicated A3 target", () => {
    const settings = createDefaultA3Settings();
    settings.neo4j.databaseName = "neo4j";
    settings.neo4j.password = "password";

    const result = validateA3Settings(settings);
    assert.equal(result.valid, false);
    assert.match(result.errors.join(" "), /isolated to the 'structuredoutputworkbench'/);
});

test("A3 settings require valid Neo4j connection details", () => {
    const settings = createDefaultA3Settings();
    settings.neo4j.password = "password";
    assert.equal(validateA3Settings(settings).valid, true);

    settings.neo4j.url = "http://localhost:7474";
    assert.match(validateA3Settings(settings).errors.join(" "), /valid Neo4j URL/);

    settings.neo4j.url = "neo4j://127.0.0.1:7687";
    settings.neo4j.password = "";
    assert.match(validateA3Settings(settings).errors.join(" "), /password/);
});

test("malformed A3 settings are rejected without changing A2 settings", () => {
    const storage = new MemoryStorage();
    storage.setItem("structuredOutputWorkbench", JSON.stringify({ version: 1, a2: true }));
    storage.setItem(A3_SETTINGS_STORAGE_KEY, "{not-json");

    const loaded = loadA3Settings(storage);
    assert.equal(loaded.exists, true);
    assert.equal(loaded.valid, false);
    assert.match(loaded.error, /not valid JSON/);
    assert.equal(storage.getItem("structuredOutputWorkbench"), JSON.stringify({ version: 1, a2: true }));
});
