import test from "node:test";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { orderMigrationNames, parseMigration, loadA3Migrations } from "../js/graph/migrationCatalog.js";
import {
    ADVANCE_VERSION_QUERY, A3_GRAPH_STATUS_QUERY, GRAPH_CONTENT_QUERY,
    applyA3GraphMigrations, readA3GraphStatus
} from "../js/graph/graphSchema.js";
import { migrations, graphFixture, metadata, writes } from "./helpers/graphFixture.mjs";

test("manifest contains every migration file exactly once and numeric order handles 10+", async () => {
    const files = await readdir(new URL("../neo4j/migrations/", import.meta.url));
    assert.deepEqual(migrations.map(m => m.name).sort(), files.filter(f => f.endsWith(".cypher")).sort());
    const names = Array.from({ length: 13 }, (_, i) => `${i}-Test.cypher`).reverse();
    assert.deepEqual(orderMigrationNames(names).map(m => m.version), Array.from({ length: 13 }, (_, i) => i));
    for (const bad of [[], ["1-Only.cypher"], ["0-A.cypher", "0-B.cypher"], ["0-A.cypher", "2-B.cypher"], ["00-A.cypher"], ["../0-A.cypher"]]) {
        assert.throws(() => orderMigrationNames(bad));
    }
});

test("catalog rejects missing verification, malformed statements and unavailable files", async () => {
    assert.throws(() => parseMigration("// @apply\nRETURN 1", "test"));
    assert.throws(() => parseMigration("RETURN 1\n// @verify\nRETURN true AS verified", "test"));
    assert.throws(() => parseMigration("// @verify\n", "test"));
    assert.throws(() => parseMigration("// @verify\nRETURN true AS verified\n// @apply\nRETURN 1", "test"));
    const parsed = parseMigration("// @apply\nRETURN 'a;b';\n// @verify\nRETURN true AS verified;", "test");
    assert.deepEqual(parsed.apply, ["RETURN 'a;b'"]);
    await assert.rejects(loadA3Migrations(async name => {
        if (name === "manifest.json") return '["0-Initial.cypher"]';
        throw new Error("HTTP 404");
    }), /HTTP 404/);
});

test("checking an empty database is read-only and permits explicit bootstrap", async () => {
    const { client, state } = graphFixture();
    const result = await readA3GraphStatus(client, migrations);
    assert.equal(result.state, "uninitialised");
    assert.equal(result.appliedVersion, null);
    assert.equal(result.availableVersion, 2);
    assert.equal(result.canMigrate, true);
    assert.deepEqual(state.calls.map(c => c.query), [A3_GRAPH_STATUS_QUERY, GRAPH_CONTENT_QUERY]);
    assert.deepEqual(writes(state), []);
});

test("fresh database applies 0, 1, 2 in order and only the runner advances later versions", async () => {
    const { client, state } = graphFixture();
    const progress = [];
    const result = await applyA3GraphMigrations(client, migrations, message => progress.push(message));
    assert.equal(result.state, "ready");
    assert.equal(state.nodes[0].schemaVersion, 2);
    assert.equal(state.nodes[0].createdAt, metadata(0).createdAt);
    assert.deepEqual(writes(state).map(c => c.query), [
        ...migrations[0].apply,
        ADVANCE_VERSION_QUERY,
        ...migrations[2].apply,
        ADVANCE_VERSION_QUERY
    ]);
    assert.deepEqual(writes(state).filter(c => c.query === ADVANCE_VERSION_QUERY).map(c => c.parameters.nextVersion), [1, 2]);
    assert.deepEqual(progress.filter(p => p.startsWith("Verified")).map(p => Number(p.at(-2))), [0, 1, 2]);
    assert.equal(state.installed.size, 3);
    state.calls.length = 0;
    assert.equal((await applyA3GraphMigrations(client, migrations)).compatible, true);
    assert.deepEqual(writes(state), []);
});

test("existing version 1 is checked read-only, then upgraded without re-running 0 or changing identity", async () => {
    const { client, state } = graphFixture(1);
    const before = { ...state.nodes[0] };
    assert.equal((await readA3GraphStatus(client, migrations)).state, "migration-required");
    assert.deepEqual(writes(state), []);
    await applyA3GraphMigrations(client, migrations);
    assert.deepEqual(writes(state).map(c => c.query), [...migrations[2].apply, ADVANCE_VERSION_QUERY]);
    assert.deepEqual(state.nodes[0], { ...before, schemaVersion: 2 });
});

test("valid version 0 resumes at 1 without bootstrap again", async () => {
    const { client, state } = graphFixture(0);
    await applyA3GraphMigrations(client, migrations);
    assert.deepEqual(writes(state).filter(c => c.query === ADVANCE_VERSION_QUERY).map(c => c.parameters.nextVersion), [1, 2]);
    assert.ok(!writes(state).some(c => migrations[0].apply.includes(c.query)));
});

test("foreign, duplicate, malformed or inconsistent databases are blocked without writing", async () => {
    for (const configure of [
        s => { s.otherNodes = 1; },
        s => { s.nodes = [metadata(1), metadata(1, { key: "unexpected" })]; },
        s => { s.nodes = [metadata(1, { key: "unexpected" })]; },
        s => { s.nodes = [metadata(1, { applicationId: "foreign" })]; },
        s => { s.nodes = [metadata(1, { createdAt: null })]; },
        s => { s.nodes = [metadata(1, { createdAtType: "STRING NOT NULL" })]; },
        s => { s.nodes = [metadata(1, { schemaVersion: "1", versionType: "STRING NOT NULL" })]; },
        s => { s.nodes = [metadata(1, { versionType: "FLOAT NOT NULL" })]; },
        s => { s.nodes = [metadata(-1)]; },
        s => { s.nodes = [metadata(1)]; } // Missing recorded metadata constraint
    ]) {
        const { client, state } = graphFixture();
        configure(state);
        const status = await readA3GraphStatus(client, migrations);
        assert.equal(status.state, "consistency-error");
        assert.match(status.message, /Database consistency error.*DBA/);
        assert.equal(status.canMigrate, false);
        await assert.rejects(applyA3GraphMigrations(client, migrations), /Database consistency error/);
        assert.deepEqual(writes(state), []);
    }
});

test("integer wrapper accepted, newer version and recorded schema drift blocked", async () => {
    const { client, state } = graphFixture(2);
    state.nodes[0].schemaVersion = { toNumber: () => 2, inSafeRange: () => true };
    assert.equal((await readA3GraphStatus(client, migrations)).compatible, true);
    state.nodes[0].schemaVersion = 3;
    assert.equal((await readA3GraphStatus(client, migrations)).state, "newer");
    await assert.rejects(applyA3GraphMigrations(client, migrations), /newer/);
    state.nodes[0].schemaVersion = 2;
    state.installed.delete(migrations[2].apply[1]);
    assert.equal((await readA3GraphStatus(client, migrations)).state, "consistency-error");
    await assert.rejects(applyA3GraphMigrations(client, migrations), /consistency error/);
    assert.deepEqual(writes(state), []);
});

test("partial migration fails before advancing; retry restarts that migration", async () => {
    const { client, state } = graphFixture(1);
    const later = { name: "3-Later.cypher", version: 3, apply: ["CREATE CONSTRAINT later"], verify: ["RETURN true AS verified"] };
    state.failQuery = migrations[2].apply[1];
    await assert.rejects(applyA3GraphMigrations(client, [...migrations, later]), /2-Domain.cypher failed/);
    assert.equal(state.nodes[0].schemaVersion, 1);
    assert.ok(state.installed.has(migrations[2].apply[0]));
    assert.ok(!state.calls.some(c => c.query === later.apply[0] || c.query === ADVANCE_VERSION_QUERY));
    state.calls.length = 0;
    state.failQuery = null;
    await applyA3GraphMigrations(client, migrations);
    assert.deepEqual(writes(state).map(c => c.query), [...migrations[2].apply, ADVANCE_VERSION_QUERY]);
    assert.equal(state.nodes[0].schemaVersion, 2);
});

test("failed verification and failed metadata advancement both prevent a later migration", async () => {
    for (const configure of [
        s => { s.falseVerification = migrations[2].verify[0]; },
        s => { s.refuseAdvance = true; }
    ]) {
        const { client, state } = graphFixture(1);
        configure(state);
        await assert.rejects(applyA3GraphMigrations(client, migrations), /2-Domain.cypher failed/);
        assert.equal(state.nodes[0].schemaVersion, 1);
        if (state.falseVerification) assert.ok(!state.calls.some(c => c.query === ADVANCE_VERSION_QUERY));
    }
});

test("interrupted bootstrap with invalid metadata reports consistency error on recheck", async () => {
    const { client, state } = graphFixture();
    state.falseVerification = migrations[0].verify[0];
    await assert.rejects(applyA3GraphMigrations(client, migrations), /0-MetadataInfrastructureInitialisation.cypher failed/);
    assert.equal(state.nodes[0].schemaVersion, 0);
    assert.equal((await readA3GraphStatus(client, migrations)).state, "consistency-error");
    await assert.rejects(applyA3GraphMigrations(client, migrations), /Database consistency error/);
});

test("a later schema version may supersede earlier postconditions without changing released migration files", async () => {
    const { client, state } = graphFixture(1);
    state.nodes[0].schemaVersion = 3;
    const latest = { version: 3, name: "3-Replacement.cypher", apply: [], verify: ["RETURN true AS verified"] };
    const originalExecute = client.execute;
    client.execute = async (query, parameters) => {
        if (query === latest.verify[0]) return { records: [{ verified: true }] };
        return originalExecute(query, parameters);
    };
    // Version 3 intentionally replaces version 2 constraints; version 0
    // infrastructure is retained and validated.
    assert.equal((await readA3GraphStatus(client, [...migrations, latest])).compatible, true);
    assert.ok(!state.calls.some(c => migrations[2].verify.includes(c.query)));
});
