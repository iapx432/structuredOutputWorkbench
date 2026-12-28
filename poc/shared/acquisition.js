// One column is one scheduled batch. Replaying it five ways never creates five batches.
export const plan = [..."ABCDEFGH"];
export const limit = 250;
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
