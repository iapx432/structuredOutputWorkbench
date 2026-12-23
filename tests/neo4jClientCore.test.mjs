import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultA3Settings } from "../js/config/settings.js";
import { createNeo4jClient } from "../js/graph/neo4jClientCore.js";

function createFakeDriver({ database = "structuredoutputworkbench", failVerify = false } = {}) {
    const calls = [];
    let closed = false;
    const driver = {
        verifyConnectivity: async () => {
            calls.push("verifyConnectivity");
            if (failVerify) throw new Error("connection refused");
        },
        getServerInfo: async () => ({ agent: "Neo4j/test", address: "127.0.0.1:7687" }),
        session: ({ database: selectedDatabase }) => {
            calls.push(["session", selectedDatabase]);
            return {
                run: async (query, parameters) => {
                    calls.push(["run", query, parameters]);
                    if (query.includes("db.info()")) {
                        return { records: [{ get: key => key === "database" ? database : null }] };
                    }
                    return { records: [{ toObject: () => ({ ok: true }) }], summary: { queryType: "w" } };
                },
                close: async () => calls.push("session.close")
            };
        },
        close: async () => {
            closed = true;
            calls.push("driver.close");
        }
    };
    return { driver, calls, wasClosed: () => closed };
}

test("A3 client verifies the selected A3 database before retaining its driver", async () => {
    const fake = createFakeDriver();
    const client = createNeo4jClient({ driverFactory: () => fake.driver });
    const settings = createDefaultA3Settings();
    settings.neo4j.password = "test-password";

    const result = await client.connect(settings);
    assert.equal(result.connected, true);
    assert.equal(result.database, "structuredoutputworkbench");
    assert.ok(fake.calls.some(call => Array.isArray(call) && call[0] === "session" && call[1] === "structuredoutputworkbench"));

    const queryResult = await client.execute("RETURN 1 AS ok");
    assert.deepEqual(queryResult.records, [{ ok: true }]);
    await client.close();
    assert.equal(fake.wasClosed(), true);
});

test("A3 client closes the driver when the database identity is wrong", async () => {
    const fake = createFakeDriver({ database: "neo4j" });
    const client = createNeo4jClient({ driverFactory: () => fake.driver });
    const settings = createDefaultA3Settings();
    settings.neo4j.password = "test-password";

    await assert.rejects(() => client.connect(settings), /identity mismatch/);
    assert.equal(fake.wasClosed(), true);
});

test("A3 client releases the driver after a connectivity failure", async () => {
    const fake = createFakeDriver({ failVerify: true });
    const client = createNeo4jClient({ driverFactory: () => fake.driver });
    const settings = createDefaultA3Settings();
    settings.neo4j.password = "test-password";

    await assert.rejects(() => client.connect(settings), /connection refused/);
    assert.equal(fake.wasClosed(), true);
});
