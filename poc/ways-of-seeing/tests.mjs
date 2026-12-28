import test from "node:test";
import assert from "node:assert/strict";
import { features, fold } from "./fold.js";
import { batches } from "../shared/acquisition.js";

test("changing period or grouping preserves all arrivals and the unknown flags", () => {
    const before = JSON.stringify(batches);
    for (const feature of features) {
        const source = feature.id === "retry" ? batches.slice(42) : batches;
        const flags = source.flatMap(b => b.records.map(feature.match));
        for (const by of ["case", "slot"]) for (let p = 1; p <= 14; p++) {
            const { cells } = fold(feature, p, by);
            const arrivals = cells.flatMap(c => c.members.map(r => r.batch + "." + r.position));
            assert.equal(arrivals.length, flags.length);
            assert.equal(new Set(arrivals).size, flags.length);
            assert.equal(cells.reduce((n, c) => n + c.known, 0), flags.filter(v => v !== null).length);
            assert.equal(cells.reduce((n, c) => n + c.hits, 0), flags.filter(Boolean).length);
        }
    }
    assert.equal(JSON.stringify(batches), before);
});

test("three and nine days reveal different detail in exactly the same retry flags", () => {
    const retry = features.find(f => f.id === "retry");
    const { rows } = fold(retry, 3, "slot");
    assert.deepEqual([true, false, null].map(v => rows.filter(r => r.flag === v).length), [36, 289, 11]);
    assert.deepEqual([1, 2, 3].map(day => rows.filter(r => r.phase === day && r.flag).length), [36, 0, 0]);
    const cell = (by, key) => fold(retry, 9, by).cells.find(c => c.key === key && c.phase === 1);
    const eighth = cell("slot", "8");
    assert.equal(eighth.hits, 5);
    assert.deepEqual(eighth.members.map(r => r.id), [..."HHJHH"]);
    assert.equal(cell("case", "H").hits, 4);
    assert.deepEqual(cell("case", "J").members.map(r => r.batch), ["B61"]);
    const gap = rows.filter(r => r.batch === "B50");
    assert.equal(gap.length, 8);
    assert.ok(gap.every(r => r.flag === null && r.phase === 2));
});
