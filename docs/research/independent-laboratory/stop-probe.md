# One controller, two batches and a delayed Stop

[Review 1](instrument-grain.md) · [Independent Laboratory](README.md)

**Observed with Node.js 24.24.0 · [Source baseline fd2a640](https://github.com/iapx432/structuredOutputWorkbench/commit/fd2a6406c60569720900311f9db785a5aad5791809f7274a3510a6a43c52c6cb)**

**Prediction.** If a reference to the controller is enough to stop a particular batch, a command prepared for A cannot prevent B from proceeding after A finishes.

Use the unmodified A2 [controller](../../../a2/js/execution/batchExecutionController.js) and [progress function](../../../a2/js/execution/batchProgress.js). From the repository root, pass the block below to `node --input-type=module` on standard input, or run it as a temporary `.mjs` file at the root. No browser, database or model is involved.

### What we varied

Use the same controller for A and B within each case. Deliver the prepared command before A finishes, between batches or after B starts. Repeat the first and last cases with a target check. The harness uses explicit ordering so there is no dependence on timers. Each case starts with a fresh controller.

```js
import assert from "node:assert/strict";
import { BatchExecutionController } from "./a2/js/execution/batchExecutionController.js";
import { createBatchProgressSnapshot } from "./a2/js/execution/batchProgress.js";

for (const [timing, checkTarget, expected] of [
    ["before", false, [true, true]],
    ["between", false, [false, true]],
    ["after", false, [true, false]],
    ["after", true, ["stale", true]],
    ["before", true, [true, true]]
]) {
    const controller = new BatchExecutionController();
    let current = "A";
    assert.ok(controller.start());
    const snapshot = () => createBatchProgressSnapshot({
        currentExecutionNumber: 1, totalExecutions: 4,
        completedExecutions: 0, state: controller.state
    });
    const seen = snapshot();
    const target = current;
    const stop = () => checkTarget && current !== target
        ? "stale" : controller.requestStop();
    let reply;
    if (timing === "before") reply = stop();
    controller.finish();
    current = null;
    if (timing === "between") reply = stop();
    current = "B";
    assert.ok(controller.start());
    assert.deepEqual(snapshot(), seen);
    if (timing === "after") reply = stop();
    const canBProceed = await controller.waitUntilRunnable();
    assert.deepEqual([reply, canBProceed], expected);
    console.log(timing, checkTarget, reply, canBProceed);
    controller.finish();
}
```

### Recorded results

| Delivery | Target check | Stop reply | B can proceed |
|---|---|---|---|
| Before A finishes | Off | true | Yes |
| Between batches | Off | false | Yes |
| After B starts | Off | true | **No** |
| After B starts | On | stale | Yes |
| Before A finishes | On | true | Yes |

The controller alone rejected the request in the gap. Delivering it still later made it acceptable again. In the third case B could no longer proceed at its next boundary. The fourth case protected B. The fifth guards against an apparent fix that rejects every command.

### What the probe cannot establish

The harness assigns the labels, supplies equal progress inputs and simulates the caller. The snapshot equality assertion checks what the progress function returns for those inputs. The application can supply further context elsewhere. The probe does not show an error in the A2 user interface.

The extra check is local and synchronous. It illustrates what information matters. It supplies no guarantee across processes, a reused batch ID or an asynchronous gap between checking and acting. Stopping an in-flight model request, preserving evidence and resuming after a crash were outside this test.
