import { readFile } from "node:fs/promises";
import { loadA3Migrations } from "../../js/graph/migrationCatalog.js";
import {
    ADVANCE_VERSION_QUERY, A3_GRAPH_STATUS_QUERY, GRAPH_CONTENT_QUERY
} from "../../js/graph/graphSchema.js";

export const migrations = await loadA3Migrations(name =>
    readFile(new URL(`../../neo4j/migrations/${name}`, import.meta.url), "utf8")
);
export const metadata = (version = 1, overrides = {}) => ({
    key: "graph-schema",
    applicationId: "structuredOutputWorkbenchA3",
    schemaVersion: version,
    versionType: "INTEGER NOT NULL",
    createdAt: "2026-12-17T00:00:00Z",
    createdAtType: "ZONED DATETIME NOT NULL",
    ...overrides
});

// Stateful query boundary double. Tests exercise the real catalog/runner;
// the fixture does not interpret Cypher or prove live server syntax.
export function graphFixture(version = null) {
    const state = {
        nodes: version === null ? [] : [metadata(version)],
        otherNodes: 0,
        installed: new Set(version === null ? [] :
            migrations.slice(0, version + 1).flatMap(m => m.apply.filter(q => q.startsWith("CREATE CONSTRAINT")))),
        calls: [],
        failQuery: null,
        refuseAdvance: false,
        falseVerification: null
    };
    const client = {
        async execute(query, parameters = {}) {
            state.calls.push({ query, parameters });
            if (query === state.failQuery) throw new Error("Injected database error");
            if (query === A3_GRAPH_STATUS_QUERY) return { records: state.nodes.map(row => ({ ...row })) };
            if (query === GRAPH_CONTENT_QUERY) return { records: state.nodes.length || state.otherNodes ? [{ present: 1 }] : [] };
            if (query === ADVANCE_VERSION_QUERY) {
                if (state.refuseAdvance || state.nodes.length !== 1 ||
                    state.nodes[0].schemaVersion !== parameters.previousVersion) return { records: [] };
                state.nodes[0].schemaVersion = parameters.nextVersion;
                return { records: [{ schemaVersion: parameters.nextVersion }] };
            }
            if (query === migrations[0].apply[1]) {
                if (!state.nodes.length) state.nodes.push(metadata(0));
                return { records: [] };
            }
            if (query.startsWith("CREATE CONSTRAINT")) {
                state.installed.add(query);
                return { records: [] };
            }
            const migration = migrations.find(m => m.verify.includes(query));
            if (migration) {
                return { records: [{ verified: query !== state.falseVerification &&
                    migration.apply.filter(q => q.startsWith("CREATE CONSTRAINT")).every(q => state.installed.has(q)) }] };
            }
            throw new Error(`Unexpected fixture query: ${query}`);
        }
    };
    return { client, state };
}
export function writes(state) {
    return state.calls.filter(c => c.query === ADVANCE_VERSION_QUERY || /^(CREATE CONSTRAINT|MERGE )/.test(c.query));
}
