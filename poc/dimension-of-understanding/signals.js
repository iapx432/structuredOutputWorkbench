import { history, plan, limit } from "./evidence.js";
import { measures, readValue } from "./measures.js";

// Projections report the batch and how to revisit it. Neither view needs
// the other's rendering code. A batch can raise more than one question.
export function traceSignals() {
    const signals = [];
    const older = history.find(row => row[0].revision.id === 4);
    const candidate = history.find(row => row[0].revision.id === 5);
    const margin = measures.find(m => m.id === "margin");
    for (const r of older) {
        const { batch, rows, captured } = r;
        const add = (id, title, text, dimension, attribute, slot, revision = 4) => signals.push({
            source: "trace", batch: batch.id, id, title, text, slot,
            view: { batch: batch.id, revision, dimension, attribute }
        });
        const outside = rows.filter(a => !plan.includes(a.id));
        if (outside.length) {
            add("roster", "Different cases", outside.map(a => a.id).join(" and ") + " arrived outside the plan.",
                "identity", "rate", rows.indexOf(outside.at(-1)) + 1, r.path ? 4 : 3);
        }
        if (captured.length < rows.length) {
            add("loss", "Missing primary times", captured.length + " of " + rows.length + " arrivals have a time.",
                "adequacy", "captured", rows.findIndex(a => a.ms === null) + 1);
        }
        const later = candidate[batch.day];
        if (later.excluded.length) {
            add("exclusion", "Retries excluded", "R5 judged " + later.judged.length + " cases. R4 judged " + r.judged.length + ".",
                "eligibility", "excluded", later.rows.indexOf(later.excluded.at(-1)) + 1, 5);
        }
        const wrong = r.checked.filter(a => a.pass === a.candidate.pass && a.pass !== (a.control <= limit));
        if (wrong.length) {
            add("shared", "Shared error", "R4 and R5 contradict the control on " + wrong.map(a => a.id).join(", ") + ".",
                "shared-error", "offset", rows.indexOf(wrong[0]) + 1);
        }
        if (!r.judged.length) continue;
        const [distance] = readValue(margin, r);
        if (distance >= 15) {
            add("margin", "Distant boundary", "The nearest R4 verdict change is " + distance + " ms away.",
                "boundary", "margin", 1);
        }
        if (r.judged.length > 1 && new Set(r.judged.map(a => a.ms)).size === 1) {
            add("flat", "No timing variation", "All " + r.judged.length + " readings are " + r.judged[0].ms + " ms.",
                "result", "range", 1);
        }
        const edge = r.judged.find(a => a.ms === limit - 1);
        if (edge) {
            add("edge", "One millisecond", "At 250 ms, R3 would fail case " + edge.id + " while R4 would still pass it.",
                "boundary", "margin", rows.indexOf(edge) + 1, 3);
        }
    }
    return signals;
}
