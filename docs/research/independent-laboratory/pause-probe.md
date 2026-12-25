# Probe · One batch, two pauses and a change of control

[Review 2](pause-ownership.md) · [Earlier Stop observation](first-evidence.md)

**Node.js 24.24.0 · [Source baseline 322e697](https://github.com/iapx432/structuredOutputWorkbench/commit/322e69798b805fb47b28535473ec3accd2ce5dc4266e9b268d1d5242608b66ff)**

The [A2 controller](../../../a2/js/execution/batchExecutionController.js) supplies the pause, wait and resume operations. The harness supplies the views, pause counter, actor names and an illustrative exclusive grant. It deliberately keeps one batch alive. The A2 [Resume handler](../../../a2/js/app.js#L1180) does not implement this simulated transfer policy.

## Predictions and results

| Intervention | Observed result | What it tests |
|---|---|---|
| Detach the only listener and wait one event loop turn | Still paused, promise pending | Listener removal in this harness leaves the host alive. |
| Attach a second listener | It reads pause 1. Rowan’s request is refused by the harness. | Reading state can be separated from controlling it. |
| Deliver Paul’s original command, then repeat it | Accepted once. The waiting caller proceeds. | Changing views need not invalidate an issued instruction. |
| Replay that command at pause 2 | The harness refuses it. Calling the controller directly releases pause 2. | A bare Resume cannot identify the intended pause. |
| Transfer control away and back during pause 3 | Old command refused both times. A fresh command succeeds. | A holder’s name alone cannot express intervening revocation. |
| Resume inside the notification or one microtask later | Both report running. Only the deferred case releases the caller before cleanup. | Check the waiting operation independently of the state label. |

The first five cases illustrate the behaviour of a proposed policy. The final pair isolates the timing of calls to the existing controller. Neither part demonstrates a failure of the browser controls. There are no real permissions, browser detach events, model calls, durable checkpoints or cross-process locks in this test.

## Reproduce

From the repository root, supply this JavaScript to `node --input-type=module` on standard input or run it in a temporary root-level `.mjs` file.

```js
import assert from "node:assert/strict";
import { BatchExecutionController } from "./a2/js/execution/batchExecutionController.js";

const c = new BatchExecutionController();
assert.ok(c.start());
let pause = 0, grant = 1, holder = "Paul", gate;
const log = [];
const views = new Set();
function attach(name) {
    const report = () => log.push([name, pause, c.state]);
    views.add(report);
    report();
    return () => views.delete(report);
}
function suspend() {
    assert.ok(c.requestPause());
    pause++;
    gate = c.waitUntilRunnable(() => views.forEach(report => report()));
    assert.equal(c.state, "paused");
}
const prepare = actor => ({ actor, grant, pause });
function deliver(cmd) {
    if (cmd.actor !== holder || cmd.grant !== grant) return "authority";
    if (cmd.pause !== pause || c.state !== "paused") return "state";
    return c.resume() ? "accepted" : "refused";
}
function transfer(to) {
    holder = to;
    grant++;
}

const detach = attach("left");
suspend();
const first = prepare("Paul");
detach();
let settled = false;
gate.then(() => { settled = true; });
await new Promise(resolve => setImmediate(resolve));
assert.equal(settled, false);
assert.equal(c.state, "paused");
attach("right");
assert.deepEqual(log, [["left", 0, "running"], ["left", 1, "paused"],
    ["right", 1, "paused"]]);
assert.equal(deliver(prepare("Rowan")), "authority");
assert.equal(deliver(first), "accepted");
assert.equal(deliver(first), "state");
assert.equal(await gate, true);

suspend();
assert.deepEqual(log.at(-1), ["right", 2, "paused"]);
assert.equal(deliver(first), "state");
assert.equal(c.state, "paused");
assert.ok(c.resume()); // Bypass the proposed check with the same old intent.
assert.equal(await gate, true);

suspend();
const pending = prepare("Paul");
transfer("Rowan");
assert.equal(deliver(pending), "authority");
transfer("Paul");
assert.equal(deliver(pending), "authority");
assert.equal(c.state, "paused");
assert.equal(deliver(prepare("Paul")), "accepted");
assert.equal(await gate, true);
c.finish();
console.log("observation, repeated pause and control transfer passed");

for (const timing of ["inside", "deferred"]) {
    const batch = new BatchExecutionController();
    assert.ok(batch.start());
    assert.ok(batch.requestPause());
    const resume = () => assert.ok(batch.resume());
    const waiting = batch.waitUntilRunnable(() => {
        if (timing === "inside") resume();
        else queueMicrotask(resume);
    });
    let outcome = "pending";
    waiting.then(value => { outcome = value; });
    await new Promise(resolve => setImmediate(resolve));
    console.log(timing, batch.state, outcome);
    assert.equal(batch.state, "running");
    assert.equal(outcome, timing === "inside" ? "pending" : true);
    batch.finish();
    assert.equal(await waiting, timing === "deferred");
}
```

Expected console output at the recorded baseline

```text
observation, repeated pause and control transfer passed
inside running pending
deferred running true
```

The last pair records the boundary **before** cleanup. The controller calls the observer before installing the pause waiter. Inside the callback, Resume changes the state while there is no waiter to release. In that case `finish()` eventually releases the waiter with a false result. The deferred case returns true before cleanup. The assertions capture the observed A2 behaviour so future investigators can recognise a changed result.
