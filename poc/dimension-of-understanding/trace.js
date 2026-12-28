import { batches, history, revisions } from "./evidence.js";
import { measures, readValue } from "./measures.js";

const $ = id => document.getElementById(id);
const format = (m, value) => value === null ? "—"
    : (Number.isInteger(value) ? value : value.toFixed(1)) + (m.units || "");

function sample(m) {
    const rows = history.map(row => row.map(r => readValue(m, r)));
    // Fixed scale across all five revisions.
    const all = rows.flat().map(d => d[0]).filter(Number.isFinite);
    const max = Math.max(m.domain[1], Math.ceil(Math.max(...all) / 5) * 5);
    const min = Math.min(m.domain[0], Math.floor(Math.min(...all) / 5) * 5);
    return { rows, max, min };
}

export function createTrace(change, hideTip) {
    const line = $("tracePlot");
    const choose = $("attribute");
    const samples = measures.map(sample);
    measures.forEach(m => choose.add(new Option(m.name, m.id)));
    let view;

    function describe(day) {
        const m = measures[view.attribute];
        const [v, basis, partial] = samples[view.attribute].rows[view.row][day];
        const owner = m.shared ? "Batch" : "R" + revisions[view.row].id;
        const detail = basis + (partial ? " · partial" : "");
        const value = format(m, v);
        return { owner, value, detail, text: [batches[day].date, batches[day].id, owner, m.name, value, detail].join(" · ") };
    }

    function draw(next) {
        view = next;
        const { day, attribute, row } = view;
        const m = measures[attribute];
        choose.selectedIndex = attribute;
        const { rows, min, max } = samples[attribute];
        const series = rows[row];
        const { width: w, height: h } = line.getBoundingClientRect();
        const x = i => (i + 0.5) * w / series.length;
        const y = v => h - 14 - (v - min) * (h - 28) / (max - min);
        const mid = m.guide ?? (max + min) / 2;
        $("traceTop").textContent = max;
        $("traceBase").textContent = min;
        $("traceMid").style.top = y(mid) + "px";
        $("traceMid").textContent = mid;
        const q = describe(day);
        line.setAttribute("aria-valuenow", day + 1);
        line.setAttribute("aria-valuetext", q.text);
        $("traceValue").innerHTML = `<small>${q.owner} · ${batches[day].id}</small>${q.value}`;
        $("traceMobile").textContent = q.owner + " · " + q.value;
        $("traceDetail").textContent = q.detail + (m.guide === undefined ? "" : " · dashed line at " + m.guide + (m.units || ""));
        let marks = "", path = "", last = false;
        series.forEach(([v, , partial], i) => {
            if (v === null) { last = false; return; } // Never bridge a gap.
            path += (last ? " L" : " M") + x(i) + "," + y(v);
            last = true;
            const radius = i === day ? 4.5 : partial ? 3 : w > 450 ? 1.65 : 1.15;
            const colour = i === day ? "#fff" : partial ? "#ffca87" : "none";
            marks += `<circle data-day="${i}" cx="${x(i)}" cy="${y(v)}" r="${radius}"
                fill="${partial ? "#141e29" : "#67e0c9"}" stroke="${colour}" stroke-width="2"/>`;
        });
        const guide = `<path d="M0 ${y(mid)}H${w}" stroke="${m.guide !== undefined ? "#cfab72" : "#3c5062"}" stroke-dasharray="4 4"/>`;
        const bounds = [min, max].map(v => `<path d="M0 ${y(v)}H${w}" stroke="#30404e"/>`).join("");
        const ticks = [1, 2, 3].map(d => `<path d="M${w * d / 4} 0V${h}" stroke="#273847"/>`).join("");
        $("traceGraph").innerHTML = bounds + ticks + guide +
            `<path id="curve" d="${path}" stroke="#6ce0c6" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` + marks;
        return q.text;
    }

    function dayUnder(e) {
        const r = line.getBoundingClientRect();
        return Math.max(0, Math.min(batches.length - 1, Math.floor((e.clientX - r.left) * batches.length / r.width)));
    }
    choose.onchange = () => change({ attribute: choose.selectedIndex });
    line.onpointerdown = e => {
        if (e.button !== 0) return;
        line.focus({ preventScroll: true });
        line.setPointerCapture(e.pointerId);
        change({ day: dayUnder(e) });
    };
    line.onpointermove = e => {
        const day = dayUnder(e);
        if (line.hasPointerCapture(e.pointerId)) { change({ day }); return; }
        if (e.pointerType !== "mouse") return;
        const tip = $("tip");
        tip.textContent = describe(day).text;
        tip.hidden = false;
        tip.style.left = Math.max(5, Math.min(innerWidth - tip.offsetWidth - 5, e.clientX - tip.offsetWidth / 2)) + "px";
        tip.style.top = Math.max(5, line.getBoundingClientRect().top - tip.offsetHeight - 4) + "px";
    };
    line.onpointerleave = line.onpointerup = hideTip;
    new ResizeObserver(() => draw(view)).observe(line);
    return { draw };
}
