import test from "node:test";
import assert from "node:assert/strict";
import { collect, link, perspectives } from "./signals.js";
import { features, fold } from "../ways-of-seeing/fold.js";
import { dimensions } from "../dimension-of-understanding/dimensions.js";
import { measures } from "../dimension-of-understanding/measures.js";
import { history } from "../dimension-of-understanding/evidence.js";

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
                const url = new URL(link(pane, view), "https://example.org/poc/linked-signals/");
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
