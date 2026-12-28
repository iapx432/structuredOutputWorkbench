import { plan, limit, judge, referenceRevision } from "./evidence.js";

const ids = rows => rows.map(r => r.id).join(" ") || "None";
const delta = n => (n > 0 ? "+" : "") + n + " ms";
const n = plan.length;
const ratio = (a, b) => a + " / " + b;
const value = (tone, label, fields) => ({ tone, label, fields });
const gap = ["gap", "Capture gap"];
const off = ["off", "Out of reach"];
const none = ["none", "No comparison"];
const buildColours = [["steel", "1.0"], ["blue", "1.1"], ["violet", "1.2"], ["ochre", "2.0"], ["amber", "2.1"], ["mint", "2.2"]];
const shared = "One acquisition shared by all five revisions";

function unavailable(r) {
    if (!r.captured.length) return value("gap", "No trace", [
        ["Registered", ids(r.rows)], ["Recorded", "0 of " + n], ["Judgements", "Unavailable"]
    ]);
    if (!r.path) return value("off", "Unsupported", [
        ["Evidence", r.batch.format], ["Recorded", ratio(r.captured.length, n)], ["Reading path", "Unsupported"]
    ]);
    if (!r.judged.length) return value("none", "No verdict", [
        ["Recorded", r.captured.length], ["Excluded", ids(r.excluded)], ["Judgements", "Unavailable"]
    ]);
}

export const dimensions = [
    {
        id: "result",
        title: "Reported result",
        question: "How many of the cases judged by each revision passed the timing test?",
        description: "On the twenty second of November, revision four passed six cases out of eight. The next day it passed all eight. What would convince you that something improved?",
        legend: [["mint", "All passed"], ["blue", "At least half"], ["amber", "Under half"], off, gap],
        inspect: r => unavailable(r) || value(
            r.passed.length === r.judged.length ? "mint" : r.passed.length * 2 >= r.judged.length ? "blue" : "amber",
            ratio(r.passed.length, r.judged.length) + " passed",
            [["Pass rate", Math.round(1000 * r.passed.length / r.judged.length) / 10 + "%"],
             ["Passed", ids(r.passed)], ["Failed", ids(r.judged.filter(a => !a.pass))]]
        )
    },
    {
        id: "size",
        title: "Population size",
        question: "How many of the eight registered arrivals reached a verdict?",
        description: "I’d check the denominator first. On both days, revision four judged eight cases. Is that enough to tell us we repeated the same test?",
        legend: [["mint", "All eight"], ["amber", "Fewer than eight"], off, gap],
        inspect: r => value(!r.captured.length ? "gap" : !r.path ? "off" : r.judged.length === n ? "mint" : "amber",
            r.judged.length + " judged",
            [["Registered", r.rows.length], ["Recorded", r.captured.length], ["Judged", r.judged.length]])
    },
    {
        id: "identity",
        title: "Population identity",
        question: "Did we judge the cases we intended to test, even when the numbers match?",
        description: "The two cases that failed, G and H, disappeared. Two different cases took their places. We still don’t know whether either failure was fixed.",
        legend: [["mint", "Exact match"], ["violet", "Substitution"], ["amber", "Missing verdicts"], off, gap],
        inspect(r) {
            const missing = plan.filter(id => !r.judged.some(a => a.id === id));
            const extra = r.judged.filter(a => !plan.includes(a.id));
            const [tone, label] = !r.captured.length ? ["gap", "No verdicts"] : !r.path ? off :
                extra.length ? ["violet", extra.length + " extras"] : missing.length ? ["amber", "Incomplete"] : ["mint", "Exact match"];
            return value(tone, label, [["Planned", plan.join(" ")],
                ["Planned but unjudged", missing.join(" ") || "None"], ["Judged outside plan", ids(extra)]]);
        }
    },
    {
        id: "adequacy",
        title: "Evidence adequacy",
        question: "Did the recorder preserve a time for every arrival in the register?",
        description: "A separate register tells us a request arrived. On the twenty fourth of November, what can that register still tell us when the recorder loses its trace?",
        scope: shared,
        legend: [["mint", "Complete"], ["amber", "Partial"], gap],
        inspect: r => value(!r.captured.length ? "gap" : r.captured.length === n ? "mint" : "amber",
            ratio(r.captured.length, n) + " recorded",
            [["Arrived", ids(r.rows)], ["Missing times", ids(r.rows.filter(a => a.ms === null))],
             ["Independent times", ratio(r.rows.filter(a => a.control !== null).length, n)]])
    },
    {
        id: "eligibility",
        title: "Eligibility",
        question: "Which captured cases did the instrument exclude before judging the result?",
        description: "A time can be on record and still be excluded from the result. Compare revisions five and four on a day when someone had to try again.",
        legend: [["mint", "All eligible"], ["amber", "Retries excluded"], off, gap],
        inspect: r => unavailable(r) || value(r.excluded.length ? "amber" : "mint", r.excluded.length + " excluded",
            [["Captured", r.captured.length], ["Retry flags", r.batch.era < 2 ? "Unrecorded" : ids(r.rows.filter(a => a.retry))],
             ["Excluded", ids(r.excluded)]])
    },
    {
        id: "reach",
        title: "Instrument reach",
        question: "Which revisions can read this evidence directly or through a verified mapping?",
        description: "An earlier instrument may need help to read a newer format. Which parts of this history could still challenge a change?",
        legend: [["mint", "Direct"], ["blue", "Mapped"], off, gap],
        inspect: r => unavailable(r) || value(r.path === "direct" ? "mint" : "blue", r.path === "direct" ? "Direct" : "Mapped",
            [["Format", r.batch.format], ["Reading path", r.path === "direct" ? "Direct" : "Verified mapping"],
             ["Readable times", ratio(r.captured.length, n)]])
    },
    {
        id: "build",
        title: "Workbench version",
        question: "Which Workbench build acquired this batch, and which format did it write?",
        description: "The same Workbench collected the evidence for every row. If a change affects them all at once, I’d want to know what changed at acquisition.",
        scope: shared,
        legend: buildColours,
        inspect: r => value(buildColours.find(([, version]) => version === r.batch.version)[0],
            "Build " + r.batch.version,
            [["Acquisition build", r.batch.version], ["Format", r.batch.format], ["Recorded", ratio(r.captured.length, n)]])
    },
    {
        id: "difference",
        title: "Differential behaviour",
        question: "Where did an earlier revision disagree with R5 about the same case?",
        description: "I’d compare the verdicts one case at a time. Where they agree, could both instruments still be wrong?",
        legend: [["steel", "R5 reference"], ["mint", "Agree"], ["amber", "Disagree"], none, off, gap],
        inspect(r) {
            const blocked = unavailable(r);
            if (blocked) return blocked;
            if (r.revision.id === referenceRevision) return value("steel", "Reference", [
                ["Judged by R5", ids(r.judged)], ["Passed", r.passed.length], ["Compare with", "Select another row"]
            ]);
            const different = r.paired.filter(a => a.pass !== a.candidate.pass);
            return value(!r.paired.length ? "none" : different.length ? "amber" : "mint",
                r.paired.length ? different.length + " differ" : "No pairs",
                [["Paired verdicts", ratio(r.paired.length, n)], ["Disagree", ids(different)], ["Unpaired", n - r.paired.length]]);
        }
    },
    {
        id: "shared-error",
        title: "Common-mode error",
        question: "Where do R5 and an earlier revision agree, yet both contradict the independent clock?",
        description: "On the tenth of December, both revisions passed case H at two hundred and forty five milliseconds. The independent clock recorded two hundred and sixty three. That crosses the limit of two hundred and fifty.",
        legend: [["steel", "R5 reference"], ["mint", "No shared error found"], ["rose", "Shared error"], ["none", "No check"], off, gap],
        inspect(r) {
            const blocked = unavailable(r);
            if (blocked) return blocked;
            if (r.revision.id === referenceRevision) return value("steel", "Reference", [
                ["Candidate", "R5"], ["Independent check", "Time ≤ 250 ms"], ["Compare with", "Select another row"]
            ]);
            const wrong = r.checked.filter(a => a.pass === a.candidate.pass && a.pass !== (a.control <= limit));
            return value(!r.checked.length ? "none" : wrong.length ? "rose" : "mint",
                r.checked.length ? wrong.length + " shared" : "No check",
                [["Paired verdicts", r.paired.length], ["Checked against clock", r.checked.length], ["Shared errors", r.checked.length ? ids(wrong) : "Unknown"]]);
        }
    },
    {
        id: "fidelity",
        title: "Evidence fidelity",
        question: "How far was the recorded time from the independent clock on the same arrival?",
        description: "On the tenth of December the recorder was eighteen milliseconds low on all eight cases. Only one verdict changed. Which count would you use to describe the problem?",
        scope: shared,
        legend: [["mint", "Times match"], ["rose", "Offset"], ["none", "No check"], gap],
        inspect(r) {
            const checked = r.captured.filter(a => a.control !== null);
            const offsets = checked.map(a => a.ms - a.control);
            const label = offsets.length ? delta(offsets[0]) : "No check";
            return value(!r.captured.length ? "gap" : !offsets.length ? "none" : offsets.some(x => x) ? "rose" : "mint",
                !r.captured.length ? "No trace" : label,
                [["Paired times", ratio(checked.length, n)], ["Smallest offset", offsets.length ? delta(Math.min(...offsets)) : "Unknown"],
                 ["Largest offset", offsets.length ? delta(Math.max(...offsets)) : "Unknown"]]);
        }
    },
    {
        id: "boundary",
        title: "Boundary sensitivity",
        question: "Which verdicts would change if a recorded time moved by five milliseconds?",
        description: "Move each time five milliseconds in either direction. The original evidence stays intact. Which decisions depend on that last little bit of precision?",
        legend: [["mint", "No change"], ["amber", "One change"], ["violet", "Several changes"], off, gap],
        inspect(r) {
            const blocked = unavailable(r);
            if (blocked) return blocked;
            const flips = offset => r.judged.filter(a => judge(r.revision.id, a.ms + offset) !== a.pass);
            const lower = flips(-5), higher = flips(5);
            const count = new Set([...lower, ...higher]).size;
            return value(count > 1 ? "violet" : count ? "amber" : "mint", count + " sensitive",
                [["Judged", r.judged.length], ["Flip at −5 ms", ids(lower)], ["Flip at +5 ms", ids(higher)]]);
        }
    }
];
