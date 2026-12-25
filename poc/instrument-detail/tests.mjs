import test from "node:test";
import assert from "node:assert/strict";
import { subjects, revisions, measures, level } from "./evidence.js";

test("equal counts have different denominators and opposite rankings by grain", () => {
    const [a, b] = revisions.map(measures);
    assert.deepEqual(a.obs, { failed: 47, total: 100, rate: 0.47 });
    assert.deepEqual(b.obs, { failed: 47, total: 10000, rate: 0.0047 });
    assert.deepEqual(a.tests, { failed: 5, total: 10 });
    assert.deepEqual(b.tests, { failed: 9, total: 10 });
});

test("each test has one count within its population", () => {
    assert.equal(new Set(subjects).size, 10);
    for (const { failures, perTest } of revisions) {
        assert.equal(failures.length, subjects.length);
        assert.ok(failures.every(n => Number.isInteger(n) && n >= 0 && n <= perTest));
    }
});

test("another failure affects the verdict only in a previously passing test", () => {
    const count = failures => measures({ failures, perTest: 10 }).tests.failed;
    assert.equal(count([1, 0]), 1);
    assert.equal(count([2, 0]), 1);
    assert.equal(count([1, 1]), 2);
});

test("each tier needs room on both axes", () => {
    for (const [w, h, tier, smaller] of [
        [300, 156, "Summary", "Indicator"],
        [440, 225, "Comparison", "Summary"],
        [620, 390, "Evidence", "Comparison"]
    ]) {
        assert.equal(level(w, h), tier);
        assert.equal(level(w - 1, 560), smaller);
        assert.equal(level(960, h - 1), smaller);
    }
});
