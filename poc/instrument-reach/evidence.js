// The opportunity register survives a lost recording. Never derive it from successful readings.
export const revisions = [5, 4, 3, 2, 1];
export const eras = ["Recorded total", "Clock times", "Event stream", "Linked attempts"];
export const lostDay = 49;
const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const trials = Array.from({ length: 84 }, (_, i) => {
    const date = format.format(Date.UTC(2026, 9, 6 + i));
    const era = 1 + Math.floor(i / 21);
    const trial = { id: "T" + String(i + 1).padStart(2, "0"), i, date, era };
    if (i === lostDay) return trial;

    const retry = i % 9 === 5 || i % 13 === 1;
    const first = 100 + i * 23 % 128;
    const total = first + (retry ? 171 : 0);
    // Only retain the observations captured in that era.
    const evidence = era === 1 ? { total } : { dispatch: 1000, accepted: 1000 + total };
    if (era >= 3) evidence.firstEnd = 1000 + first;
    return { ...trial, evidence };
});

// One path per acquisition era. A mapping is a fixture assumption, never an inferred timestamp.
const paths = {
    5: [null, null, "direct", "direct"],
    4: [null, "direct", "map", "map"],
    3: ["direct", "direct", "map", "map"],
    2: [null, null, "direct", "map"],
    1: ["direct", "map", "map", null]
};

export function evaluate(revision, trial, measure, bridge) {
    const { i, era, evidence } = trial;
    const blocked = why => ({ state: "unreadable", why });
    if (!evidence) return { state: "lost", why: "The register lists this trial but the recorder lost its event trace." };
    if (measure === "first" && evidence.firstEnd === undefined) {
        return blocked("E" + era + " did not record when the first attempt ended. The total cannot establish that instant.");
    }
    if (measure === "first" && revision === 1) return blocked("R1 can judge only total elapsed time.");
    const path = revision === 5 && era === 2 && bridge ? "map" : paths[revision][era - 1];
    if (!path) {
        if (revision === 5 && era === 2) return blocked("R5 needs a mapping from the two E2 clock times. Try the E2 switch.");
        if (revision === 5 && era === 1) return blocked("R5 requires both endpoints. An E1 total alone cannot reconstruct them.");
        return blocked("R" + revision + " has no verified route from E" + era + " for this measure.");
    }
    if ((revision === 3 && i === 54) || (revision === 2 && i === 70)) {
        return { state: "unknown", why: "A route exists but the replay check is still outstanding." };
    }

    const end = measure === "first" ? evidence.firstEnd : evidence.accepted;
    const interval = evidence.total ?? (end - evidence.dispatch);
    let value = interval;
    let why = (path === "map" ? "Verified mapping" : "Direct") + " from E" + era + ".";
    if (revision === 5 && interval > 250) {
        value = 250;
        why += " R5 applies its 250 ms ceiling.";
    }
    if (revision === 2 && interval % 10) {
        value = Math.floor(interval / 10) * 10;
        why += " R2 rounds down to 10 ms steps.";
    }
    return { state: path === "map" ? "converted" : "good", value, why };
}

export const assessed = reading => Number.isFinite(reading.value);
export const matched = pair => Number.isFinite(pair.delta);
export const differs = pair => matched(pair) && pair.delta !== 0;
export const signed = n => n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0";

function compare(candidate, historical) {
    if (!assessed(candidate)) return candidate;
    if (!assessed(historical)) return historical;
    const delta = candidate.value - historical.value;
    const state = delta === 0 ? "same" : delta > 0 ? "positive" : "negative";
    return { state, delta, why: "R5 minus the historical reading = " + signed(delta) + " ms." };
}

export function replay(measure, bridge) {
    const runs = {}, pairs = {};
    for (const v of revisions) runs[v] = trials.map(t => evaluate(v, t, measure, bridge));
    for (const v of revisions.slice(1)) {
        // Both readings refer to the same registered opportunity, including gaps.
        pairs[v] = trials.map(({ i }) => compare(runs[5][i], runs[v][i]));
    }
    return { runs, pairs };
}

export function summary(pairs) {
    const lastBreak = pairs.findLastIndex(p => !matched(p));
    return {
        oldest: pairs.findIndex(matched),
        unbroken: lastBreak + 1 < pairs.length ? lastBreak + 1 : -1,
        count: pairs.filter(matched).length,
        differences: pairs.filter(differs).length
    };
}
