import { searchKey } from "../js/ui/documentSearch.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { documents } from "../scripts/documentationIndex.mjs";
import { speechParts } from "../js/ui/listening.js";

const root = new URL("../", import.meta.url);
const entries = JSON.parse(readFileSync(new URL("documentation.json", root), "utf8"));

test("each listed document has a title, a unique path and readable content", () => {
    assert.equal(new Set(entries.map(d => d.path)).size, entries.length);
    for (const { title, path } of entries) {
        assert.ok(title && readFileSync(new URL(path, root), "utf8").trim(), path);
    }
    for (const path of ["README.md", "a2/README.md", "docs/research/stereopsis.md", "poc/README.md"]) {
        assert.ok(entries.some(d => d.path === path), path);
    }
});

test("the catalogue matches tracked documents", { skip: !existsSync(new URL(".git", root)) }, () => {
    assert.deepEqual(entries, documents(), "Stage document changes and run node scripts/documentationIndex.mjs");
});

test("long clauses are split for speech without dropping words", () => {
    const text = "one two three four five ".repeat(100).trim();
    const parts = speechParts({ title: "Test", text });
    assert.ok(parts.every(s => s.length <= 190));
    assert.equal(parts.join(" "), "Test. " + text);
});

test("Rowan’s notebook is discoverable with either apostrophe or none", () => {
    const path = "docs/development/team/rowan/rowan.md";
    const doc = entries.find(entry => entry.path === path);
    const key = searchKey(doc.title + " " + doc.path);
    for (const query of ["Rowan's notebook", "Rowan’s notebook", "rowans notebook", "rowan.md"]) {
        assert.ok(searchKey(query).split(" ").every(term => key.includes(term)), query);
    }
});
