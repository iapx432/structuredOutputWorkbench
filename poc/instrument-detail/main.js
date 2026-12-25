import { revisions, subjects, measures, level } from "./evidence.js";

const $ = id => document.getElementById(id);
const mount = $("mount");
const number = n => n.toLocaleString("en-GB");
const percent = value => value.toLocaleString("en-GB", { style: "percent", maximumFractionDigits: 2 });
const totals = revisions.map(measures);
let selected = [0, 0];
let face;
let expanded = false;

function describeSelection() {
    const [row, column] = selected;
    const rev = revisions[row];
    $("selection").textContent = "Baseline r" + rev.id + " · T" + (column + 1) + " " +
        subjects[column] + " · " + rev.failures[column] + " of " + number(rev.perTest) +
        " observations failed";
    face?.querySelectorAll("button").forEach(b =>
        b.setAttribute("aria-pressed", String(b.dataset.cell === selected.join("-"))));
}

function drawEvidence() {
    const grid = face.querySelector(".matrix");
    grid.innerHTML = "<span></span>" + subjects.map((_, i) => "<span>T" + (i + 1) + "</span>").join("");
    revisions.forEach((rev, row) => {
        grid.insertAdjacentHTML("beforeend", "<b>r" + rev.id + "</b>");
        rev.failures.forEach((n, column) => {
            const button = document.createElement("button");
            button.textContent = n;
            button.dataset.cell = row + "-" + column;
            button.className = n ? "failed" : "";
            button.title = "r" + rev.id + " · " + subjects[column] + " · " + n + " of " +
                number(rev.perTest) + " observations failed";
            button.setAttribute("aria-label", button.title);
            button.onclick = () => {
                selected = [row, column];
                describeSelection();
            };
            grid.append(button);
        });
    });
    describeSelection();
}

function drawMeasure() {
    const key = $("measure").value;
    const obs = key === "obs";
    const label = obs ? "Observations failed" : "Unit Tests failed";
    $("metric").innerHTML = "<div class='title'>" + label + "</div>" +
        totals.map((summary, i) => {
            const m = summary[key];
            const value = obs ? percent(m.rate) : m.failed + " / " + m.total;
            const ratio = m.failed / m.total;
            const detail = obs ? m.failed + " of " + number(m.total) : percent(ratio);
            return '<div class="result"><b>r' + revisions[i].id + '</b><strong>' + value +
                '</strong><span class="detail">' + detail + '</span>' +
                '<div class="track"><div style="width:' + (ratio * 100) + '%"></div></div></div>';
        }).join("");
}

function layout() {
    const available = $("bench").clientWidth - 24;
    const w = expanded ? 820 : Math.min(Number($("width").value), Math.max(210, available));
    const h = Number($("height").value);
    mount.style.width = w + "px";
    mount.style.height = h + "px";
    if (!face) return;
    const clip = $("mode").value === "Clip";
    const tier = clip ? "Clip" : level(w, h);
    const visible = tier === "Evidence" || (clip && w >= 820 && h >= 430);
    if (!visible && face.contains(document.activeElement)) $("fit").focus({ preventScroll: true });
    face.dataset.tier = tier;
    face.querySelector(".matrix").inert = !visible;
    $("readout").textContent = w + " × " + h + " px · " + tier +
        (w > available ? " · Scroll for detail" : "");
}

function attach() {
    mount.append($("instrument").content.cloneNode(true));
    face = mount.querySelector(".face");
    drawEvidence();
    drawMeasure();
    layout();
}

$("detach").onclick = () => {
    if (face) {
        mount.replaceChildren();
        face = null;
        $("readout").textContent = "Detached";
    } else attach();
    $("away").hidden = !!face;
    mount.hidden = !face;
    $("detach").textContent = face ? "Detach view" : "Reattach view";
};
$("fit").onclick = () => {
    expanded = $("bench").clientWidth - 24 < 820;
    $("width").value = 820;
    $("height").value = 430;
    if (!face) $("detach").click();
    layout();
};
$("small").onclick = () => {
    expanded = false;
    $("width").value = 210;
    $("height").value = 100;
    layout();
};
$("measure").onchange = () => { if (face) drawMeasure(); };
$("mode").onchange = layout;
for (const id of ["width", "height"]) {
    $(id).oninput = () => {
        expanded = false;
        layout();
    };
}
attach();
new ResizeObserver(layout).observe($("bench"));
