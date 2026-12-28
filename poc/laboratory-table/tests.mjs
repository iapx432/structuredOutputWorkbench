import test from "node:test";
import assert from "node:assert/strict";
import "./trace/tests.mjs";
import "./cycles/tests.mjs";
import { defaults, follow, validate } from "./state.js";
import { collect, link, perspectives } from "./signals.js";
import { features, fold } from "./cycles/fold.js";
import { dimensions } from "./trace/dimensions.js";
import { measures } from "./trace/measures.js";
import { history } from "./trace/evidence.js";

const groups = collect();
const at = id => groups.find(g => g.batch.id === id);

test("each signal restores its source and a companion view of the same arrival", () => {
    assert.equal(groups.length, 33);
    assert.equal(groups.filter(g => g.both).length, 20);
    assert.equal(groups.flatMap(g => g.items).length, 88);
    for (const group of groups) {
        const { batch, items } = group;
        assert.equal(new Set(items.map(s => s.id)).size, items.length);
        for (const item of items) {
            const pair = perspectives(group, item);
            assert.deepEqual(pair[item.source], item.view);
            for (const [pane, view] of Object.entries(pair)) {
                assert.equal(view.batch, batch.id);
                const url = new URL(link(pane, view), "https://example.org/poc/laboratory-table/");
                assert.deepEqual(url.searchParams, new URLSearchParams(view));
            }
            const t = pair.trace;
            const d = dimensions.find(d => d.id === t.dimension);
            const reading = history.find(row => row[0].revision.id === t.revision)[batch.day];
            assert.ok(d.scope || reading.path);
            assert.ok(measures.some(m => m.id === t.attribute));
            const c = pair.cycles;
            const f = features.find(f => f.id === c.feature);
            const matches = fold(f, c.period, c.by).cells.filter(cell => cell.key === c.key)
                .flatMap(cell => cell.members.filter(r => r.batch === batch.id));
            assert.equal(matches.length, 1);
            assert.equal(+matches[0].position, item.slot);
            assert.equal(matches[0].id, batch.records[item.slot - 1].id);
        }
    }
});

test("following an identity changes both questions while keeping B61 position eight", () => {
    const g = at("B61");
    const forSignal = id => perspectives(g, g.items.find(s => s.id === id));
    const a = forSignal("cycle-8");
    const b = forSignal("identity-8");
    assert.deepEqual([a.trace.dimension, a.trace.revision, a.cycles.by, a.cycles.key], ["eligibility", 5, "slot", "8"]);
    assert.deepEqual([b.trace.dimension, b.trace.revision, b.cycles.by, b.cycles.key], ["identity", 4, "case", "J"]);
    assert.equal(a.trace.batch, b.cycles.batch);
});

test("a known exception, missing observations and agreement in error stay distinct", () => {
    const exceptions = at("B49").items.filter(i => i.source === "cycles");
    assert.deepEqual(exceptions.map(i => i.slot), [3, 6]);
    assert.ok(exceptions.every(i => i.title.includes("No retry")));
    assert.deepEqual(at("B50").items.map(s => s.id), ["loss"]);
    assert.deepEqual(at("B66").items.map(s => s.id), ["shared"]);
    assert.equal(at("B66").both, false);
});

test("a signal routes linked questions, leaves batch questions intact and cannot move a held view", () => {
    const focus = { day: 60, slot: 8, signal: "identity-8" };
    const original = { ...defaults, type: "trace", day: 2, slot: 1, signal: "" };
    const trace = { ...original, mode: "Linked" };
    const cycles = { ...original, type: "cycles", mode: "Linked" };
    const batch = { ...original, mode: "Batch" };
    const held = { ...original, mode: "Held" };
    for (const w of [trace, cycles, batch, held]) follow(w, focus, true);
    assert.equal(trace.revision, 4);
    assert.equal(trace.dimension, "identity");
    assert.equal(cycles.by, "case");
    assert.deepEqual(batch, { ...original, ...focus, mode: "Batch" });
    assert.deepEqual(held, { ...original, mode: "Held" });
    follow(trace, { day: 61, slot: 8, signal: "" });
    assert.deepEqual([trace.day, trace.slot, trace.dimension, trace.revision], [61, 8, "identity", 4]);
});

test("the complete layout must identify valid instruments and arrivals before replacing a table", () => {
    const focus = { day: 60, slot: 8, signal: "cycle-8" };
    const w = { ...defaults, ...focus, type: "trace", mode: "Batch", x: 1, y: 1, width: 400, height: 300, z: 1 };
    const saved = { version: 1, fixture: "synthetic-84-2026", focus, size: [1200, 800], windows: [w] };
    assert.deepEqual(validate(JSON.parse(JSON.stringify(saved))), saved);
    for (const change of [{ slot: 7 }, { revision: 6 }, { mode: "Copy" }, { type: "other" }, { width: 0 }]) {
        assert.throws(() => validate({ ...saved, windows: [w, { ...w, ...change }] }));
    }
    assert.throws(() => validate({ ...saved, focus: { ...focus, signal: "unknown" } }));
    assert.throws(() => validate({ ...saved, fixture: "different-population" }));
});

test("a saved narrator rectangle is optional and independent of evidence windows", () => {
    const saved = {
        version: 1, fixture: "synthetic-84-2026", size: [1200, 800],
        focus: { day: 60, slot: 8, signal: "identity-8" }, windows: []
    };
    const narrator = { x: 310, y: 40, width: 600, height: 420 };
    assert.equal(validate(saved), saved);
    const restored = validate({ ...saved, narrator });
    assert.deepEqual(restored.narrator, narrator);
    assert.equal(restored.windows.length, 0);
    assert.deepEqual(restored.focus, saved.focus);
    for (const invalid of [null, {}, { x: NaN }, { y: Infinity }, { width: 0 }, { height: -2 }]) {
        const rect = invalid && Object.keys(invalid).length ? { ...narrator, ...invalid } : invalid;
        assert.throws(() => validate({ ...saved, narrator: rect }));
    }
});
