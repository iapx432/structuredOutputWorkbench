import { test } from "node:test";
import assert from "node:assert/strict";
import { trial, script, scenarios } from "./laboratory.mjs";

const expected = {
    ready: "Accepted", missing: "Decision missing at dispatch",
    late: "Decision missing at dispatch", delegate: "Accepted",
    copied: "No control", replaced: "Pause changed", revoked: "Grant changed"
};

for (const key of Object.keys(scenarios)) {
    test(key + " · direct and serialised requests", async () => {
        const host = trial(key);
        const actual = await host.deliver(host.issued);
        assert.deepEqual(await script(trial(key)), actual);
        assert.equal(actual.outcome, expected[key]);
        assert.equal(actual.atReturn, 0);
        assert.equal(actual.crossed, Number(expected[key] === "Accepted"));
    });
}

test("late approval cannot silently turn the old request into a fresh decision", async () => {
    const host = trial("late");
    const old = await script(host);
    assert.equal(old.request.decision, null);
    assert.equal(old.current.decision, "D1");
    assert.equal((await script(host)).crossed, 0);
    assert.equal((await host.deliver(host.fresh())).crossed, 1);
});

test("two simultaneous deliveries release one checkpoint once", async () => {
    const host = trial("ready");
    const results = await Promise.all([script(host), script(host)]);
    assert.deepEqual(results.map(r => r.outcome), ["Accepted", "Already resumed"]);
    assert.deepEqual(results.map(r => r.crossed), [1, 0]);
    assert.equal(results[0].events.filter(e => e.includes("work crossed")).length, 1);
});

test("naming Paul in the payload cannot give the runner control", async () => {
    const host = trial("copied");
    const report = await host.deliver({ ...host.issued, actor: "Paul" });
    assert.equal(report.outcome, "No control");
    assert.equal(report.crossed, 0);
});

test("checking approval only at delivery cannot distinguish two intentions", async () => {
    const ready = await script(trial("ready"));
    const late = await script(trial("late"));
    assert.deepEqual(ready.current, late.current);
    assert.equal(ready.actor, late.actor);
    assert.equal(ready.holder, late.holder);
    assert.notEqual(ready.request.decision, late.request.decision);
    assert.deepEqual([ready.crossed, late.crossed], [1, 0]);
});

test("a different control's progress does not count as my own", async () => {
    const r = await script(trial("replaced"));
    assert.ok(r.events.includes("Other control · work crossed pause 1"));
    assert.equal(r.crossed, 0);
    assert.equal(r.current.pause, 2);
});
