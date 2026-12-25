import { test } from "node:test";
import assert from "node:assert/strict";
import request from "./request.json" with { type: "json" };
import { run, inspect, differences, workspace } from "./exchange.mjs";

for (const key of ["substitute", "unknown", "denied"]) {
    test(key + " produces no execution record", () => {
        const reply = run({ ...request, authorised: true }, key);
        assert.equal(reply.resolved.baseline.name, request.conditions.baseline.name);
        assert.equal(reply.status, key === "denied" ? "Permission required" : "Stopped before run");
        assert.ok(!reply.record && !reply.result);
        if (key !== "denied") assert.equal(reply.changes[0].path, "baseline.id");
    });
}
test("sender and recipient cannot both omit a required identifier", () => {
    const absent = workspace("unknown");
    assert.equal(differences(absent, absent)[0].reason, "Missing");
});
test("same id with a different test definition stops before execution", () => {
    const changed = structuredClone(request);
    changed.conditions.tests[0].expected = "London";
    assert.equal(run(changed, "correct").changes[0].path, "tests.0.expected");
});
test("two failed observations count once", () => {
    const { result } = run(request, "correct");
    assert.deepEqual([result.failed, result.evaluated], [1, 3]);
    assert.deepEqual(result.rows[1].failed, [1, 2]);
});
test("same count hides a different failed revision", () => {
    const failure = key => run(request, key).result.rows.filter(t => t.verdict === "Failed").map(t => t.id);
    assert.deepEqual(failure("correct"), ["T2/r1"]);
    assert.deepEqual(failure("different"), ["T1/r1"]);
});
test("identical outputs, different actual inputs", () => {
    const a = run(request, "variation"), b = run(request, "drift");
    assert.deepEqual(a.resolved, b.resolved);
    assert.deepEqual(a.record.observations, b.record.observations);
    assert.equal(a.result.failed, 1);
    assert.equal(b.changes[0].path, "text.value");
    assert.ok(!b.result);
});
test("a third reader can reconstruct verdicts after JSON transport", () => {
    const { record, result } = run(request, "correct");
    const copy = JSON.parse(JSON.stringify(record));
    copy.observations.reverse();
    assert.deepEqual(inspect(request, copy).result, result);
});
test("explicit null and absent evidence differ", () => {
    const { result } = run(request, "incomplete");
    assert.equal(result.evaluated, 2);
    assert.deepEqual(result.rows[2].missing, [3]);
    assert.equal(result.rows[2].verdict, "Incomplete");
});
test("a duplicate cannot fill a missing repeat", () => {
    const { record } = run(request, "correct");
    record.observations[2] = record.observations[1];
    assert.equal(inspect(request, record).result.evaluated, 0);
});
test("unexpected observations cannot silently change the population", () => {
    const { record } = run(request, "correct");
    record.observations[0].repeat = 4;
    assert.equal(inspect(request, record).status, "Unexpected repeat");
});
test("malformed evidence cannot earn a verdict", () => {
    const { record } = run(request, "correct");
    record.observations[0].output = null;
    assert.equal(inspect(request, record).status, "Invalid evidence");
});
