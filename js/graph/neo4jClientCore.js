/* =========================================
   A3 Neo4j client core

   Driver-independent connection and query lifecycle.
   The browser driver is supplied by neo4jDriver.js; tests inject a fake.
========================================= */

import { A3_DATABASE_NAME, validateA3Settings } from "../config/settings.js";


export function createNeo4jClient({ driverFactory }) {
    if (typeof driverFactory !== "function") {
        throw new Error("A Neo4j driverFactory function is required.");
    }

    let driver = null;
    let activeDatabase = null;
    let activeSettingsFingerprint = null;

    async function close() {
        const currentDriver = driver;
        driver = null;
        activeDatabase = null;
        activeSettingsFingerprint = null;

        if (currentDriver) {
            await currentDriver.close();
        }
    }

    async function connect(settings) {
        const validation = validateA3Settings(settings);
        if (!validation.valid) throw new Error(validation.errors.join(" "));

        const fingerprint = JSON.stringify(settings.neo4j);
        if (driver && activeSettingsFingerprint === fingerprint) {
            return {
                connected: true,
                database: activeDatabase,
                serverInfo: await driver.getServerInfo()
            };
        }

        await close();

        const nextDriver = driverFactory({
            url: settings.neo4j.url,
            userName: settings.neo4j.userName,
            password: settings.neo4j.password
        });

        try {
            await nextDriver.verifyConnectivity();

            const session = nextDriver.session({ database: A3_DATABASE_NAME });
            let databaseName;
            try {
                const result = await session.run("CALL db.info() YIELD name RETURN name AS database");
                databaseName = result.records?.[0]?.get("database");
            }
            finally {
                await session.close();
            }

            if (databaseName !== A3_DATABASE_NAME) {
                throw new Error(
                    `Connected database identity mismatch. Expected '${A3_DATABASE_NAME}', received '${databaseName ?? "unknown"}'.`
                );
            }

            const serverInfo = await nextDriver.getServerInfo();
            driver = nextDriver;
            activeDatabase = A3_DATABASE_NAME;
            activeSettingsFingerprint = fingerprint;

            return {
                connected: true,
                database: activeDatabase,
                serverInfo
            };
        }
        catch (error) {
            await nextDriver.close().catch(() => {});
            throw new Error(`A3 Neo4j connection failed: ${error.message}`);
        }
    }

    async function execute(cypher, parameters = {}) {
        if (!driver) throw new Error("A3 is not connected to Neo4j.");
        if (typeof cypher !== "string" || cypher.trim().length === 0) {
            throw new Error("A non-empty Cypher query is required.");
        }
        if (parameters === null || typeof parameters !== "object" || Array.isArray(parameters)) {
            throw new Error("Cypher parameters must be an object.");
        }

        const session = driver.session({ database: activeDatabase });
        try {
            const result = await session.run(cypher, parameters);
            return {
                records: (result.records ?? []).map(record =>
                    typeof record.toObject === "function" ? record.toObject() : record
                ),
                summary: result.summary ?? null
            };
        }
        finally {
            await session.close();
        }
    }

    return Object.freeze({ connect, close, execute });
}
