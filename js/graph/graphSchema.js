// Administrative graph schema lifecycle. Operational repositories do not
// import this module or execute schema changes.
export const A3_GRAPH_APPLICATION_ID = "structuredOutputWorkbenchA3";
export const A3_GRAPH_METADATA_KEY = "graph-schema";

// Inspect ALL metadata nodes (including unexpected keys), not just the expected key.
export const A3_GRAPH_STATUS_QUERY = `
    MATCH (metadata:A3GraphMetadata)
    RETURN metadata.key AS key,
           metadata.applicationId AS applicationId,
           metadata.schemaVersion AS schemaVersion,
           valueType(metadata.schemaVersion) AS versionType,
           metadata.createdAt AS createdAt,
           valueType(metadata.createdAt) AS createdAtType
    LIMIT 2
`;
export const GRAPH_CONTENT_QUERY = "MATCH (n) RETURN 1 AS present LIMIT 1";
export const ADVANCE_VERSION_QUERY = `
    MATCH (metadata:A3GraphMetadata {key: $key})
    WHERE metadata.applicationId = $applicationId
      AND metadata.schemaVersion = toInteger($previousVersion)
    SET metadata.schemaVersion = toInteger($nextVersion)
    RETURN metadata.schemaVersion AS schemaVersion
`;

function safeInteger(value) {
    if (typeof value === "number") return Number.isSafeInteger(value) ? value : null;
    if (value && typeof value.toNumber === "function" &&
        (typeof value.inSafeRange !== "function" || value.inSafeRange())) {
        const n = value.toNumber();
        return Number.isSafeInteger(n) ? n : null;
    }
    return null;
}

function consistencyError(detail) {
    return `Database consistency error: ${detail} Contact your DBA to investigate before continuing.`;
}

function status(migrations, state, appliedVersion, message) {
    const availableVersion = migrations.at(-1).version;
    return {
        state, appliedVersion, availableVersion, message,
        initialized: appliedVersion !== null,
        compatible: state === "ready",
        canMigrate: state === "uninitialised" || state === "migration-required"
    };
}

async function verified(client, migration) {
    for (const query of migration.verify) {
        const { records } = await client.execute(query);
        if (records?.length !== 1 || records[0].verified !== true) return false;
    }
    return true;
}

export async function readA3GraphStatus(client, migrations) {
    const { records } = await client.execute(A3_GRAPH_STATUS_QUERY);
    const make = (state, version, message) => status(migrations, state, version, message);
    if (!records.length) {
        const content = await client.execute(GRAPH_CONTENT_QUERY);
        if (content.records.length) {
            return make("consistency-error", null, consistencyError("The graph is not empty and A3GraphMetadata is missing."));
        }
        return make("uninitialised", null, "The graph is empty. Initialisation is required.");
    }
    if (records.length !== 1) {
        return make("consistency-error", null, consistencyError("Multiple A3GraphMetadata nodes exist."));
    }
    const metadata = records[0];
    const version = safeInteger(metadata.schemaVersion);
    if (metadata.key !== A3_GRAPH_METADATA_KEY ||
        metadata.applicationId !== A3_GRAPH_APPLICATION_ID ||
        metadata.versionType !== "INTEGER NOT NULL" ||
        version === null || version < 0 ||
        metadata.createdAtType !== "ZONED DATETIME NOT NULL" || !metadata.createdAt) {
        return make("consistency-error", null, consistencyError("A3GraphMetadata is invalid."));
    }
    const available = migrations.at(-1).version;
    if (version > available) {
        return make("newer", version, "The database schema is newer than this application. No downgrade is supported.");
    }

    // Verify the persistent metadata infrastructure and the current version's
    // schema contract. Do not enforce obsolete historical postconditions:
    // later migrations may deliberately replace earlier constraints.
    const checks = version === 0 ? [migrations[0]] : [migrations[0], migrations[version]];
    for (const migration of checks) {
        if (!await verified(client, migration)) {
            return make("consistency-error", version, consistencyError(`Recorded migration ${migration.name} failed verification.`));
        }
    }
    return version === available
        ? make("ready", version, `A3 graph schema version ${version} is ready.`)
        : make("migration-required", version, `Graph migration required: ${version} → ${available}.`);
}

export async function applyA3GraphMigrations(client, migrations, onProgress = () => {}) {
    // Always recheck eligibility immediately before the explicit action.
    let current = await readA3GraphStatus(client, migrations);
    if (current.compatible) return current;
    if (!current.canMigrate) throw new Error(current.message);

    const first = current.appliedVersion === null ? 0 : current.appliedVersion + 1;
    for (const migration of migrations.slice(first)) {
        onProgress(`Applying ${migration.name}…`);
        try {
            for (const query of migration.apply) await client.execute(query);
            if (!await verified(client, migration)) throw new Error("Schema verification returned false.");

            if (migration.version !== 0) {
                const result = await client.execute(ADVANCE_VERSION_QUERY, {
                    key: A3_GRAPH_METADATA_KEY,
                    applicationId: A3_GRAPH_APPLICATION_ID,
                    previousVersion: migration.version - 1,
                    nextVersion: migration.version
                });
                if (result.records?.length !== 1 ||
                    safeInteger(result.records[0].schemaVersion) !== migration.version) {
                    throw new Error("Could not confirm version advancement.");
                }
            }

            current = await readA3GraphStatus(client, migrations);
            if (current.appliedVersion !== migration.version ||
                (!current.compatible && !current.canMigrate)) {
                throw new Error(current.message);
            }
            onProgress(`Verified ${migration.name}; applied version ${migration.version}.`);
        }
        catch (error) {
            // Statements are independently committed. Do not promise rollback
            // or retry automatically, especially if a commit response was lost.
            throw new Error(`Migration ${migration.name} failed: ${error.message} No further migrations attempted. Check graph schema before retrying.`);
        }
    }
    return current;
}
