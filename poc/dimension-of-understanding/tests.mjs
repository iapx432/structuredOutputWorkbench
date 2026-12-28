import test from "node:test";
import assert from "node:assert/strict";
import { batches, history, judge, revisions } from "./evidence.js";
import { dimensions } from "./dimensions.js";
import { waveform } from "./cues.js";
import { speechParts } from "../../js/ui/listening.js";

const at = (title, day, revision = 4) => dimensions.find(d => d.title === title)
    .inspect(history[revisions.findIndex(r => r.id === revision)][day]);
const fields = result => Object.fromEntries(result.fields);

test("changing the question preserves the acquisition and every case", () => {
    assert.equal(batches.length, 84);
    assert.equal(new Set(batches.map(b => b.date)).size, 84);
    assert.equal(history.length, 5);
    assert.equal(dimensions.length, 11);
    const before = JSON.stringify(history);
    for (const d of dimensions) {
        const spoken = speechParts({ title: d.title, text: d.question + " " + d.description });
        assert.ok(spoken.join(" ").includes(d.description));
        for (const row of history) {
            row.forEach((reading, i) => {
                assert.equal(reading.batch, batches[i]);
                const { tone, label, fields } = d.inspect(reading);
                assert.ok(d.legend.some(([key]) => key === tone), d.title + " " + tone);
                assert.ok(label && !/undefined|NaN/.test(label));
                assert.equal(fields.length, 3);
                if (d.scope) assert.deepEqual(d.inspect(reading), d.inspect(history[0][i]));
            });
        }
    }
    assert.equal(JSON.stringify(history), before);
});

test("the apparent gain on 23 November coincides with two case substitutions", () => {
    assert.equal(batches[48].date, "23 Nov");
    assert.equal(at("Reported result", 47).label, "6 / 8 passed");
    assert.equal(fields(at("Reported result", 47)).Failed, "G H");
    assert.equal(at("Reported result", 48).label, "8 / 8 passed");
    assert.deepEqual(at("Population size", 47), at("Population size", 48));
    const membership = fields(at("Population identity", 48));
    assert.equal(membership["Planned but unjudged"], "G H");
    assert.equal(membership["Judged outside plan"], "I J");
});

test("lost recording, unsupported format, exclusion and failure remain distinct", () => {
    assert.equal(at("Instrument reach", 0, 5).tone, "off");
    assert.equal(at("Instrument reach", 22, 5).label, "Mapped");
    assert.equal(at("Instrument reach", 48, 5).label, "Direct");
    assert.equal(at("Evidence adequacy", 49).label, "0 / 8 recorded");
    assert.equal(fields(at("Evidence adequacy", 49))["Independent times"], "8 / 8");
    for (const { id } of revisions) {
        assert.equal(at("Reported result", 49, id).tone, "gap");
        assert.equal(at("Differential behaviour", 49, id).tone, "gap");
    }
    const retry = history[0].find(r => r.excluded.length && r.captured.length === 8);
    const day = retry.batch.day;
    assert.equal(at("Eligibility", day, 5).tone, "amber");
    assert.equal(at("Eligibility", day, 4).tone, "mint");
    assert.equal(fields(at("Differential behaviour", day)).Unpaired, retry.excluded.length);
    for (const row of history) for (const r of row) {
        assert.equal(r.rows.filter(a => a.status === "Fail").length, r.judged.length - r.passed.length);
        assert.ok(r.paired.every(a => a.pass !== undefined && a.candidate.pass !== undefined));
    }
});

test("agreement is conditional on shared judgements and can conceal error", () => {
    assert.equal(at("Differential behaviour", 0, 3).label, "No pairs");
    assert.equal(at("Common-mode error", 52).label, "No check");
    assert.equal(fields(at("Common-mode error", 52))["Shared errors"], "Unknown");
    assert.equal(batches[65].date, "10 Dec");
    assert.equal(at("Differential behaviour", 65).label, "0 differ");
    assert.equal(fields(at("Differential behaviour", 65))["Paired verdicts"], "8 / 8");
    assert.equal(fields(at("Common-mode error", 65))["Shared errors"], "H");
    assert.equal(at("Evidence fidelity", 65).label, "-18 ms");
    assert.ok(batches[65].records.every(r => r.control - r.ms === 18));
    assert.equal(at("Common-mode error", 65, 5).label, "Reference");
});

test("a five millisecond perturbation applies the selected rule to the original recording", () => {
    assert.equal(judge(3, 250), false);
    assert.equal(judge(4, 250), true);
    assert.equal(judge(1, 255), false);
    assert.equal(judge(2, 255), true);
    assert.equal(fields(at("Boundary sensitivity", 65))["Flip at +5 ms"], "None");
    assert.equal(fields(at("Boundary sensitivity", 65, 3))["Flip at +5 ms"], "H");
    assert.equal(fields(at("Boundary sensitivity", 47))["Flip at +5 ms"], "F");
    assert.equal(batches[65].records.at(-1).ms, 245);
});

test("tap and brush have different lengths with a bounded peak and soft edges", () => {
    for (const rate of [44100, 48000]) {
        for (const [axis, seconds] of [["time", 0.052], ["dimension", 0.104]]) {
            const samples = waveform(axis, rate);
            assert.equal(samples.length, Math.ceil(seconds * rate));
            assert.ok(Math.abs(Math.max(...samples.map(Math.abs)) - 0.21) < 0.001);
            assert.ok(Math.abs(samples[0]) < 0.001 && Math.abs(samples.at(-1)) < 0.001);
        }
    }
});
