import { batches, limit } from "../shared/acquisition.js";
export { batches, limit, plan } from "../shared/acquisition.js";

export const referenceRevision = 5;
export const revisions = [
    { id: 5, rule: "Skip recorded retries", paths: [null, "mapped", "direct", "direct"] },
    { id: 4, rule: "Use every recorded time", paths: [null, "direct", "mapped", "mapped"] },
    { id: 3, rule: "Require less than 250 ms", paths: ["direct", "direct", "mapped", "mapped"] },
    { id: 2, rule: "Round down to 10 ms", paths: ["direct", "direct", "mapped", null] },
    { id: 1, rule: "Round to nearest 10 ms", paths: ["direct", "mapped", null, null] }
];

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
