import { readdir, writeFile } from "node:fs/promises";
import { orderMigrationNames } from "../js/graph/migrationCatalog.js";

const root = new URL("../neo4j/migrations/", import.meta.url);
const files = (await readdir(root, { withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name.endsWith(".cypher"))
    .map(entry => entry.name);
const ordered = orderMigrationNames(files).map(entry => entry.name);
await writeFile(new URL("manifest.json", root), JSON.stringify(ordered, null, 4) + "\n");
console.log(`Migration manifest regenerated: versions 0–${ordered.length - 1}.`);
