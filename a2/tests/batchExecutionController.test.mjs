import assert from "node:assert/strict";
import { BatchExecutionController } from "../js/execution/batchExecutionController.js";

// A new batch starts in the idle state and can be started exactly once.
{
    const controller = new BatchExecutionController();
    assert.equal(controller.state, "idle");
    assert.equal(controller.start(), true);
    assert.equal(controller.state, "running");
    assert.equal(controller.start(), false);
    controller.finish();
}
console.log("PASS: controller starts once and returns to idle after finish.");

// Pause takes effect at the next execution boundary, then Run resumes it.
{
    const controller = new BatchExecutionController();
    controller.start();
    assert.equal(controller.requestPause(), true);
    assert.equal(controller.state, "pause-requested");

    let pauseCallbackCalled = false;
    const wait = controller.waitUntilRunnable(() => {
        pauseCallbackCalled = true;
        assert.equal(controller.state, "paused");
    });

    assert.equal(controller.state, "paused");
    assert.equal(pauseCallbackCalled, true);
    assert.equal(controller.resume(), true);
    assert.equal(await wait, true);
    assert.equal(controller.state, "running");
    controller.finish();
}
console.log("PASS: pause waits at a boundary and Run resumes the same batch.");

// Stop during an execution prevents the next execution from starting.
{
    const controller = new BatchExecutionController();
    controller.start();
    assert.equal(controller.requestStop(), true);
    assert.equal(controller.state, "stopping");
    assert.equal(await controller.waitUntilRunnable(), false);
    assert.equal(controller.stopRequested, true);
    controller.finish();
}
console.log("PASS: Stop prevents subsequent executions.");

// Stop while paused releases the pause wait and ends the batch.
{
    const controller = new BatchExecutionController();
    controller.start();
    controller.requestPause();
    const wait = controller.waitUntilRunnable();
    assert.equal(controller.state, "paused");
    assert.equal(controller.requestStop(), true);
    assert.equal(await wait, false);
    assert.equal(controller.state, "stopping");
    controller.finish();
}
console.log("PASS: Stop releases a paused batch immediately.");

// A pause request can also be pending before the first execution boundary.
{
    const controller = new BatchExecutionController();
    controller.start();
    controller.requestPause();
    controller.requestStop();
    assert.equal(await controller.waitUntilRunnable(), false);
    controller.finish();
}
console.log("PASS: Stop overrides a pending Pause request.");

console.log("PASS: all batch execution control tests.");
