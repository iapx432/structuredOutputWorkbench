/* =========================================
   Neo4j Client

   Browser-based Neo4j JavaScript driver client.

   Responsibilities:
   1. Resolve Neo4j connection settings from structuredOutputWorkbench.
   2. Read the browser-local provider settings directly.
   3. Create and retain one shared driver instance.
   4. Verify database connectivity.
   5. Execute Cypher using short-lived sessions.
   6. Close the driver when explicitly requested.

   This module does not construct Cypher or render UI.
========================================= */

import neo4j from
    "https://cdn.jsdelivr.net/npm/neo4j-driver@6.3.0/lib/browser/neo4j-web.esm.min.js";

import { loadProviderSettings, validateNeo4jProviderSettings } from "../../../config/providerSettings.js";

let driverInstance = null;
let driverPromise = null;
let activeConnectionConfig = null;


/**
 * Resolve the configured connection without exposing
 * credential values to callers or console output.
 *
 * @returns {{instanceName:string,url:string,database:string,username:string,password:string}}
 */
function resolveConnectionConfig() {

    const stored = loadProviderSettings();
    if (!stored.exists || !stored.valid) {
        throw new Error(
            stored.error ?? "Workbench provider settings have not been configured."
        );
    }

    const validation = validateNeo4jProviderSettings(stored.settings);
    if (!validation.valid) {
        throw new Error(validation.errors.join(" "));
    }

    const neo4jSettings = stored.settings.providers.neo4j;

    return {
        instanceName: neo4jSettings.instanceName,
        url: neo4jSettings.url,
        database: neo4jSettings.databaseName,
        username: neo4jSettings.userName,
        password: neo4jSettings.password
    };

}


/**
 * Create the shared Neo4j driver once.
 *
 * A pending promise is retained so simultaneous callers
 * cannot create multiple driver instances.
 *
 * @returns {Promise<neo4j.Driver>}
 */
async function getDriver() {

    if (driverInstance) {
        return driverInstance;
    }

    if (!driverPromise) {

        driverPromise = (async () => {

            const connection = resolveConnectionConfig();

            const driver = neo4j.driver(
                connection.url,
                neo4j.auth.basic(
                    connection.username,
                    connection.password
                )
            );

            try {

                // Verify the connection before retaining the driver.
                await driver.verifyConnectivity();

                driverInstance = driver;
                activeConnectionConfig = connection;

                return driver;

            }
            catch (error) {

                await driver.close();
                activeConnectionConfig = null;

                throw new Error(
                    `Neo4j connectivity check failed: ${error.message}`
                );

            }

        })().catch(error => {

            // Permit a later connection attempt after failure.
            driverPromise = null;
            throw error;

        });

    }

    return driverPromise;

}


/**
 * Initialise the driver and verify database connectivity.
 *
 * @returns {Promise<{connected:boolean,serverInfo:Object}>}
 */
export async function connect() {

    const driver = await getDriver();
    const serverInfo = await driver.getServerInfo();

    // verifyConnectivity confirms the Bolt/auth handshake. This query also
    // confirms that the configured database is accessible to this user.
    const session = driver.session({
        database: activeConnectionConfig.database,
        defaultAccessMode: neo4j.session.READ
    });

    try {
        await session.run("RETURN 1 AS connected");
    }
    finally {
        await session.close();
    }

    return {
        connected: true,
        instanceName: activeConnectionConfig.instanceName,
        database: activeConnectionConfig.database,
        url: activeConnectionConfig.url,
        serverInfo
    };

}


/**
 * Verify that the existing driver can reach Neo4j.
 *
 * @returns {Promise<boolean>}
 */
export async function verifyConnectivity() {

    const driver = await getDriver();

    await driver.verifyConnectivity();

    return true;

}


/**
 * Execute a Cypher statement using a short-lived session.
 *
 * @param {string} cypher
 * @param {Object} parameters
 * @returns {Promise<{records:Array,summary:Object}>}
 */
async function runQuery(cypher, parameters = {}, accessMode = neo4j.session.WRITE) {

    if (typeof cypher !== "string" || cypher.trim().length === 0) {
        throw new Error("A non-empty Cypher query is required.");
    }

    if (
        parameters === null ||
        typeof parameters !== "object" ||
        Array.isArray(parameters)
    ) {
        throw new Error("Cypher parameters must be an object.");
    }

    const driver = await getDriver();
    const session = driver.session({
        database: activeConnectionConfig.database,
        defaultAccessMode: accessMode
    });

    try {

        const result = await session.run(cypher, parameters);

        const records = result.records.map(record => record.toObject());
        const sourceCounters = result.summary.counters;

        const counterNames = [
            "nodesCreated",
            "nodesDeleted",
            "relationshipsCreated",
            "relationshipsDeleted",
            "propertiesSet",
            "labelsAdded",
            "labelsRemoved",
            "indexesAdded",
            "indexesRemoved",
            "constraintsAdded",
            "constraintsRemoved",
            "systemsUpdates"
        ];

        const counters = {};

        for (const name of counterNames) {

            if (typeof sourceCounters[name] === "function") {
                const value = sourceCounters[name]();
                counters[name] =
                    value && typeof value.toNumber === "function"
                        ? value.toNumber()
                        : value;
            }

        }

        return {

            connection: {
                instanceName: activeConnectionConfig.instanceName,
                database: activeConnectionConfig.database
            },

            records,

            summary: {
                queryType: result.summary.queryType,
                counters
            }

        };

    }
    finally {

        await session.close();

    }

}


/**
 * Execute a Cypher statement in a write-capable session.
 * Retains the existing public interface for graph persistence.
 */
export async function executeQuery(cypher, parameters = {}) {
    return runQuery(cypher, parameters, neo4j.session.WRITE);
}


/**
 * Execute a Cypher statement in a read-only session.
 * Intended for analysis and inspection queries.
 */
export async function executeReadQuery(cypher, parameters = {}) {
    return runQuery(cypher, parameters, neo4j.session.READ);
}


/**
 * Close the shared driver and release its connection pool.
 *
 * Normally the browser closes WebSockets when the page unloads.
 * This function is provided for explicit connection lifecycle control.
 *
 * @returns {Promise<void>}
 */
export async function close() {

    if (driverPromise && !driverInstance) {
        try {
            await driverPromise;
        }
        catch (error) {
            // The initialisation failure is already propagated
            // to the caller that attempted to connect.
        }
    }

    if (driverInstance) {

        const driver = driverInstance;

        driverInstance = null;
        driverPromise = null;
        activeConnectionConfig = null;

        await driver.close();

    }
}
