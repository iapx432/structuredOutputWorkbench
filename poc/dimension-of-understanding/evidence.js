// One column is one scheduled batch. Replaying it five ways never creates five batches.
export const plan = [..."ABCDEFGH"];
export const limit = 250;
export const referenceRevision = 5;
export const revisions = [
    { id: 5, rule: "Skip recorded retries", paths: [null, "mapped", "direct", "direct"] },
    { id: 4, rule: "Use every recorded time", paths: [null, "direct", "mapped", "mapped"] },
    { id: 3, rule: "Require less than 250 ms", paths: ["direct", "direct", "mapped", "mapped"] },
    { id: 2, rule: "Round down to 10 ms", paths: ["direct", "direct", "mapped", null] },
    { id: 1, rule: "Round to nearest 10 ms", paths: ["direct", "mapped", null, null] }
];
const formats = ["Totals", "Clock times", "Attempt events", "Linked attempts"];
const builds = ["1.0", "1.1", "1.2", "2.0", "2.1", "2.2"];
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });

// Controlled contrasts. G and H are replaced on the second day.
// On 10 Dec both readers see the same biased recording. The control uses another clock.
const contrasts = {
    47: [213, 225, 229, 236, 241, 246, 269, 285],
    48: [213, 225, 229, 236, 241, 246, 212, 230],
    65: [222, 228, 231, 234, 239, 245, 247, 263]
};

function acquire(day) {
    const era = Math.floor(day / 21);
    const fixed = contrasts[day];
    const lost = day === 49;
    const swapped = day === 48 || (!fixed && !lost && day % 17 === 9);
    const offset = day === 65 || (!fixed && day % 13 === 7) ? -18 : 0;
    const sampled = Boolean(fixed) || day % 5 !== 2;
    const arrivals = [...(swapped ? "ABCDEFIJ" : "ABCDEFGH")];
    const records = arrivals.map((id, i) => {
        const time = fixed ? fixed[i] : 212 + (day * 19 + i * 17 + day * i * 3) % 67;
        const missing = lost || (!fixed && i === 2 && day % 11 === 4);
        return {
            id,
            ms: missing ? null : time + offset,
            control: sampled ? time : null,
            retry: missing || era < 2 ? null : !fixed && (day + i * 3) % 9 === 0
        };
    });
    return {
        day, id: "B" + String(day + 1).padStart(2, "0"),
        date: dateFormat.format(Date.UTC(2026, 9, 6 + day)),
        version: builds[Math.floor(day / 14)], format: formats[era], era, records
    };
}

export const batches = Array.from({ length: 84 }, (_, day) => acquire(day));

// An absent judgement is distinct from a negative judgement.
export function judge(revision, ms) {
    if (revision === 1) ms = Math.round(ms / 10) * 10;
    if (revision === 2) ms = Math.floor(ms / 10) * 10;
    return revision === 3 ? ms < limit : ms <= limit;
}

function read(batch, revision, record) {
    if (record.ms === null) return { status: "Missing" };
    if (!revision.paths[batch.era]) return { status: "Unsupported" };
    if (revision.id === 5 && record.retry) return { status: "Excluded" };
    const pass = judge(revision.id, record.ms);
    return { status: pass ? "Pass" : "Fail", pass };
}

export function replay(batch, revision) {
    const rows = batch.records.map(record => {
        const result = read(batch, revision, record);
        const candidate = read(batch, revisions[0], record);
        return { ...record, ...result, candidate };
    });
    const judged = rows.filter(r => r.pass !== undefined);
    const paired = judged.filter(r => r.candidate.pass !== undefined);
    const checked = paired.filter(r => r.control !== null);
    return {
        batch, revision, rows, judged, paired, checked,
        captured: rows.filter(r => r.ms !== null),
        passed: judged.filter(r => r.pass),
        excluded: rows.filter(r => r.status === "Excluded"),
        path: revision.paths[batch.era]
    };
}

export const history = revisions.map(revision => batches.map(batch => replay(batch, revision)));
