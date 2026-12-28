import { judge, referenceRevision } from "./evidence.js";

function closestFlip(r) {
    // Try both signs at each whole millisecond. A change of more than the
    // greatest observed time crosses every positive threshold in this fixture.
    const bound = Math.max(...r.judged.map(a => a.ms)) + 1;
    for (let size = 1; size <= bound; size++) {
        const changes = [];
        for (const sign of [-1, 1]) {
            const ids = r.judged.filter(a => judge(r.revision.id, a.ms + sign * size) !== a.pass).map(a => a.id);
            if (!ids.length) continue;
            const who = ids.length === 8 ? "All eight" : ids.join(", ");
            changes.push(who + (sign > 0 ? " +" + size + " ms to fail" : " −" + size + " ms to pass"));
        }
        if (changes.length) return [size, changes.join(" · ")];
    }
    return [null, "No change found"];
}

const mean = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const countText = r => r.judged.length + " cases judged";
const ms = " ms";

// Each reading carries the value, its basis and an optional partial-coverage flag.
export const measures = [
    { id: "margin", name: "Nearest verdict change", units: ms, domain: [0, 10], guide: 5, get: closestFlip },
    { id: "rate", name: "Pass rate", units: "%", domain: [0, 100],
        get: r => [100 * r.passed.length / r.judged.length, r.passed.length + " passed out of " + countText(r)] },
    { id: "judged", name: "Cases judged", domain: [0, 8],
        get: r => [r.judged.length, r.captured.length + " captured · " + r.excluded.length + " excluded"] },
    { id: "sensitive", name: "Sensitive at ±5 ms", domain: [0, 8],
        get: r => [r.judged.filter(a => [-5, 5].some(d => judge(r.revision.id, a.ms + d) !== a.pass)).length, countText(r)] },
    { id: "mean", name: "Mean time · judged", units: ms, domain: [200, 300], guide: 250,
        get: r => [mean(r.judged.map(a => a.ms)), countText(r) + " · raw times"] },
    { id: "slowest", name: "Slowest time · judged", units: ms, domain: [200, 300], guide: 250,
        get: r => [Math.max(...r.judged.map(a => a.ms)), countText(r) + " · raw times"] },
    { id: "range", name: "Time range · judged", units: ms, domain: [0, 80],
        get(r) {
            const times = r.judged.map(a => a.ms);
            return [Math.max(...times) - Math.min(...times), "Slowest minus fastest · " + countText(r)];
        } },
    { id: "excluded", name: "Cases excluded", domain: [0, 8],
        get: r => [r.excluded.length, r.captured.length + " recorded · " + countText(r)] },
    { id: "retries", name: "Recorded retries", shared: true, domain: [0, 4],
        get(r) {
            const known = r.rows.filter(a => a.retry !== null);
            return known.length
                ? [known.filter(a => a.retry).length, known.length + " of 8 flags known", known.length < 8]
                : [null, r.batch.era < 2 ? "Retry flags were not collected" : "Retry flags missing"];
        } },
    { id: "captured", name: "Times captured", shared: true, domain: [0, 8],
        get: r => [r.captured.length, "8 arrivals registered"] },
    { id: "offset", name: "Mean clock offset", shared: true, domain: [-20, 20], guide: 0, units: ms,
        get(r) {
            const checked = r.captured.filter(a => a.control !== null);
            return checked.length
                ? [mean(checked.map(a => a.ms - a.control)), "Recorder minus control · " + checked.length + " pairs", checked.length < 8]
                : [null, r.captured.length ? "No independent check" : "No primary times"];
        } },
    { id: "disagreements", name: "Disagreements with R5", domain: [0, 8],
        get(r) {
            if (r.revision.id === referenceRevision) return [null, "Select a revision other than R5"];
            return r.paired.length
                ? [r.paired.filter(a => a.pass !== a.candidate.pass).length, r.paired.length + " paired judgements"]
                : [null, "No paired verdicts"];
        } }
];

export function readValue(measure, reading) {
    if (!measure.shared) {
        if (!reading.captured.length) return [null, "No primary times"];
        if (!reading.path) return [null, "Format outside this revision’s reach"];
        if (!reading.judged.length) return [null, "No verdicts"];
    }
    return measure.get(reading);
}
