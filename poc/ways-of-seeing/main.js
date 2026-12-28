import { open } from "../../js/welcomeGuides.js";
import { onView, reportView } from "../shared/view.js";
import { features, fold } from "./fold.js";

const $ = id => document.getElementById(id);
const featureMenu = $("feature");
features.forEach(f => featureMenu.add(new Option(f.label, f.id)));
for (let p = 1; p <= 14; p++) $("period").add(new Option(p + (p === 1 ? " day" : " days"), p));
let period, feature, by, selected, batch;
const label = () => by === "slot" ? "Position" : "Case";
const describe = c => {
    const missing = c.members.length - c.known;
    return label() + " " + c.key + " · Day " + c.phase + " · " + c.hits + " " + (c.hits === 1 ? feature.single : feature.count) +
        " / " + c.known + " known" + (missing ? " · " + missing + " unknown" : "");
};

function inspect(cell, focus) {
    selected?.el.setAttribute("aria-pressed", "false");
    selected = cell;
    cell.el.setAttribute("aria-pressed", "true");
    const chosen = cell.members.find(r => r.batch === focus) ?? cell.members.find(r => r.flag) ?? cell.members[0];
    batch = chosen.batch;
    $("reading").textContent = describe(cell);
    $("focus").textContent = batch + " · " + chosen.date;
    const source = new Set(cell.members.map(r => r.batch));
    for (const d of $("strip").children) {
        d.classList.toggle("mark", source.has(d.dataset.id));
        d.classList.toggle("focus", d.dataset.id === batch);
        const row = cell.members.find(r => r.batch === d.dataset.id);
        for (const mark of d.children) mark.classList.remove("matched");
        if (row) d.children[Number(row.position) - 1].classList.add("matched");
    }
    $("trace").replaceChildren(...cell.members.map(r => {
        const item = document.createElement("span");
        item.textContent = r.batch + " " + r.id + " " + (r.flag === null ? "unknown" : r.flag ? feature.yes : feature.no);
        if (r.batch === batch) item.className = "chosen";
        return item;
    }));
    reportView({ batch, feature: feature.id, period, by, key: cell.key });
}

function drawStrip(days, rows) {
    const strip = $("strip");
    strip.style.setProperty("--days", days.length);
    strip.classList.toggle("long", days.length > 42);
    const count = rows.filter(r => r.flag).length;
    const unknown = rows.filter(r => r.flag === null).length;
    $("total").textContent = count + " " + feature.count;
    $("start").textContent = days[0].id + " · " + days[0].date;
    $("yes").textContent = feature.yes;
    $("no").textContent = feature.no;
    strip.setAttribute("aria-label", days.length + " daily batches, eight positions in each. " +
        count + " " + feature.count + ", " + unknown + " unknown.");
    strip.replaceChildren(...days.map(b => {
        const day = document.createElement("div");
        day.className = "day";
        day.dataset.id = b.id;
        for (const r of rows.filter(row => row.batch === b.id)) {
            const mark = document.createElement("i");
            mark.className = r.flag === null ? "gap" : r.flag ? "yes" : "";
            mark.title = [r.batch, r.date, "Case " + r.id, "Position " + r.position,
                r.flag === null ? "Unknown" : r.flag ? feature.yes : feature.no].join(" · ");
            day.append(mark);
        }
        return day;
    }));
}

function render(focus, key) {
    const { days, rows, cells } = fold(feature, period, by);
    drawStrip(days, rows);
    $("period").value = period;
    featureMenu.value = feature.id;
    document.querySelectorAll("[data-p]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.p === period));
    document.querySelectorAll("[data-u]").forEach(b => b.setAttribute("aria-pressed", b.dataset.u === by));
    const grid = $("grid");
    grid.replaceChildren();
    grid.style.gridTemplateColumns = "minmax(29px,5%) repeat(" + period + ",minmax(0,1fr))";
    const head = text => {
        const el = document.createElement("span");
        el.className = "hd";
        el.textContent = text;
        grid.append(el);
    };
    head("Day");
    for (let i = 1; i <= period; i++) head(i);
    const totals = Array(period).fill(0);
    for (const cell of cells) {
        const { members, hits, known, phase } = cell;
        if (phase === 1) head(cell.key);
        totals[phase - 1] += hits;
        const el = document.createElement("button");
        cell.el = el;
        el.className = "cell";
        el.disabled = !members.length;
        el.textContent = known ? hits : members.length ? "?" : "–";
        if (hits) {
            el.classList.add("hit");
            el.style.background = "hsl(168 56% " + (78 - 26 * hits / known) + "%)";
        }
        if (!known && members.length) el.classList.add("gap");
        el.title = members.length ? describe(cell) : label() + " " + cell.key + " absent on day " + phase;
        el.setAttribute("aria-label", el.title);
        el.setAttribute("aria-pressed", "false");
        el.onclick = () => inspect(cell, batch);
        grid.append(el);
    }
    let message = "Matches on " + totals.filter(Boolean).length + " of " + period + " cycle days. Counts in order are " + totals.join(", ") + ".";
    if (feature.id === "retry") {
        if (period === 7) message = "All seven days contain retries. Try three days, then nine. Which positions light up together?";
        if (period === 3) message = "All 36 recorded retries fall on day one. Try nine days to see which positions take each turn.";
        if (period === 9) message = by === "slot"
            ? "Day one repeats at positions 2, 5 and 8. Day four shifts to 1, 4 and 7. Day seven shifts to 3 and 6. Inspect position 8, then switch to Case."
            : "On day one, H accounts for four retries and J accounts for one. Check B61. The identity changed while the position stayed the same.";
    }
    $("summary").textContent = message;
    const target = cells.find(c => c.key === key && c.members.some(r => r.batch === focus));
    const example = feature.id === "retry" && period === 9 &&
        cells.find(c => c.phase === 1 && c.key === (by === "slot" ? "8" : "J"));
    inspect(target || example || cells.reduce((a, b) => a.hits > b.hits || !b.members.length ? a : b),
        target ? focus : example ? "B61" : null);
}

function setPeriod(p) { period = p; render(); }
$("period").onchange = e => setPeriod(+e.target.value);
document.querySelectorAll("[data-p]").forEach(b => b.onclick = () => setPeriod(+b.dataset.p));
document.querySelectorAll("[data-u]").forEach(b => b.onclick = () => {
    const anchor = selected.members.find(r => r.batch === batch);
    by = b.dataset.u;
    render(batch, by === "slot" ? anchor.position : anchor.id);
});
featureMenu.onchange = () => { feature = features[featureMenu.selectedIndex]; render(); };

const csv = ["batch,date,position,case,retry", ...fold(features[0], 1, "slot").rows.map(r =>
    [r.batch, r.date + " 2026", r.position, r.id, r.flag === null ? "unknown" : r.flag].join(","))].join("\r\n");
$("csv").href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));

const parts = [{ title: "What I noticed", text: [...document.querySelectorAll("#readingnote p")].map(p => p.textContent).join("\n") },
    ...[...document.querySelectorAll(".notes section")].map(s => ({
        title: s.querySelector("h3").textContent, text: s.querySelector("p").textContent
    }))];
$("listen").onclick = () => {
    open({ button: $("listen"), author: "Iris", narrator: "iris", parts });
    $("welcome-guides").scrollIntoView({ block: "nearest" });
};

onView(state => {
    period = Number.isInteger(+state.period) && state.period >= 1 && state.period <= 14 ? +state.period : 7;
    by = state.by === "case" ? "case" : "slot";
    feature = features.find(f => f.id === state.feature) ?? features[0];
    render(state.batch, String(state.key));
});
