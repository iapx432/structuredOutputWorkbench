/* =========================================
   Batch Execution Controller

   Coordinates run, pause, resume and stop requests
   at safe boundaries between sequential executions.

   Pause and stop do not abort an in-flight LLM request.
   The current execution is allowed to finish and its
   evidence is persisted before the next boundary.
========================================= */

export class BatchExecutionController {

    constructor() {
        this._state = "idle";
        this._stopRequested = false;
        this._pauseResolver = null;
    }

    get state() {
        return this._state;
    }

    get stopRequested() {
        return this._stopRequested;
    }

    start() {
        if (this._state !== "idle") {
            return false;
        }

        this._stopRequested = false;
        this._setState("running");
        return true;
    }

    requestPause() {
        if (this._state !== "running") {
            return false;
        }

        this._setState("pause-requested");
        return true;
    }

    resume() {
        if (this._state !== "paused") {
            return false;
        }

        this._setState("running");
        this._releasePauseWaiter();
        return true;
    }

    requestStop() {
        if (this._state === "idle" || this._state === "stopping") {
            return false;
        }

        this._stopRequested = true;
        this._setState("stopping");
        this._releasePauseWaiter();
        return true;
    }

    /**
     * Wait at a batch boundary until execution can continue.
     * Returns false when a stop has been requested.
     *
     * @param {Function|null} onPaused Called after pause takes effect.
     * @returns {Promise<boolean>}
     */
    async waitUntilRunnable(onPaused = null) {

        if (this._stopRequested || this._state === "stopping") {
            return false;
        }

        if (this._state === "pause-requested") {
            this._setState("paused");
            onPaused?.();

            await new Promise(resolve => {
                this._pauseResolver = resolve;
            });
        }

        return this._state === "running" && !this._stopRequested;

    }

    finish() {
        this._releasePauseWaiter();
        this._stopRequested = false;
        this._setState("idle");
    }

    _setState(state) {
        this._state = state;
    }

    _releasePauseWaiter() {
        if (this._pauseResolver) {
            const resolve = this._pauseResolver;
            this._pauseResolver = null;
            resolve();
        }
    }

}
