// Closed synthetic fixture. The recipient owns the evaluator and the authority check.
export const cases = {
    substitute: "Same name, different baseline",
    unknown: "Missing baseline identity",
    denied: "No local permission",
    correct: "Intended baseline",
    variation: "Different response",
    different: "Different failing test",
    drift: "Input changed after the check",
    incomplete: "One result missing"
};

const tests = [
    { id: "T1/r1", property: "destination", expected: "Oxford" },
    { id: "T2/r1", property: "arrival", expected: "17:00" },
    { id: "T3/r1", property: "departure", expected: null }
];

// Resolved independently of the sender's request, including the expected values.
export function workspace(key) {
    if (!Object.hasOwn(cases, key)) throw Error("Unknown fixture");
    const baseline = { name: "journeyAssist / baseline / r2", id: "exp-12/r2" };
    if (key === "substitute") baseline.id = "exp-77/r2";
    if (key === "unknown") delete baseline.id;
    return {
        baseline,
        candidate: { id: "exp-18/r1", guidance: "Return the stated local time without conversion." },
        profile: "synthetic-local/r1",
        text: { id: "text-5/r1", value: "Arrive in Oxford at 17:00." },
        repeats: 3, group: "Outlier/r1", tests: structuredClone(tests)
    };
}

// Both sides must supply the fixture's required facts. Extra fields have no authority.
export function differences(expected, found) {
    const changes = [];
    function visit(shape, left, right, path) {
        if (left === undefined || right === undefined) {
            changes.push({ path, expected: left, found: right, reason: "Missing" });
        } else if (shape && typeof shape === "object") {
            if (!left || !right || typeof left !== "object" || typeof right !== "object" ||
                [left, right].some(v => Array.isArray(shape) !== Array.isArray(v) ||
                    (Array.isArray(v) && v.length !== shape.length))) {
                changes.push({ path, expected: left, found: right, reason: "Invalid shape" });
                return;
            }
            for (const field of Object.keys(shape)) {
                visit(shape[field], left[field], right[field], path ? path + "." + field : field);
            }
        } else if (!Object.is(left, right)) {
            changes.push({ path, expected: left, found: right, reason: "Changed" });
        }
    }
    visit(workspace("correct"), expected, found, "");
    return changes;
}

export function evaluate({ conditions, observations }) {
    const rows = conditions.tests.map(test => {
        const failed = [], missing = [];
        for (let repeat = 1; repeat <= conditions.repeats; repeat++) {
            const samples = observations.filter(o => o.repeat === repeat);
            if (samples.length !== 1 || !Object.hasOwn(samples[0].output, test.property)) {
                missing.push(repeat);
            } else if (samples[0].output[test.property] !== test.expected) {
                failed.push(repeat);
            }
        }
        const verdict = missing.length ? "Incomplete" : failed.length ? "Failed" : "Passed";
        return { id: test.id, verdict, failed, missing };
    });
    return { rows, failed: rows.filter(r => r.verdict === "Failed").length,
        evaluated: rows.filter(r => r.verdict !== "Incomplete").length };
}

// Inspection consumes the evidence. It never invokes the simulator.
export function inspect(request, record) {
    const changes = differences(request.conditions, record.conditions);
    if (changes.length) return { status: "Conditions differ", changes };
    if (!Array.isArray(record.observations) || record.observations.some(o =>
        !o || !o.output || typeof o.output !== "object" || Array.isArray(o.output))) {
        return { status: "Invalid evidence", changes };
    }
    if (record.observations.some(o => !Number.isInteger(o.repeat) ||
        o.repeat < 1 || o.repeat > record.conditions.repeats)) {
        return { status: "Unexpected repeat", changes };
    }
    return { status: "Conditions match", changes, result: evaluate(record) };
}

export function run(request, key) {
    const resolved = workspace(key);
    const changes = differences(request.conditions, resolved);
    if (changes.length) return { status: "Stopped before run", resolved, changes };
    if (key === "denied") return { status: "Permission required", resolved, changes };

    // Deliberate fault injection between resolution and consumption.
    const conditions = structuredClone(resolved);
    if (key === "drift") conditions.text.value = "Arrive in Oxford at 18:00.";
    const arrival = conditions.text.value.slice(-6, -1);
    const observations = Array.from({ length: conditions.repeats }, (_, i) => {
        const output = { destination: "Oxford", arrival, departure: null };
        if (key === "correct" && i < 2) output.arrival = "16:00";
        if (key === "variation") output.arrival = "18:00";
        if (key === "different" && i === 1) output.destination = "Oxford Street";
        if (key === "incomplete" && i === 2) delete output.departure;
        return { repeat: i + 1, output };
    });
    const record = { conditions, observations };
    return { resolved, record, ...inspect(request, record) };
}
