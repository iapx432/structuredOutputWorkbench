// Synthetic execution host. Each trial starts with a new, already installed wait.
export const scenarios = {
    ready: "Paul has reviewed pause 1",
    missing: "No decision recorded",
    late: "Paul approves after dispatch",
    delegate: "The runner has its own grant",
    copied: "The runner copies Paul's instruction",
    replaced: "Another control reaches pause 2",
    revoked: "Control leaves Paul and returns"
};

export function trial(scenario) {
    if (!Object.hasOwn(scenarios, scenario)) throw new Error("Unknown scenario");
    const events = [];
    const actor = ["delegate", "copied"].includes(scenario) ? "Runner" : "Paul";
    let holder = scenario === "delegate" ? "Runner" : "Paul";
    let grant = 1;
    let pause = 0;
    let decision;
    let waiting;

    function checkpoint() {
        const id = ++pause;
        decision = null;
        const { promise, resolve } = Promise.withResolvers();
        waiting = resolve;
        promise.then(receipt => {
            receipt.crossed++;
            events.push(receipt.source + " · work crossed pause " + id);
        });
        events.push("Batch A paused at " + id);
    }
    function approve() {
        decision = "D" + pause;
        events.push("Paul approved pause " + pause + " (" + decision + ")");
    }
    function transfer(to) {
        holder = to;
        grant++;
        events.push("Control to " + to + " (grant " + grant + ")");
    }
    function snapshot() {
        return { batch: "A", pause, grant, decision };
    }
    function accept(request, receipt) {
        // Actor comes from the simulated execution context, never the request.
        if (actor !== holder) return "No control";
        if (request.batch !== "A" || request.pause !== pause) return "Pause changed";
        if (request.grant !== grant) return "Grant changed";
        if (!waiting) return "Already resumed";
        if (!request.decision) return "Decision missing at dispatch";
        if (request.decision !== decision) return "Decision changed";
        waiting(receipt);
        waiting = null;
        return "Accepted";
    }

    checkpoint();
    if (!["missing", "late"].includes(scenario)) approve();
    const issued = Object.freeze(snapshot());
    let delivered = false;
    return {
        issued, actor,
        async deliver(request) {
            if (!delivered) {
                delivered = true;
                events.push(actor + " dispatched Resume");
                if (scenario === "late") approve();
                if (scenario === "revoked") {
                    transfer("Rowan");
                    transfer("Paul");
                }
                if (scenario === "replaced") {
                    events.push("Other control · " + accept(issued, { crossed: 0, source: "Other control" }));
                    await Promise.resolve();
                    checkpoint();
                    approve();
                }
            }
            const receipt = { crossed: 0, source: "This request" };
            const current = snapshot();
            const outcome = accept(request, receipt);
            events.push(outcome);
            const atReturn = receipt.crossed;
            await Promise.resolve();
            return { actor, holder, request, current, outcome, atReturn,
                crossed: receipt.crossed, events: [...events] };
        },
        fresh: snapshot
    };
}

// One literal instruction crosses a JSON boundary. No interpreter or eval.
export function script(host) {
    const text = JSON.stringify({ verb: "Resume", target: host.issued });
    const instruction = JSON.parse(text);
    return host.deliver(instruction.target);
}
