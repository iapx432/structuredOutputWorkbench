import "../../js/welcomeGuides.js";
import { createNarrator } from "./narrator.js";
import { batches } from "./acquisition.js";
import { dimensions } from "./trace/dimensions.js";
import { groups, groupAt, labels, modes, defaults, clamp, follow, settings, validate } from "./state.js";
import { options, lineTooltip, render, series } from "./views.js";
const $ = id => document.getElementById(id);
const desk = $("surface");
const paths = {
    trace: "M2 13h4l3-9 4 14 3-8h6",
    cycles: "M4 4h5v5H4z M15 4h5v5h-5z M4 15h5v5H4z M15 15h5v5h-5z",
    signals: "M3 19v-5 M8 19V5 M13 19V9 M18 19V3",
    record: "M16.5 10A6.5 6.5 0 1 1 3.5 10A6.5 6.5 0 1 1 16.5 10 M15 15l6 6",
    narrator: "M4 10v4 M8 6v12 M12 3v18 M16 7v10 M20 10v4",
    restore: "M8 8h13v13H8z M3 16V3h13",
    copy: "M9 9h12v12H9z M15 6V3H3v12h3",
    expand: "M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6",
    close: "M5 5l14 14M19 5 5 19",
    open: "M11 5H4v15h15v-7 M13 3h8v8 M21 3 10 14",
    resize: "M5 20 20 5M12 20l8-8M19 20l1-1"
};
const icon = (id, n = 16) => `<svg aria-hidden="true" width="${n}" height="${n}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`;
const button = (key, title) => `<button data-action="${key}" title="${title}" aria-label="${title}">${icon(key)}</button>`;
let table = [],
    focus = {
        day: 60,
        slot: 8,
        signal: "cycle-8"
    },
    top = 0,
    expanded = null,
    automatic = true;
// w is the originating instrument. The shared strip has no source window.

function move(w, day, slot = focus.slot, signal = "") {
    const next = {
        day: clamp(day, 0, 83),
        slot,
        signal
    };
    if (w?.mode === "Held") {
        Object.assign(w, next);
        render(w);
        return;
    }
    focus = next;
    for (const t of table) if (t.mode !== "Held") {
        follow(t, focus, !!signal);
        render(t);
    }
    status();
}

function status() {
    const batch = batches[focus.day];
    $("batch").value = focus.day;
    $("position").innerHTML = options(batch.records.map((r, i) => [i + 1, "Pos " + (i + 1) + " · Case " + r.id]), focus.slot);
    document.querySelectorAll("[data-step]").forEach(b => b.disabled = focus.day + Number(b.dataset.step) < 0 || focus.day + Number(b.dataset.step) > 83);
    $("rail").setAttribute("aria-valuenow", focus.day + 1);
    $("rail").setAttribute("aria-valuetext", batch.id + " on " + batch.date);
    [...$("rail").children].forEach((p, i) => p.classList.toggle("active", i === focus.day));
    const held = table.filter(t => t.mode === "Held").length;
    $("foot").textContent = table.length - held + " linked · " + held + " held    /    " + batch.id + " · " + batch.format + " · v" + batch.version;
    $("empty").hidden = !!table.length;
}
$("batch").innerHTML = options(batches.map(b => [b.day, b.id + " · " + b.date]), 60);
$("batch").onchange = e => move(null, +e.target.value);
$("position").onchange = e => move(null, focus.day, +e.target.value);
document.querySelectorAll("[data-step]").forEach(b => b.onclick = () => move(null, focus.day + Number(b.dataset.step)));
$("rail").innerHTML = batches.map(b => {
    const g = groupAt(b.day),
        items = g?.items || [],
        t = items.filter(i => i.source === "trace").length;
    return `<span title="${b.id} · ${b.date} · ${t} trace · ${items.length - t} cycle signals"><i style="height:${t * 16}%"></i><b style="height:${(items.length - t) * 16}%"></b></span>`;
}).join("");

function front(w) {
    if (expanded && expanded !== w) return;
    for (const a of [...table, narrator]) a.el.classList.toggle("activeWin", a === w);
    w.z = ++top;
    w.el.style.zIndex = w.z;
}
const minimum = () => Math.min(250, desk.clientWidth - 16);
const minimumHeight = w => w === narrator ? 58 : 140;

function place(w, p = w) {
    w.width = clamp(p.width, minimum(), desk.clientWidth - 10);
    w.height = clamp(p.height, minimumHeight(w), Math.max(350, desk.clientHeight - 10));
    w.x = clamp(p.x, 4, desk.clientWidth - w.width - 4);
    w.y = clamp(p.y, 4, desk.clientHeight - w.height - 4);
    if (w === narrator) narrator.remember();
    Object.assign(w.el.style, {
        left: w.x + "px",
        top: w.y + "px",
        width: w.width + "px",
        height: w.height + "px"
    });
}

function expand(w) {
    if (expanded) expanded.el.classList.remove("full");
    if (expanded === narrator || w === narrator) narrator.maximise(w === narrator && w !== expanded);
    if (w === expanded) {
        expanded = null;
        return;
    }
    expanded = w;
    if (w) {
        front(w);
        w.el.classList.add("full");
    }
}

// The reader and the evidence instruments share window gestures, not selections.
function windowControls(w) {
    const { el } = w;
    el.onpointerdown = e => {
        front(w);
        start(e, w);
    };
    el.onfocusin = () => front(w);
    el.ondblclick = e => {
        if (e.target.closest(".title")) expand(w);
    };
    el.onkeydown = e => {
        const a = e.target.dataset.action;
        if (a === "move" || a === "size") {
            if (e.key === "Enter" && a === "move") {
                e.preventDefault();
                expand(w);
                return;
            }
            const d = {
                ArrowRight: [1, 0],
                ArrowLeft: [-1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1]
            }[e.key];
            if (d && !expanded) {
                e.preventDefault();
                e.stopPropagation();
                const by = e.shiftKey ? 40 : 8;
                adjust(w, w, a, d[0] * by, d[1] * by);
            }
        }
    };
}

const narrator = createNarrator({
    desk, icon, button, front, place, expand, windowControls
});

function add(type, copy, mode) {
    const w = {
        ...defaults,
        ...focus,
        type,
        mode: mode || "Linked"
    };
    const n = table.length;
    const el = document.createElement("article");
    w.el = el;
    el.className = "win";
    el.dataset.type = type;
    el.setAttribute("aria-label", labels[type][0]);
    const access = ["trace", "cycles"].includes(type) ? `<a class="expose" target="_blank" rel="noopener" title="Open this instrument in a new tab" aria-label="Open full instrument">${icon("open")}</a>` : "";
    el.innerHTML = `<div class="head"><button class="title ${type}Title" data-action="move" title="Drag or use arrows to move. Double-click to expand."><i class="grip"></i>${icon(type, 18)}<span class="long">${labels[type][0]}</span><span class="short">${labels[type][1]}</span></button>
  <select class="mode" aria-label="Link mode" title="Linked follows signals. Batch keeps the question. Held stays independent.">${options(modes(type).map(m => [m, m]), w.mode)}</select>
  ${access}${button("copy", "Duplicate as held") + button("expand", "Expand or restore") + button("close", "Remove from table")}</div>
  <div class="body"></div><button class="resize" data-action="size" aria-label="Resize with arrow keys" title="Drag or use arrows to resize">${icon("resize", 15)}</button>`;
    desk.append(el);
    table.push(w);
    if (copy) Object.assign(w, settings(copy), {
        mode: mode || copy.mode
    });else follow(w, focus, true);
    windowControls(w);
    el.onpointermove = e => {
        const line = e.target.closest(".line");
        if (!line || dragging) return;
        const r = line.getBoundingClientRect(),
            k = clamp(Math.floor((e.clientX - r.left) * 84 / r.width), 0, 83);
        line.title = lineTooltip(w, k);
    };
    el.onchange = e => {
        const key = e.target.dataset.set;
        if (key) w[key] = ["revision", "period"].includes(key) ? +e.target.value : e.target.value;
        if (e.target.matches(".mode")) {
            w.mode = e.target.value;
            follow(w, focus, true);
            status();
        }
        render(w);
    };
    el.onclick = e => act(w, e);
    place(w, {
        x: 20 + n * 24,
        y: 20 + n * 27,
        width: Math.min(490, desk.clientWidth * .6 + 130),
        height: type === "record" ? 310 : 590
    });
    front(w);
    render(w);
    status();
    return w;
}

function act(w, e) {
    const node = e.target.closest("button");
    if (!node) return;
    const d = node.dataset;
    if (d.action === "expand") {
        expand(w);
        return;
    }
    if (d.action === "copy") {
        expand(null);
        automatic = false;
        const clone = add(w.type, w, "Held");
        const offset = desk.clientWidth - w.x - w.width;
        place(clone, {
            ...w,
            x: offset > w.width + 13 ? w.x + w.width + 10 : w.x > w.width + 13 ? w.x - w.width - 10 : w.x > 80 ? w.x - 65 : w.x + 48,
            height: Math.min(w.height, desk.clientHeight - 72),
            y: w.y < 65 ? w.y + 48 : w.y - 48
        });
        clone.el.querySelector(".title").focus({
            preventScroll: true
        });
        return;
    }
    if (d.action === "close") {
        if (w === expanded) expand(null);
        w.el.remove();
        table = table.filter(t => t !== w);
        automatic = false;
        status();
        return;
    }
    if (d.skip) {
        const dir = Number(d.skip);
        const next = (dir > 0 ? groups : [...groups].reverse()).find(g => (g.batch.day - w.day) * dir > 0);
        if (next) {
            const item = next.items.find(s => s.id === w.signal) || next.items[0];
            move(w, next.batch.day, item.slot, item.id);
        }
    } else if (d.signal) {
        const item = groupAt(w.day).items.find(s => s.id === d.signal);
        move(w, w.day, item.slot, item.id);
    } else if (d.rev) {
        w.revision = +d.rev;
        if (e.target.dataset.day !== undefined) move(w, +e.target.dataset.day, w.slot);else render(w);
    } else if (d.cell !== undefined) {
        const cell = series(w).cells[+d.cell];
        const r = cell.members.find(r => r.batch === batches[w.day].id) ?? cell.members.find(r => r.flag) ?? cell.members[0];
        if (r) move(w, Number(r.batch.slice(1)) - 1, +r.position);
    } else if (d.slot) move(w, d.day === undefined ? w.day : +d.day, +d.slot);
}

function adjust(w, p, action, dx, dy) {
    if (w !== narrator) automatic = false;
    if (action === "size") place(w, {
        x: p.x,
        y: p.y,
        width: clamp(p.width + dx, minimum(), desk.clientWidth - p.x - 4),
        height: clamp(p.height + dy, minimumHeight(w), desk.clientHeight - p.y - 4)
    });else place(w, {
        ...p,
        x: p.x + dx,
        y: p.y + dy
    });
}
let dragging;

function start(e, w) {
    if (e.button !== 0) return;
    const line = e.target.closest(".line,#rail"),
        a = e.target.closest("[data-action]")?.dataset.action;
    if (!line && (!["move", "size"].includes(a) || expanded)) return;
    if (line) {
        dragging = {
            axis: line.getBoundingClientRect(),
            w,
            id: e.pointerId
        };
        slide(e);
    } else {
        const handle = e.target.closest("[data-action]");
        handle.setPointerCapture(e.pointerId);
        dragging = {
            a,
            w,
            start: {
                ...w
            },
            x: e.clientX,
            y: e.clientY,
            id: e.pointerId
        };
    }
    document.body.classList.add("moving");
}

function slide(e) {
    if (!dragging || e.pointerId !== dragging.id) return;
    const {
        axis,
        w,
        a,
        start,
        x,
        y
    } = dragging;
    if (axis) {
        const day = clamp(Math.floor(84 * (e.clientX - axis.left) / axis.width), 0, 83);
        if (day !== (w || focus).day) move(w, day, (w || focus).slot);
    } else adjust(w, start, a, e.clientX - x, e.clientY - y);
}
$("rail").onpointerdown = e => start(e, null);
window.addEventListener("pointermove", slide);
for (const event of ["pointerup", "pointercancel", "blur"]) window.addEventListener(event, () => {
    dragging = null;
    document.body.classList.remove("moving");
});
// Preserve hand placement until the experimenter explicitly requests a layout.

function arrange() {
    expand(null);
    automatic = true;
    const W = desk.clientWidth,
        g = W < 700 ? 8 : 12,
        n = table.length;
    desk.style.minHeight = "620px";
    if (!n) return;
    if (W >= 1060 && n === 4 && table.map(t => t.type).join() === "trace,signals,cycles,record") {
        const H = desk.clientHeight - 2 * g,
            l = Math.floor((W - 4 * g) * .403),
            m = Math.floor((W - 4 * g) * .266),
            r = W - 4 * g - l - m,
            a = clamp(Math.round(.345 * H), 225, 315);
        [[g, g, l, H], [2 * g + l, g, m, H], [3 * g + l + m, g, r, H - a - g], [3 * g + l + m, g + H - a, r, a]].forEach(([x, y, width, height], i) => place(table[i], {
            x,
            y,
            width,
            height
        }));
    } else {
        const cols = W < 740 ? 1 : Math.min(n, Math.max(2, Math.floor(W / 450))),
            rows = Math.ceil(n / cols);
        desk.style.minHeight = Math.max(620, rows * (cols === 1 ? 585 : 445) + g * (rows + 1)) + "px";
        const width = (W - (cols + 1) * g) / cols,
            height = (desk.clientHeight - (rows + 1) * g) / rows;
        table.forEach((w, i) => place(w, {
            x: g + i % cols * (width + g),
            y: g + Math.floor(i / cols) * (height + g),
            width,
            height
        }));
    }
}

function clear() {
    expand(null);
    table.forEach(w => w.el.remove());
    table = [];
    status();
    desk.style.minHeight = "620px";
}

function preset(compare = false) {
    clear();
    focus = {
        day: 60,
        slot: 8,
        signal: "cycle-8"
    };
    if (compare) {
        const hold = add("trace");
        hold.mode = "Held";
        render(hold);
        add("trace");
        add("signals");
    } else ["trace", "signals", "cycles", "record"].forEach(t => add(t));
    arrange();
    status();
}

function save() {
    const snapshot = {
        version: 1,
        fixture: "synthetic-84-2026",
        focus,
        narrator: narrator.bounds(),
        size: [desk.clientWidth, desk.clientHeight],
        windows: table.map(w => ({
            ...settings(w),
            x: w.x,
            y: w.y,
            width: w.width,
            height: w.height,
            z: w.z
        }))
    };
    const a = document.createElement("a"),
        url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], {
            type: "application/json"
        }));
    a.href = url;
    a.download = "my-laboratory-table.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function load(snapshot) {
    const {
        windows: list,
        size,
        focus: base
    } = validate(snapshot);
    clear();
    automatic = false;
    focus = {
        day: base.day,
        slot: base.slot,
        signal: base.signal
    };
    desk.style.minHeight = Math.min(15000, Math.max(620, size[1])) + "px";
    const sx = desk.clientWidth / size[0];
    const sy = desk.clientHeight / size[1];
    const scaled = entry => ({
        x: entry.x * sx,
        y: entry.y * sy,
        width: entry.width * sx,
        height: entry.height * sy
    });
    if (snapshot.narrator) narrator.restore(scaled(snapshot.narrator));
    for (const entry of [...list].sort((a, b) => a.z - b.z)) {
        const w = add(entry.type, entry);
        follow(w, focus);
        render(w);
        place(w, scaled(entry));
    }
    if (narrator.el.parentElement === desk) front(narrator);
    status();
}
$("reader").onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
        load(JSON.parse(await file.text()));
    } catch {
        alert("Please choose a laboratory table saved from this demonstration.");
    }
    e.target.value = "";
};
const menu = $("menu");

function hideMenu() {
    menu.hidden = true;
}

function showMenu(at, entries) {
    if (!menu.hidden && menu.anchor === at) {
        hideMenu();
        return;
    }
    menu.anchor = at;
    menu.replaceChildren();
    for (const entry of entries) {
        if (!entry) {
            menu.append(document.createElement("hr"));
            continue;
        }
        const b = document.createElement("button");
        b.textContent = entry[0];
        b.onclick = () => {
            hideMenu();
            entry[1]();
        };
        menu.append(b);
    }
    menu.hidden = false;
    const r = at.getBoundingClientRect();
    menu.style.left = clamp(r.right - menu.offsetWidth, 5, innerWidth - menu.offsetWidth - 5) + "px";
    menu.style.top = clamp(r.bottom + 5, 5, innerHeight - menu.offsetHeight - 5) + "px";
    menu.querySelector("button").focus({
        preventScroll: true
    });
}
for (const id of ["add", "first"]) $(id).onclick = () => showMenu($(id), Object.keys(labels).map(k => [labels[k][0], () => {
    automatic = false;
    const w = add(k);
    w.el.scrollIntoView({
        block: "nearest"
    });
    w.el.querySelector(".title").focus({
        preventScroll: true
    });
}]));
$("layout").onclick = () => showMenu($("layout"), [["Arrange instruments", arrange], ["Original table", () => preset()], ["Compare two readings", () => preset(true)], null, ["Save layout…", save], ["Load layout…", () => $("reader").click()], null, ["Clear table", clear]]);
document.addEventListener("pointerdown", e => {
    if (!menu.contains(e.target) && !menu.anchor?.contains(e.target)) hideMenu();
});
document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
        hideMenu();
        if (expanded) expand(null);
        return;
    }
    if (expanded === narrator || e.defaultPrevented || e.target.closest("dialog,input,select,#menu,#welcome-guides,.listen-panel") || e.ctrlKey || e.altKey || e.metaKey) return;
    const w = expanded || table.find(w => w.el.contains(e.target));
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        move(w, (w || focus).day + (e.key === "ArrowLeft" ? -1 : 1), (w || focus).slot);
    } else if (w?.type === "trace" && ["ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        w.dimension = dimensions[(dimensions.findIndex(d => d.id === w.dimension) + (e.key === "ArrowUp" ? 10 : 1)) % 11].id;
        render(w);
    }
});
const modal = document.querySelector("dialog");
$("guide").onclick = () => modal.showModal();
$("dismiss").onclick = () => modal.close();
$("narrate").onclick = () => {
    modal.close();
    $("welcome-guides").querySelector(".listen-guide, a").click();
};
window.addEventListener("resize", () => {
    hideMenu();
    const windowInFocus = expanded;
    if (automatic) {
        arrange();
        if (windowInFocus) expand(windowInFocus);
    } else table.forEach(w => place(w));
    narrator.fit();
});
preset();
