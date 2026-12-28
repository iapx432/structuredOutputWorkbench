import { batches, plan } from "./acquisition.js";
import { history, revisions } from "./trace/evidence.js";
import { dimensions } from "./trace/dimensions.js";
import { measures, readValue } from "./trace/measures.js";
import { features, fold } from "./cycles/fold.js";
import { link } from "./signals.js";
import { groups, groupAt, find } from "./state.js";
export const options = (list, id) => list.map(([value, title]) => `<option value="${value}" ${String(value) === String(id) ? "selected" : ""}>${title}</option>`).join("");
const select = (key, title, list, id) => `<select aria-label="${title}" title="${title}" data-set="${key}">${options(list, id)}</select>`;
const fields = (pairs, cl = "") => `<div class="figures ${cl}">${pairs.map(([k, v]) => `<div><small>${k}</small><strong>${v || v === 0 ? v : "—"}</strong></div>`).join("")}</div>`;
const bar = (w, summary) => `<div class="chartHead"><span class="tag">${batches[w.day].id} · ${batches[w.day].date}</span><span class="result">${summary}</span></div>`;
// Every window reads from the same observations and numerical scales.
const observations = Object.fromEntries(dimensions.map(d => [d.id, history.map(r => r.map(d.inspect))]));
const samples = Object.fromEntries(measures.map(m => {
    const rows = history.map(r => r.map(a => readValue(m, a)));
    const all = rows.flat().map(a => a[0]).filter(Number.isFinite);
    return [m.id, {
        rows,
        min: Math.min(...all, m.domain[0]),
        max: Math.max(...all, m.domain[1])
    }];
}));
const cache = new Map();

export function series(w) {
    const k = [w.feature, w.period, w.by].join("-");
    if (!cache.has(k)) cache.set(k, fold(find(features, w.feature), w.period, w.by));
    return cache.get(k);
}

function traceView(w) {
    const {
        day,
        revision,
        dimension,
        attribute
    } = w;
    const d = find(dimensions, dimension),
        m = find(measures, attribute),
        obs = observations[dimension],
        row = 5 - revision;
    const r = obs[row][day],
        {
            rows,
            min,
            max
        } = samples[attribute],
        series = rows[row];
    const [v, basis, partial] = series[day];
    const val = v === null ? "Unavailable" : (Number.isInteger(v) ? v : v.toFixed(1)) + (m.units || "");
    const x = i => 100 * (i + .5) / 84,
        y = n => 90 - 80 * (n - min) / (max - min);
    let path = "",
        active = false,
        dots = "";
    series.forEach(([n,, p], i) => {
        if (n === null) {
            active = false;
            return;
        }
        path += (active ? "L" : "M") + x(i).toFixed(2) + " " + y(n).toFixed(2) + " ";
        dots += `<b style="left:${x(i)}%;top:${y(n)}%;${i === day ? "" : p ? "width:6px;height:6px;background:#14202d;border-color:#ffbc6f" : "width:3px;height:3px;border:0"}"></b>`;
        active = true;
    });
    const url = link("trace", {
        batch: batches[day].id,
        revision,
        dimension,
        attribute
    });
    w.el.querySelector("a").href = url;
    return bar(w, "R" + revision + " · " + r.label) + `<div class="mini">${d.title} · ${m.name} <strong>${val}</strong></div><div class="tools">${select("dimension", "Question", dimensions.map(a => [a.id, a.title]), dimension)}${select("revision", "Revision", revisions.map(a => [a.id, "R" + a.id]), revision)}</div>
  <p class="q">${d.question}</p>
  <div class="legend">${d.legend.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join("")}</div>
  <div class="plot">
  ${obs.map((vs, i) => `<button class="lineRow" aria-pressed="${row === i}" data-rev="${5 - i}"><span class="rowCap"><b>R${5 - i}</b><span>${vs[day].label}</span></span><span class="strips">${vs.map((a, k) => `<i data-day="${k}" class="${a.tone}" title="${batches[k].date} · R${5 - i} · ${a.label}"></i>`).join("")}</span></button>`).join("")}
  <div class="line" tabindex="0" role="slider" aria-label="${m.name}" aria-valuemin="1" aria-valuemax="84" aria-valuenow="${day + 1}" aria-valuetext="${batches[day].id}, ${val}">
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path stroke="#334650" d="M0 10H100 M0 90H100 M25 0V100M50 0V100M75 0V100"/>${m.guide === undefined ? "" : `<path d="M0 ${y(m.guide)}H100" stroke="#cc9e61" stroke-dasharray="4 5"/>`}<path d="${path}" fill="none" stroke="#60dfc5" stroke-width="1.7" stroke-linejoin="round"/></svg>${dots}<small style="top:0">${max}</small><small style="bottom:0">${min}</small></div>
  <i class="lens" style="left:${day * 100 / 84}%"></i></div>
  <div class="ticks" style="margin-bottom:8px"><span>6 Oct</span><span>17 Nov</span><span>28 Dec</span></div>
  <div class="metric">${select("attribute", "Numerical trace", measures.map(a => [a.id, a.name]), attribute)}<strong>${val}</strong></div>
  <div class="detail">${m.shared ? "Batch" : "R" + revision} · ${basis}${partial ? " · partial" : ""}</div>
  ${fields(r.fields, "extra")}<p class="detail finalNote">${revisions[row].rule} · ${batches[day].format}</p>`;
}

function signalsView(w) {
    const g = groupAt(w.day),
        items = g?.items || [];
    return bar(w, items.length + " signal" + (items.length === 1 ? "" : "s")) + `<div class="section"><button data-skip="-1" aria-label="Previous signal batch" ${groups[0].batch.day >= w.day ? "disabled" : ""}>←</button><span>Position ${w.slot} · Case ${batches[w.day].records[w.slot - 1].id}</span><button data-skip="1" aria-label="Next signal batch" ${groups.at(-1).batch.day <= w.day ? "disabled" : ""}>→</button></div>
  ${items.map(s => `<button class="sig" data-signal="${s.id}" style="--src:var(--${s.source === "trace" ? "mint" : "amber"})" aria-pressed="${s.id === w.signal}"><small>${s.source}</small><b>${s.title}</b><span>${s.text}</span></button>`).join("") || '<p class="detail" style="display:block">No rule fired in this batch. Use the arrows to visit the nearest signals.</p>'}
  <p class="subnote detail">${w.mode === "Held" ? "Held here. Rejoin to steer other views." : "One observation can raise several signals."}</p>`;
}

function cycleView(w) {
    const {
            cells
        } = series(w),
        batch = batches[w.day],
        rec = batch.records[w.slot - 1],
        key = w.by === "slot" ? String(w.slot) : rec.id;
    const c = cells.find(c => c.key === key && c.members.some(m => m.batch === batch.id));
    const feature = find(features, w.feature),
        title = w.by === "slot" ? "Position " + key : "Case " + key;
    const desc = c ? c.known ? c.hits + " / " + c.known + " · " + feature.yes : "No known flags" : "Outside coverage";
    const a = w.el.querySelector("a");
    a.hidden = !c;
    if (c) a.href = link("cycles", {
        batch: batch.id,
        by: w.by,
        key,
        feature: w.feature,
        period: w.period
    });
    const grid = cells.map((cell, i) => {
        const {
            hits,
            known,
            phase,
            key,
            members
        } = cell;
        const label = key + " · day " + phase + " · " + hits + " of " + known + " known · " + (members.length - known) + " unknown";
        return (phase === 1 ? `<span>${key}</span>` : "") + `<button aria-pressed="${cell === c}" data-cell="${i}" aria-label="${label}" title="${label}" ${members.length ? "" : "disabled"} style="${hits ? "background:hsl(169 55% " + (79 - 25 * hits / known) + "%);color:#06191d;font-weight:bold" : ""}">${known ? hits : members.length ? "?" : "–"}</button>`;
    }).join("");
    return bar(w, desc) + `<div class="tools" style="grid-template-columns:1fr auto auto">${select("feature", "What to count", features.map(f => [f.id, f.label]), w.feature)}${select("period", "Period in days", Array.from({
        length: 14
    }, (_, i) => [i + 1, i + 1 + " d"]), w.period)}${select("by", "Group by", [["slot", "Position"], ["case", "Case"]], w.by)}</div>
  <div class="mini">${feature.label} · ${w.period} days · ${title}</div>
  <div class="pattern" style="grid-template-columns:20px repeat(${w.period},minmax(0,1fr))"><span>↘</span>${Array.from({
        length: w.period
    }, (_, i) => `<span>${i + 1}</span>`).join("")}${grid}</div>
  ${c ? `<div class="chartHead"><strong>${title} · Day ${c.phase}</strong><em>${c.members.length - c.known} unknown</em></div><div class="wrap">${c.members.map(r => `<button aria-pressed="${r.batch === batch.id}" title="${r.date} · ${r.flag === null ? "unknown" : r.flag ? feature.yes : feature.no}" data-day="${+r.batch.slice(1) - 1}" data-slot="${r.position}">${r.batch} ${r.id} ${r.flag === null ? "?" : r.flag ? "✓" : "–"}</button>`).join("")}</div>` : '<p>Retries were first recorded in B43. We cannot place this batch in that cycle.</p>'}
  <div class="detail">Columns are cycle days. Cells count matches among known observations. Select one to see its arrivals.</div>`;
}

function recordView(w) {
    const b = batches[w.day],
        r = b.records[w.slot - 1],
        ms = n => n === null ? "Missing" : n + " ms",
        retry = b.era < 2 ? "Unrecorded" : r.retry === null ? "Unknown" : r.retry ? "Yes" : "No";
    return bar(w, "Pos " + w.slot + " · " + r.id) + `<p class="mini">${ms(r.ms)} · Control ${ms(r.control)} · Retry ${retry}</p>
  <div class="recordlist">${b.records.map((a, i) => `<button data-slot="${i + 1}" aria-pressed="${w.slot === i + 1}" title="Position ${i + 1} · case ${a.id}"><small>${i + 1}</small><b>${a.id}</b></button>`).join("")}</div>
  ${fields([["Recorded", ms(r.ms)], ["Control", ms(r.control)], ["Retry", retry]])}
  <div class="verdicts">${history.map((row, i) => {
        const v = row[w.day].rows[w.slot - 1].status;
        return `<div class="${v.toLowerCase()}" title="R${5 - i} · ${v}"><small>R${5 - i}</small>${v === "Unsupported" ? "Out of reach" : v}</div>`;
    }).join("")}</div>
  <p class="detail">The register planned ${plan[w.slot - 1]} at this position. ${r.id === plan[w.slot - 1] ? "The arrival matches." : "Case " + r.id + " arrived instead."}</p>`;
}
const renderers = {
    trace: traceView,
    cycles: cycleView,
    signals: signalsView,
    record: recordView
};

export function render(w) {
    const view = w.el.querySelector(".body"),
        active = document.activeElement;
    const restore = view.contains(active) ? [...view.querySelectorAll("select,button,.line")].indexOf(active) : -1;
    w.el.dataset.mode = w.mode;
    w.el.querySelector(".mode").value = w.mode;
    const scroll = view.scrollTop;
    view.innerHTML = renderers[w.type](w);
    view.scrollTop = scroll;
    if (restore >= 0) view.querySelectorAll("select,button,.line")[restore]?.focus({
        preventScroll: true
    });
}

export function lineTooltip(w, k) {
    const m = find(measures, w.attribute),
        [value, basis, partial] = samples[w.attribute].rows[5 - w.revision][k];
    const reading = value === null ? "Unavailable" : Number(value.toFixed(1)) + (m.units || "");
    return [batches[k].id, batches[k].date, m.shared ? "Batch" : "R" + w.revision, m.name, reading, basis].join(" · ") + (partial ? " · partial" : "");
}
