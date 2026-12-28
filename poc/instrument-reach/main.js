import { revisions, trials, eras, lostDay, replay, summary, assessed, matched, differs, signed } from "./evidence.js";

const $ = id => document.getElementById(id);
const count = trials.length;
const roles = { 5: "Candidate", 4: "Incumbent" };
const labels = {
    good: "Reachable", converted: "Verified mapping", unreadable: "Out of reach",
    lost: "Capture gap", unknown: "Unchecked", same: "Equal", positive: "R5 higher", negative: "R5 lower"
};

let lens = "reach", day = lostDay, focus = 0;
let peer, runs, pairs, shared;
const isDelta = v => lens === "delta" && v > 0 && v !== 5;

function caption(v) {
    if (!v) return "<strong class='pairTitle'>Common reach · R5 × R" + peer + "</strong>";
    let result = "<strong>Revision " + v + "</strong>";
    if (roles[v]) result += '<small class="' + roles[v].toLowerCase() + '">' + roles[v] + "</small>";
    if (v === peer) result += '<small class="peer">Paired</small>';
    return result;
}

function stats(v) {
    if (!v) return "<b>" + shared.filter(matched).length + " / " + count + "</b> jointly assessable";
    if (isDelta(v)) {
        const { count, differences } = summary(pairs[v]);
        return "<b>" + differences + " differ</b> · " + count + " paired";
    }
    const readings = runs[v].filter(assessed);
    if (lens === "path") {
        const direct = readings.filter(r => r.state === "good").length;
        return "<b>" + direct + " direct</b> · " + (readings.length - direct) + " mapped";
    }
    const oldest = trials[runs[v].findIndex(assessed)];
    return "<b>" + readings.length + " / " + count + "</b>" + (oldest ? " · oldest " + oldest.date : " · none");
}

function showTip(cell, title, reason) {
    const tip = $("tip");
    tip.innerHTML = "<strong>" + title + "</strong>" + reason;
    tip.hidden = false;
    const box = cell.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 6, Math.max(6, box.left - tip.offsetWidth / 2)) + "px";
    tip.style.top = (box.top > tip.offsetHeight + 12 ? box.top - tip.offsetHeight - 6 : box.bottom + 6) + "px";
}

function hideTip() { $("tip").hidden = true; }
document.addEventListener("scroll", hideTip, { passive: true });
document.addEventListener("keydown", e => { if (e.key === "Escape") hideTip(); });

function segment(v, i) {
    const reading = !v ? shared[i] : isDelta(v) ? pairs[v][i] : runs[v][i];
    const title = !v ? "R5 × R" + peer : isDelta(v) ? "R5 − R" + v : "R" + v;
    let result = labels[reading.state];
    if (matched(reading)) result = "Δ " + signed(reading.delta) + " ms";
    if (assessed(reading)) result = reading.value + " ms";
    const description = [title, trials[i].date, result].join(" · ");
    const cell = document.createElement("button");
    let state = reading.state;
    // The last row always shows common reach, whatever the selected lens.
    if ((!v && matched(reading)) || (lens !== "path" && assessed(reading))) state = "good";
    cell.className = "cell " + state;
    if (day === i) cell.classList.add(v === focus ? "selected" : "aligned");
    cell.tabIndex = day === i ? 0 : -1;
    cell.setAttribute("aria-label", description + ". " + reading.why);
    cell.onclick = () => select(v, i, true);
    cell.onkeydown = event => {
        const target = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: count - 1 }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        select(v, Math.max(0, Math.min(count - 1, target)), true);
    };
    cell.onpointerenter = e => { if (e.pointerType !== "touch") showTip(cell, description, reading.why); };
    cell.onpointerleave = hideTip;
    return cell;
}

function track(v) {
    const row = document.createElement("div");
    row.className = "track";
    row.innerHTML = '<div class="tracktop"><div class="group">' + caption(v) +
        '</div><span class="count">' + stats(v) + "</span></div>";
    const cells = document.createElement("div");
    cells.className = "cells";
    cells.setAttribute("role", "group");
    cells.setAttribute("aria-label", v ? "Revision " + v : "Common reach");
    cells.append(...trials.map(t => segment(v, t.i)));
    row.append(cells);
    return row;
}

function select(v, i, focusCell = false) {
    day = i;
    focus = v;
    if (v && v !== 5) $("peer").value = String(v);
    render();
    if (focusCell) document.querySelector(".cell.selected").focus({ preventScroll: true });
}

function describe(evidence) {
    if (!evidence) return "The trial was registered. The recorder failed before it preserved the events.";
    if (evidence.total !== undefined) return "Stored total " + evidence.total + " ms. No separate timestamps.";
    const first = evidence.firstEnd === undefined ? "" : ", first outcome " + evidence.firstEnd + " ms";
    return "Dispatch " + evidence.dispatch + " ms" + first + ", acceptance " + evidence.accepted + " ms.";
}

function details() {
    const trial = trials[day];
    $("which").textContent = trial.id + " · " + trial.date;
    $("prev").disabled = day === 0;
    $("next").disabled = day === count - 1;
    const result = matched(shared[day]) ? "Δ " + signed(shared[day].delta) + " ms" : "Δ unavailable";
    function reading(v) {
        const r = runs[v][day];
        const colour = assessed(r) ? "green" : r.state === "lost" ? "red" : "gold";
        const text = assessed(r) ? r.value + " ms" : labels[r.state];
        return '<div><strong>R' + v + ' · <span class="' + colour + '">' + text +
            "</span></strong><p>" + r.why + "</p></div>";
    }
    $("detail").innerHTML = "<div><strong>E" + trial.era + " · " + eras[trial.era - 1] + " · " + result +
        "</strong><p>" + describe(trial.evidence) + "</p></div>" + reading(5) + reading(peer);
}

function mappingEffect() {
    if ($("claim").value === "first") return "E2 never recorded the first outcome. The mapping adds no pairs.";
    const enabled = $("bridge").checked;
    const alternate = replay($("claim").value, !enabled).pairs[peer];
    const [before, after] = enabled ? [alternate, shared] : [shared, alternate];
    const added = after.filter((pair, i) => matched(pair) && !matched(before[i]));
    if (!added.length) return "The selected historical revision cannot use E2 for this comparison.";
    if (!enabled) return "The E2 mapping could add <b>" + added.length + " pairs</b>.";
    return "The E2 mapping adds <b>" + added.length + " pairs</b> and reveals <b>" +
        added.filter(differs).length + " more differences</b>.";
}

function overview() {
    const { oldest, unbroken, count, differences } = summary(shared);
    const info = oldest < 0 ? "No jointly assessable cases." : "Oldest pair <b>" + trials[oldest].date + "</b>.";
    const span = unbroken < 0 ? "No continuous reach from now." : "Unbroken from <b>" + trials[unbroken].date + "</b> to now.";
    const delta = count ? "<b>" + differences + "</b> of " + count + " paired readings differ. " : "";
    $("effect").innerHTML = info + " " + span + " " + delta + mappingEffect();
    $("edge").disabled = oldest < 0;
    $("diff").disabled = differences === 0;
}

function render() {
    hideTip();
    peer = Number($("peer").value);
    ({ runs, pairs } = replay($("claim").value, $("bridge").checked));
    shared = pairs[peer];
    const keys = { reach: ["good"], path: ["good", "converted"], delta: ["good", "same", "negative", "positive"] };
    const first = { reach: "Reachable", path: "Direct", delta: "R5 available" };
    $("legend").innerHTML = [...keys[lens], "unreadable", "lost", "unknown"].map(k =>
        '<span><i class="' + k + '"></i>' + (k === "good" ? first[lens] : labels[k]) + "</span>").join("");
    for (const button of document.querySelectorAll("[data-lens]")) {
        button.setAttribute("aria-pressed", button.dataset.lens === lens);
    }
    const line = document.createElement("div");
    line.id = "cursor";
    line.style.left = day * 100 / count + "%";
    line.style.width = 100 / count + "%";
    $("plot").replaceChildren(line, ...revisions.map(track));
    $("common").replaceChildren(track(0));
    overview();
    details();
}

document.documentElement.style.setProperty("--days", count);
$("eras").innerHTML = eras.map((_, i) => {
    const start = trials.find(t => t.era === i + 1);
    const end = i === eras.length - 1 ? "<em>" + trials.at(-1).date + "</em>" : "";
    return '<div class="era"><b>E' + start.era + " · </b>" + start.date + end + "</div>";
}).join("");
for (const button of document.querySelectorAll("[data-lens]")) {
    button.onclick = () => { lens = button.dataset.lens; render(); };
}
$("claim").onchange = render;
$("peer").onchange = () => { focus = 0; render(); };
$("bridge").onchange = render;
$("prev").onclick = () => select(focus, day - 1);
$("next").onclick = () => select(focus, day + 1);
$("gap").onclick = () => select(0, lostDay);
$("edge").onclick = () => select(0, shared.findIndex(matched));
$("diff").onclick = () => {
    for (let j = 1; j <= count; j++) {
        const i = (day + j) % count;
        if (differs(shared[i])) return select(0, i);
    }
};
render();
