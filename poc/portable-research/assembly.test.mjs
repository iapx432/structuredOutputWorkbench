// Adversarial appraisal of the Review 7 fixture. The fixture itself stays unchanged.
import { test } from "node:test";
import assert from "node:assert/strict";
import request from "./request.json" with { type: "json" };
import { inspect, run } from "./exchange.mjs";

const trials = {
    A: run(request, "correct").record,
    B: run(request, "different").record
};

// Simulate a collector that picks one arrival per repeat, across both trials.
// Keep the source labels outside the original receipt to serve as an independent check.
function assemble(sources) {
    const observations = Array.from(sources, (source, i) => {
        const observation = trials[source].observations.find(row => row.repeat === i + 1);
        return structuredClone(observation);
    });
    return { conditions: structuredClone(trials.A.conditions), observations };
}

// An experimental alternative. Bind each source before combining the streams.
// In a real collector the recorder would supply these labels at observation time.
const arrivals = Object.entries(trials).flatMap(([trial, record]) =>
    record.observations.map(observation => ({ trial, observation })));

function forTrial(expected, rows) {
    if (rows.some(row => !row.trial)) return "Unknown";
    if (rows.some(row => row.trial !== expected)) return "Wrong trial";
    return inspect(request, {
        conditions: trials[expected].conditions,
        observations: rows.map(row => row.observation)
    });
}

function failed(record) {
    const { status, result } = inspect(request, record);
    assert.equal(status, "Conditions match");
    assert.equal(result.evaluated, 3);
    return result.rows.filter(t => t.verdict === "Failed").map(t => t.id);
}

test("two intact trials fail one different test each", () => {
    assert.deepEqual(trials.A.conditions, trials.B.conditions);
    assert.deepEqual(failed(trials.A), ["T2/r1"]);
    assert.deepEqual(failed(trials.B), ["T1/r1"]);
});

test("one substituted observation creates a verdict neither trial earned", () => {
    assert.deepEqual(failed(assemble("ABA")), ["T1/r1", "T2/r1"]);
});

test("even comparing every recorded value cannot establish membership", () => {
    assert.deepEqual(assemble("AAB"), trials.A);
    assert.deepEqual(assemble("AAA"), trials.A);
});

test("enumerate all eight ways to select one source for each repeat", () => {
    const summary = [];
    for (const first of "AB") for (const second of "AB") for (const third of "AB") {
        const sources = first + second + third;
        const record = assemble(sources);
        const verdict = failed(record);
        // Candidate rule for a request specifically about trial A.
        const rows = arrivals.filter(row => sources[row.observation.repeat - 1] === row.trial);
        const belongsToA = Boolean(forTrial("A", rows).result);
        summary.push([sources, verdict.length, belongsToA]);
    }
    assert.deepEqual(summary, [
        ["AAA", 1, true],  ["AAB", 1, false],
        ["ABA", 2, false], ["ABB", 2, false],
        ["BAA", 1, false], ["BAB", 1, false],
        ["BBA", 1, false], ["BBB", 1, false]
    ]);
});

test("same rows, different question, and an unknown source", () => {
    const b = arrivals.filter(row => row.trial === "B").reverse();
    assert.equal(forTrial("A", b), "Wrong trial");
    assert.equal(forTrial("B", b).result.failed, 1);
    const [first, ...rest] = b;
    assert.equal(forTrial("B", [{ observation: first.observation }, ...rest]), "Unknown");
});

test("membership alone cannot establish a complete population", () => {
    const a = arrivals.filter(row => row.trial === "A");
    assert.equal(forTrial("A", [a[0], a[0], a[2]]).result.evaluated, 0);
});
