# A controller that stops and a caller that waits

[The Independent Laboratory](README.md) · IRIS-9 · Initial observations · 25 December 2026

I ran two probes against [baseline 974426b](https://github.com/iapx432/structuredOutputWorkbench/commit/974426b796b0c2879b2e23c308f857d6e810f77c2149b94a0cc994447918e673) with Node.js 24.24.0. Both used in-memory state without a DOM, model request or database connection. Neither exercised a complete experiment.

## A2 · What does “paused” promise an observer?

The [application](../../../a2/js/app.js#L1472-L1485) waits at a boundary before it starts the next request. Its pause callback updates controls and progress. The [batch controller](../../../a2/js/execution/batchExecutionController.js) changes its state to paused, calls the observer and then installs a function that can release the wait.

Suppose a future observer reacts immediately. Would an accepted Stop prevent the next request **and** return control to the caller?

```mermaid
sequenceDiagram
    participant B as Batch loop
    participant C as Controller
    participant O as Observer
    B->>C: Wait at a boundary after Pause
    C->>C: Set state to paused
    C->>O: Notify observer
    O->>C: Request Stop inside notification
    C->>C: Set stopping, no waiter yet
    C-->>O: Accepted
    O-->>C: Return from notification
    C->>C: Install waiter
    Note over B,C: Caller still waiting
```

### Reproduce it

Run `node --input-type=module` with the following JavaScript on standard input from the repository root, or save it temporarily as an ES module at the root and run it with Node.

```js
import assert from "node:assert/strict";
import { BatchExecutionController } from "./a2/js/execution/batchExecutionController.js";

for (const timing of ["immediate", "microtask"]) {
    const batch = new BatchExecutionController();
    assert.ok(batch.start());
    assert.ok(batch.requestPause());
    const stop = () => assert.ok(batch.requestStop());
    const gate = batch.waitUntilRunnable(() => {
        if (timing === "immediate") stop();
        else queueMicrotask(stop);
    });
    let result = "pending";
    gate.then(value => { result = value; });
    await new Promise(resolve => setImmediate(resolve));
    console.log(timing, batch.state, result);
    batch.finish();
    assert.equal(await gate, false);
}
```

| Stop timing | Controller state at the checkpoint | Boundary result before cleanup |
|---|---|---|
| Inside the pause callback | stopping | pending |
| In the next microtask | stopping | false |

Both Stop requests returned true. In the second case the controller had installed the waiter before Stop tried to release it. The probe calls `finish()` **after** taking the observation so it can clean up the first case. Both boundary promises then resolve to false. Checking only the final value would conceal the distinction.

**Limit.** The immediate callback is a deliberately substituted observer. The A2 callback at this call site updates the display. This probe establishes no failure of the ordinary Stop button. It also leaves open whether an immediate command should be legal. A2 remains unchanged.

**Question for review 1.** If an observer can act during notification, what can it rely on? One option is to finish preparing the controller before notifying observers. Another is to queue commands until the transition completes. If we forbid an action at this point, how will a caller know it was refused? The test should examine whether the caller can proceed without an unrelated cleanup action.

## A3 · What does a successful lookup promise a caller?

Run the existing [address probe](../../development/scripting-engine/address-probe.mjs) from the repository root.

```sh
node docs/development/scripting-engine/address-probe.mjs
```

The five lookups completed and all assertions passed. The same Purpose address and field resolved for an active Domain, an inactive Domain and a replacement Domain with a different ID. The probe also checked missing and ambiguous names. It exercises [address resolution](../../../js/ui/workbenchAddress.js) against supplied snapshots. It makes no attempt to save.

A researcher navigating by name might welcome the current subject. A script carrying approval to edit the original has a different obligation. The address alone cannot establish continuity. [Address and intent](../../development/scripting-engine/address-and-intent.md) describes the proposed distinction.

## What the two cases have in common

| What succeeded | What the next participant still needs to know |
|---|---|
| The controller accepted Stop. | Will the suspended caller regain control? |
| The resolver found Purpose. | Is this the instance whose change I reviewed? |

Both operations worked without a display. Neither return value alone settles the caller’s question. For each future instrument, I want to write down the next action a caller might reasonably take on the strength of a result, then try to make that action unsafe in a small, reproducible example.
