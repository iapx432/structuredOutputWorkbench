import assert from "node:assert/strict";
import { createDomainRepository } from "../../js/domain/domainRepository.js";

// Observe the real repository's request. The recorder never executes Cypher.
let sent;
const repository = await createDomainRepository({
    async execute(query, parameters) {
        sent = { query, parameters };
        return { records: [{ domain: parameters }] };
    }
});
await repository.update("10000000-0000-4000-8000-000000000001", { purpose: "New" });
console.log("A3 update parameters:", Object.keys(sent.parameters).join(", "));
console.log("A3 query mentions ETag:", /etag/i.test(sent.query));

// Everything below is a model. A and B reviewed the same draft and policy.
// P changes that policy. A and B never write it.
function orders(events) {
    if (!events.length) return [[]];
    return events.flatMap(e => orders(events.filter(x => x !== e)).map(xs => [e, ...xs]));
}
const expected = Object.freeze({ draft: 17, policy: 3 });
function run(order, mode, pinned = false) {
    const db = { ...expected, author: null };
    const accepted = [];
    for (const actor of order) {
        if (actor === "P") { db.policy++; continue; }
        // One indivisible model step. No real database or lock is involved.
        if (mode !== "preview" && db.draft !== expected.draft) continue;
        const policy = pinned ? expected.policy : db.policy;
        if (mode === "dependencies" && policy !== expected.policy) continue;
        db.draft++;
        db.author = actor;
        accepted.push(actor);
    }
    assert.equal(db.draft, 17 + accepted.length);
    assert.equal(db.author, accepted.at(-1) ?? null);
    return accepted;
}
const totals = [0, 0, 0];
for (const order of orders(["A", "B", "P"])) {
    // Independent rule: only the first event can be an eligible writer.
    const valid = order[0] === "P" ? [] : [order[0]];
    const outcomes = ["preview", "draft", "dependencies"].map(mode => run(order, mode));
    assert.deepEqual(outcomes[2], valid);
    assert.deepEqual(run(order, "dependencies", true), [order.find(x => x !== "P")]);
    outcomes.forEach((accepted, i) => {
        if (accepted.some(actor => !valid.includes(actor))) totals[i]++;
    });
    console.log(order.join(""), ...outcomes.map(list => list.join("") || "-"));
}
assert.deepEqual(totals, [6, 2, 0]);
console.log("Schedules admitting a stale write:", ...totals);

// A candidate must satisfy the complete intended result before publication.
function stage(transform) {
    const stored = { version: 17, purpose: "old", scope: "old" };
    const wanted = { purpose: "new", scope: "new" };
    const candidate = transform({ ...stored }, wanted);
    if (candidate.purpose !== wanted.purpose || candidate.scope !== wanted.scope)
        return stored;
    return { ...candidate, version: stored.version + 1 };
}
assert.deepEqual(stage((copy, wanted) => ({ ...copy, purpose: wanted.purpose })),
    { version: 17, purpose: "old", scope: "old" });
assert.deepEqual(stage((copy, wanted) => ({ ...copy, ...wanted })),
    { version: 18, purpose: "new", scope: "new" });
console.log("Pinned policy and staged result checks passed");

// A confirmed graph effect and a conditional local presentation are separate.
const initial = { subject: "A", selection: 1, edit: 5, latest: 17,
    text: "proposed", zoom: 1 };
function deliver(view, reply) {
    if (!reply) return "unconfirmed";
    if (view.subject !== reply.subject || view.selection !== initial.selection)
        return "selection changed";
    if (view.edit !== initial.edit) return "new local edit";
    if (view.latest > reply.version) return "newer evidence";
    view.latest = reply.version;
    view.text = reply.text;
    return "shown";
}
for (const [name, changes, outcome] of [
    ["unchanged", {}, "shown"],
    ["zoom only", { zoom: 2 }, "shown"],
    ["A to B", { subject: "B", selection: 2, text: "B draft" }, "selection changed"],
    ["A to B to A", { selection: 3 }, "selection changed"],
    ["continued typing", { edit: 6, text: "later draft" }, "new local edit"],
    ["newer result", { latest: 19, text: "newer" }, "newer evidence"],
    ["lost reply", {}, "unconfirmed"]
]) {
    const receipt = Object.freeze({ subject: "A", version: 18, text: "saved" });
    const view = { ...initial, ...changes };
    const before = { ...view };
    const result = deliver(view, name === "lost reply" ? null : receipt);
    assert.equal(result, outcome);
    assert.deepEqual(view, result === "shown"
        ? { ...before, latest: 18, text: "saved" } : before);
    console.log(name, "=>", result);
}
