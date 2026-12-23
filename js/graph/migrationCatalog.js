// Static browser applications cannot enumerate server directories portably.
// The manifest lists filenames only; tests enforce exact directory coverage.
// Numeric filename prefixes define the version and sequence.
const migrationRoot = new URL("../../neo4j/migrations/", import.meta.url);

async function fetchText(name) {
    const response = await fetch(new URL(name, migrationRoot), { cache: "no-store" });
    if (!response.ok) throw new Error(`Cannot load migration resource '${name}': HTTP ${response.status}.`);
    return response.text();
}

export function orderMigrationNames(names) {
    if (!Array.isArray(names) || !names.length) throw new Error("Migration manifest is empty or invalid.");
    const ordered = names.map(name => {
        const match = typeof name === "string" && /^(0|[1-9]\d*)-[A-Za-z][A-Za-z0-9_-]*\.cypher$/.exec(name);
        if (!match || !Number.isSafeInteger(Number(match[1]))) throw new Error(`Invalid migration filename: ${name}`);
        return { name, version: Number(match[1]) };
    }).sort((a, b) => a.version - b.version);
    for (let i = 0; i < ordered.length; i++) {
        if (ordered[i].version !== i) throw new Error(`Migration sequence has a gap or duplicate at version ${i}.`);
    }
    return ordered;
}

// Explicit statement markers avoid splitting on semicolons inside Cypher
// literals/comments. Each block is exactly one server statement. Verification
// blocks are read-only and must return a single boolean column 'verified'.
export function parseMigration(source, name) {
    const apply = [], verify = [];
    let section = null, lines = [];
    function flush() {
        if (!section) return;
        const statement = lines.join("\n").trim().replace(/;\s*$/, "");
        if (!statement || !statement.split("\n").some(line => line.trim() && !line.trim().startsWith("//"))) {
            throw new Error(`Empty migration statement in ${name}.`);
        }
        (section === "apply" ? apply : verify).push(statement);
        lines = [];
    }
    for (const line of source.split(/\r?\n/)) {
        const marker = /^\s*\/\/ @(apply|verify)\s*$/.exec(line);
        if (marker) {
            flush();
            if (marker[1] === "apply" && verify.length) throw new Error(`Apply statement after verification in ${name}.`);
            section = marker[1];
        }
        else if (section) lines.push(line);
        else if (line.trim() && !line.trim().startsWith("//")) throw new Error(`Unmarked statement in ${name}.`);
    }
    flush();
    if (!verify.length) throw new Error(`Missing verification in ${name}.`);
    return { apply, verify };
}

export async function loadA3Migrations(readText = fetchText) {
    const ordered = orderMigrationNames(JSON.parse(await readText("manifest.json")));
    const migrations = await Promise.all(ordered.map(async entry => ({
        ...entry, ...parseMigration(await readText(entry.name), entry.name)
    })));
    if (!migrations[0].apply.length) throw new Error("Migration 0 must establish metadata infrastructure.");
    return migrations;
}
