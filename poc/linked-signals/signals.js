import { batches } from "../shared/acquisition.js";
import { traceSignals } from "../dimension-of-understanding/signals.js";
import { cycleSignals } from "../ways-of-seeing/signals.js";

// Address the same recorded arrival from both sides. A shared batch is
// context, not corroboration. Never infer a missing reading from its neighbour.
export function collect() {
    const signals = [...traceSignals(), ...cycleSignals()];
    return batches.flatMap(batch => {
        const items = signals.filter(s => s.batch === batch.id);
        if (!items.length) return [];
        return [{ batch, items, both: new Set(items.map(i => i.source)).size === 2 }];
    });
}

export function perspectives(group, item) {
    const { batch, items } = group;
    const slot = String(item.slot);
    if (item.source === "cycles") {
        const missing = item.view.feature === "missing";
        const dimension = missing ? "adequacy" : item.view.by === "case" ? "identity" : "eligibility";
        const attribute = missing ? "captured" : "retries";
        return { trace: { batch: batch.id, revision: missing || item.view.by === "case" ? 4 : 5, dimension, attribute }, cycles: item.view };
    }
    const partner = items.find(s => s.source === "cycles" && s.slot === item.slot && s.view.by === "slot");
    if (partner) return { trace: item.view, cycles: partner.view };
    const feature = item.id === "loss" ? "missing" : item.id === "shared" ? "offset"
        : batch.era >= 2 && ["exclusion", "roster"].includes(item.id) ? "retry" : "near";
    const period = { missing: 11, near: 7, offset: 13, retry: 9 }[feature];
    return { trace: item.view, cycles: { batch: batch.id, feature, period, by: "slot", key: slot } };
}

export function link(pane, view) {
    const folder = pane === "trace" ? "dimension-of-understanding" : "ways-of-seeing";
    return "../" + folder + "/index.html?" + new URLSearchParams(view);
}
