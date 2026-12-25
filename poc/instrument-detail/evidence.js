// The two revisions use identical tests and different numbers of observations.
// A count of zero means the test passed. All observations are evaluated.
export const subjects = [
    "Departure time", "Arrival time", "Time zone", "Date", "Duration",
    "Origin", "Destination", "Waypoint", "Travel mode", "Constraints"
];

export const revisions = [
    { id: 2, perTest: 10, failures: [10, 10, 10, 10, 7, 0, 0, 0, 0, 0] },
    { id: 3, perTest: 1000, failures: [9, 8, 7, 6, 5, 4, 3, 3, 2, 0] }
];

export function measures({ failures, perTest }) {
    const failed = failures.reduce((sum, count) => sum + count, 0);
    const total = failures.length * perTest;
    return {
        obs: { failed, total, rate: failed / total },
        tests: { failed: failures.filter(n => n > 0).length, total: failures.length }
    };
}

export function level(width, height) {
    if (width >= 620 && height >= 390) return "Evidence";
    if (width >= 440 && height >= 225) return "Comparison";
    if (width >= 300 && height >= 156) return "Summary";
    return "Indicator";
}
