import test from "node:test";
import assert from "node:assert/strict";
import { trials, revisions, replay, summary, assessed, matched, differs, lostDay } from "./evidence.js";

test("common reach retains the register and pairs only readings of the same trial", () => {
    assert.equal(trials.length, 84);
    assert.equal(new Set(trials.map(t => t.id)).size, 84);
    for (const measure of ["total", "first"]) {
        for (const bridge of [false, true]) {
            const { runs, pairs } = replay(measure, bridge);
            for (const v of revisions.slice(1)) {
                assert.equal(pairs[v].length, trials.length);
                for (const { i } of trials) {
                    const a = runs[5][i], b = runs[v][i], pair = pairs[v][i];
                    assert.equal(matched(pair), assessed(a) && assessed(b));
                    if (matched(pair)) assert.equal(pair.delta, a.value - b.value);
                    else assert.equal(differs(pair), false);
                }
            }
        }
    }
});

test("an E2 mapping exposes five differences without rewriting existing pairs or repairing capture", () => {
    const before = replay("total", false).pairs[4];
    const after = replay("total", true).pairs[4];
    assert.deepEqual(summary(before), { count: 41, differences: 7, oldest: 42, unbroken: 50 });
    assert.deepEqual(summary(after), { count: 62, differences: 12, oldest: 21, unbroken: 50 });
    for (const { i, era } of trials) {
        if (era !== 2) assert.deepEqual(after[i], before[i]);
    }
    assert.equal(after[lostDay].state, "lost");
    assert.equal(trials[lostDay].date, "24 Nov");
    assert.equal(after[23].delta, -38);
});

test("a total cannot establish when the first attempt ended", () => {
    const first = replay("first", true);
    assert.deepEqual(first, replay("first", false));
    assert.equal(summary(first.pairs[4]).count, 41);
    assert.equal(first.pairs[4][23].state, "unreadable");
    assert.deepEqual(summary(first.pairs[1]), { count: 0, differences: 0, oldest: -1, unbroken: -1 });
});

test("an unchecked replay and a missing trace interrupt continuity independently of the oldest pair", () => {
    const { pairs } = replay("total", true);
    assert.equal(pairs[3][54].state, "unknown");
    assert.equal(pairs[3][lostDay].state, "lost");
    assert.equal(summary(pairs[3]).unbroken, 55);
    assert.equal(summary(pairs[3]).oldest, 21);
    assert.equal(summary(pairs[1]).unbroken, -1);
    assert.equal(summary(pairs[1]).count, 41);
});
