import { features, fold } from "./fold.js";

export function cycleSignals() {
    const signals = [];
    function add(row, feature, period, id, title, text, by = "slot") {
        signals.push({
            source: "cycles", batch: row.batch, id, title, text, slot: Number(row.position),
            view: { batch: row.batch, feature, period, by, key: by === "slot" ? row.position : row.id }
        });
    }
    // A recurring group can contain both a pattern and an exception.
    const retry = fold(features.find(f => f.id === "retry"), 9, "slot");
    for (const c of retry.cells) {
        if (c.known < 4 || c.hits / c.known < 0.75) continue;
        const hits = c.members.filter(r => r.flag);
        for (const r of c.members) {
            if (r.flag === null) continue;
            const description = c.hits + " of " + c.known + " known flags are retries on cycle day " + c.phase + ".";
            add(r, "retry", 9, "cycle-" + c.key,
                (r.flag ? "Repeated retry" : "No retry") + " · Position " + c.key, description);
            if (r.flag && hits.filter(h => h.id === r.id).length === 1 && hits.length >= 3) {
                add(r, "retry", 9, "identity-" + c.key, "Same slot, different case",
                    "Case " + r.id + " appears once among the retries in position " + c.key + " on day " + c.phase + ".", "case");
            }
        }
    }
    const missing = fold(features.find(f => f.id === "missing"), 11, "case");
    for (const c of missing.cells) {
        if (c.hits < 3) continue;
        for (const r of c.members.filter(r => r.flag)) {
            add(r, "missing", 11, "gap-" + c.key, "Recurring gap · " + r.id,
                c.hits + " of " + c.known + " arrivals lack a time on cycle day " + c.phase + ".", "case");
        }
    }
    return signals;
}
