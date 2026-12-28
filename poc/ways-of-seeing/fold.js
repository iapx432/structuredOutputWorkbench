import { batches, limit } from "../shared/acquisition.js";

// A null observation never contributes to a denominator. An unsupported
// format is outside the sequence. An unrecorded day still occupies its slot.
export const features = [
    { id: "retry", label: "Recorded retries", yes: "Retry", no: "No retry", count: "retries", single: "retry",
        supports: b => b.era >= 2, match: r => r.retry },
    { id: "missing", label: "Missing times", yes: "Missing", no: "Present", count: "missing times", single: "missing time",
        match: r => r.ms === null },
    { id: "near", label: "Within 5 ms of 250", yes: "Near", no: "Outside", count: "near the limit", single: "near the limit",
        match: r => r.ms === null ? null : Math.abs(r.ms - limit) <= 5 },
    { id: "offset", label: "Clock mismatches", yes: "Different", no: "Equal", count: "mismatches", single: "mismatch",
        match: r => r.ms === null || r.control === null ? null : r.ms !== r.control }
];

export function fold(feature, period, by, source = batches) {
    const days = feature.supports ? source.filter(feature.supports) : source;
    const rows = days.flatMap((b, day) => b.records.map((r, i) => ({
        batch: b.id, date: b.date, id: r.id, position: String(i + 1),
        phase: day % period + 1, flag: feature.match(r)
    })));
    const keys = [...new Set(rows.map(r => by === "case" ? r.id : r.position))].sort();
    const cells = keys.flatMap(key => Array.from({ length: period }, (_, i) => {
        const phase = i + 1;
        const members = rows.filter(r => r.phase === phase && (by === "case" ? r.id : r.position) === key);
        const known = members.filter(r => r.flag !== null).length;
        const hits = members.filter(r => r.flag).length;
        return { key, phase, members, known, hits };
    }));
    return { days, rows, cells };
}
