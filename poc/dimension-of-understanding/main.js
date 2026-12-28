import { onView, reportView } from "../shared/view.js";
import { measures } from "./measures.js";
import { createTrace } from "./trace.js";
import { open, close } from "../../js/welcomeGuides.js";
import { batches, revisions, history, referenceRevision } from "./evidence.js";
import { dimensions } from "./dimensions.js";
import { createCues } from "./cues.js";

const $ = id => document.getElementById(id);
const view = { day: 43, dimension: 10, row: 1, attribute: 0 };
const panel = $("plot");
const volume = $("volume");
const sound = $("sound");
const cues = createCues(() => {
    sound.disabled = volume.disabled = true;
    sound.setAttribute("aria-pressed", "false");
    sound.querySelector("span").textContent = "Sound unavailable";
});

function level() {
    return sound.getAttribute("aria-pressed") === "true" ? Number(volume.value) / 100 : 0;
}
function setSound(enabled) {
    sound.setAttribute("aria-pressed", enabled);
    sound.querySelector("span").textContent = enabled ? "Sounds on" : "Sounds off";
    cues.setLevel(level());
}
sound.onclick = () => {
    if (volume.value === "0") volume.value = volume.defaultValue;
    setSound(!level());
};
volume.oninput = () => setSound(Number(volume.value) > 0);
if (typeof AudioContext !== "function") {
    setSound(false);
    sound.querySelector("span").textContent = "Sound unavailable";
    sound.disabled = volume.disabled = true;
}

const observations = dimensions.map(d => history.map(row => row.map(r => d.inspect(r))));
const passages = dimensions.map(d => ({ title: d.title, text: d.question + " " + d.description }));
dimensions.forEach((d, i) => $("dimension").add(new Option(d.title, i)));
$("listen").onclick = () => {
    open({
        button: $("listen"), author: "Iris", narrator: "iris", parts: passages,
        startIndex: view.dimension,
        onPassage(index) {
            if (view.dimension === index) return;
            view.dimension = index;
            renderDimension();
        }
    });
    $("welcome-guides").scrollIntoView({ block: "nearest" });
};

function tooltip(cell, row, day) {
    const tip = $("tip");
    const result = observations[view.dimension][row][day];
    tip.textContent = [batches[day].date, "R" + revisions[row].id, result.label].join(" · ");
    tip.hidden = false;
    const rect = cell.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 5, Math.max(5, rect.left - tip.offsetWidth / 2)) + "px";
    tip.style.top = (rect.top > tip.offsetHeight + 8 ? rect.top - tip.offsetHeight - 6 : rect.bottom + 6) + "px";
}
function hideTip() { $("tip").hidden = true; }
document.addEventListener("scroll", hideTip, { passive: true });

// Create the strips once. Moving the cursor preserves the focused element.
panel.style.setProperty("--count", batches.length);
const lanes = revisions.map((revision, row) => {
    const lane = document.createElement("button");
    lane.className = "lane";
    lane.innerHTML = '<strong class="name">R' + revision.id + '</strong><span class="strip" aria-hidden="true"></span><span class="metric"></span>';
    const strip = lane.querySelector(".strip");
    for (const batch of batches) {
        const cell = document.createElement("i");
        cell.dataset.day = batch.day;
        cell.onpointerenter = e => { if (e.pointerType !== "touch") tooltip(cell, row, batch.day); };
        strip.append(cell);
    }
    lane.onpointerleave = hideTip;
    lane.onclick = e => change({ row, day: Number(e.target.dataset.day ?? view.day) });
    $("tracks").append(lane);
    return { lane, cells: strip.children, metric: lane.querySelector(".metric") };
});

function populateCases(r) {
    const candidate = r.revision.id === referenceRevision;
    $("revision").textContent = "R" + r.revision.id;
    $("revision").nextElementSibling.hidden = candidate;
    const time = ms => ms === null ? "—" : ms + " ms";
    $("cases").replaceChildren(...r.rows.map(a => {
        const tr = document.createElement("tr");
        const fields = [a.id, time(a.ms), time(a.control), a.retry === null ? "Unknown" : a.retry ? "Yes" : "No", a.status];
        if (!candidate) fields.push(a.candidate.status);
        for (const field of fields) {
            const td = tr.insertCell();
            td.textContent = field;
            if (field === "Pass" || field === "Fail") td.dataset.status = field;
        }
        return tr;
    }));
}

const trace = createTrace(change, hideTip);
function displaySelection() {
    hideTip();
    const { day, row, dimension } = view;
    const batch = batches[day];
    const d = dimensions[dimension];
    const reading = history[row][day];
    const result = observations[dimension][row][day];
    $("date").textContent = batch.date + " · " + batch.id;
    $("prev").disabled = day === 0;
    $("next").disabled = day === batches.length - 1;
    panel.style.setProperty("--index", day);
    lanes.forEach(({ lane, metric, cells }, i) => {
        lane.setAttribute("aria-pressed", i === row);
        metric.textContent = observations[dimension][i][day].label;
        lane.querySelector(".aligned")?.classList.remove("aligned");
        cells[day].classList.add("aligned");
    });
    const caption = ["R" + reading.revision.id, batch.id, batch.date, result.label].join(" · ");
    $("selected").textContent = caption;
    $("scope").textContent = d.scope ?? reading.revision.rule;
    $("fields").replaceChildren(...result.fields.map(([key, value]) => {
        const group = document.createElement("div");
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        term.textContent = key;
        detail.textContent = value;
        group.append(term, detail);
        return group;
    }));
    const line = trace.draw(view);
    $("announce").textContent = d.title + ". " + caption + ". " + line;
    reportView({
        batch: batch.id, revision: reading.revision.id, dimension: d.id, attribute: measures[view.attribute].id
    });
    populateCases(reading);
}

function renderDimension() {
    const d = dimensions[view.dimension];
    $("position").textContent = (view.dimension + 1) + " / " + dimensions.length;
    $("dimension").value = String(view.dimension);
    $("question").textContent = d.question;
    $("listen").setAttribute("aria-label", "Listen to " + d.title);
    $("legend").replaceChildren(...d.legend.map(([tone, label]) => {
        const item = document.createElement("span");
        const mark = document.createElement("i");
        mark.className = tone;
        item.append(mark, label);
        return item;
    }));
    lanes.forEach(({ cells }, i) => {
        observations[view.dimension][i].forEach((result, day) => { cells[day].className = result.tone; });
    });
    displaySelection();
}

function change({ day = view.day, dimension = view.dimension, row = view.row, attribute = view.attribute }) {
    day = Math.max(0, Math.min(day, batches.length - 1));
    dimension = (dimension + dimensions.length) % dimensions.length;
    const changedDimension = dimension !== view.dimension;
    const moved = day !== view.day;
    if (!changedDimension && !moved && row === view.row && attribute === view.attribute) return;
    if (changedDimension || moved) cues.play(changedDimension ? "dimension" : "time", level());
    Object.assign(view, { day, dimension, row, attribute });
    if (changedDimension) {
        // Manual changes leave a narrated tour. A change of day keeps the same question.
        if ($("welcome-guides").contains(document.activeElement)) $("listen").focus({ preventScroll: true });
        close();
        renderDimension();
    } else displaySelection();
}

const actions = {
    ArrowLeft: () => change({ day: view.day - 1 }),
    ArrowRight: () => change({ day: view.day + 1 }),
    ArrowUp: () => change({ dimension: view.dimension - 1 }),
    ArrowDown: () => change({ dimension: view.dimension + 1 }),
    Home: () => change({ day: 0 }),
    End: () => change({ day: batches.length - 1 })
};
document.addEventListener("keydown", event => {
    if (event.key === "Escape") hideTip();
    if (!Object.hasOwn(actions, event.key) || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target.closest("input,select,textarea,details,[contenteditable]")) return;
    event.preventDefault();
    actions[event.key]();
});
$("prev").onclick = actions.ArrowLeft;
$("next").onclick = actions.ArrowRight;
$("up").onclick = actions.ArrowUp;
$("down").onclick = actions.ArrowDown;
$("dimension").onchange = e => change({ dimension: e.target.selectedIndex });
$("contrast").onclick = () => change({ row: 1, dimension: 0, day: 47, attribute: 1 });
$("missing").onclick = () => change({ row: 1, dimension: 3, day: 49, attribute: 9 });
$("agreement").onclick = () => change({ row: 1, dimension: 7, day: 65, attribute: 10 });
$("boundaryDemo").onclick = () => change({ row: 1, dimension: 10, day: 43, attribute: 0 });
$("peakDemo").onclick = () => change({ row: 1, dimension: 10, day: 39, attribute: 0 });
$("retryDemo").onclick = () => change({ row: 0, dimension: 4, day: 60, attribute: 8 });

const lineGuide = [
    {
        title: "Two questions, one instant",
        text: "The rectangles and the line use the same dates. Choose the line independently. Drag across it to move the lens through both views. A break means the chosen value was unavailable."
    },
    {
        title: "One sensitive verdict",
        text: "Choose the eighteenth of November. Four revisions each have one sensitive verdict. Look below at the nearest verdict change. Revision four needs two more milliseconds. Revision three needs only one. Revision two changes a different case, two milliseconds in the opposite direction."
    },
    {
        title: "A peak on the fourteenth of November",
        text: "The tallest peak for revision four is thirty five milliseconds. At first the verdicts look reassuringly stable. Now choose time range. The value falls to zero. Each of the eight recorded times was exactly two hundred and sixteen milliseconds. What does that tell us about how thoroughly the boundary was tested?"
    },
    {
        title: "Which clock is ticking?",
        text: "Choose the retry example. Look at the peaks on the right. The empty stretch on the left tells us when the Workbench did not record retry flags. Only the points on the baseline tell us that no retries were recorded among the known flags."
    }
];

$("lineListen").onclick = () => {
    open({ button: $("lineListen"), author: "Iris", narrator: "iris", parts: lineGuide });
    $("welcome-guides").scrollIntoView({ block: "nearest" });
};

onView(({ batch, revision, dimension, attribute }) => {
    const choose = (items, id, fallback) => {
        const index = items.findIndex(item => String(item.id) === String(id));
        return index < 0 ? fallback : index;
    };
    close();
    view.day = choose(batches, batch, 43);
    view.row = choose(revisions, revision, 1);
    view.dimension = choose(dimensions, dimension, 10);
    view.attribute = choose(measures, attribute, 0);
    renderDimension();
});
