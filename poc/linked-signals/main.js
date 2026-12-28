import { open, close } from "../../js/welcomeGuides.js";
import { batches } from "../shared/acquisition.js";
import { collect, link, perspectives } from "./signals.js";

const $ = id => document.getElementById(id);
const groups = collect();
const panes = ["trace", "cycles"];
const labels = { trace: "Trace", cycles: "Cycles" };
const query = new URLSearchParams(location.search);
const actual = {};
let group, item, target;

function updateLink(name, view) {
    actual[name] = view;
    $(name + "-open").href = link(name, view);
    const differs = pane => actual[pane] && Object.entries(target[pane]).some(([k, v]) => actual[pane][k] !== v);
    $(name).parentElement.classList.toggle("exploring", differs(name));
    $("restore").hidden = !panes.some(differs);
}

function show(name) {
    const frame = $(name);
    if (!frame.hasAttribute("src")) {
        frame.src = link(name, target[name]);
    } else if (actual[name]) {
        frame.contentWindow.dispatchEvent(new CustomEvent("show-batch", { detail: target[name] }));
    }
}

for (const name of panes) {
    $(name).addEventListener("batch-view", e => updateLink(name, e.detail));
    // A new selection may have arrived while the module was loading.
    $(name).addEventListener("load", () => { if (actual[name]) show(name); });
}

function choose(signal) {
    item = signal;
    target = perspectives(group, item);
    const arrival = group.batch.records[item.slot - 1];
    $("arrival").textContent = "Position " + item.slot + " · Case " + arrival.id;
    for (const button of $("signals").children) {
        button.setAttribute("aria-pressed", String(button.dataset.signal === item.id));
    }
    panes.forEach(show);
    window.history.replaceState(null, "", "?" + new URLSearchParams({ batch: group.batch.id, signal: item.id }));
}

function card(signal) {
    const button = document.createElement("button");
    button.className = signal.source;
    button.dataset.signal = signal.id;
    const source = document.createElement("span");
    source.textContent = labels[signal.source];
    const title = document.createElement("strong");
    title.textContent = signal.title;
    const caption = document.createElement("small");
    caption.textContent = signal.text;
    button.append(source, title, caption);
    button.onclick = () => choose(signal);
    button.onkeydown = e => {
        if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === "ArrowUp" ? button.previousElementSibling : button.nextElementSibling;
        next?.focus();
        next?.click();
    };
    return button;
}

function visit(g, preferred) {
    close();
    group = g;
    $("batch").value = g.batch.id;
    $("previous").disabled = g === groups[0];
    $("next").disabled = g === groups.at(-1);
    $("sources").textContent = g.both ? "Both views" : labels[g.items[0].source] + " only";
    $("signals").replaceChildren(...g.items.map(card));
    for (const mark of $("distribution").children) mark.classList.toggle("selected", mark.dataset.id === g.batch.id);
    choose(g.items.find(s => s.id === preferred) ?? g.items[0]);
    const active = $("signals").querySelector('[aria-pressed="true"]');
    $("signals").scrollTop = Math.max(0, active.offsetTop + active.offsetHeight - $("signals").clientHeight + 5);
}

$("count").textContent = groups.reduce((n, g) => n + g.items.length, 0) + " across " + groups.length + " batches";
for (const g of groups) $("batch").add(new Option(g.batch.id + " · " + g.batch.date + " · " + g.items.length + (g.items.length === 1 ? " signal" : " signals"), g.batch.id));
$("batch").onchange = () => visit(groups[$("batch").selectedIndex], item.id);
$("previous").onclick = () => visit(groups[groups.indexOf(group) - 1], item.id);
$("next").onclick = () => visit(groups[groups.indexOf(group) + 1], item.id);
$("restore").onclick = () => choose(item);

// A small overview shares the full acquisition time axis, including quiet days.
// The menu and arrows offer the same navigation at a comfortable target size.
const max = Math.max(...groups.map(g => g.items.length));
for (const b of batches) {
    const g = groups.find(g => g.batch === b);
    const mark = document.createElement("span");
    mark.dataset.id = b.id;
    mark.title = b.id + " · " + b.date;
    for (const name of panes) {
        const n = g?.items.filter(s => s.source === name).length ?? 0;
        const bar = document.createElement("i");
        bar.className = name;
        bar.style.height = 100 * n / max + "%";
        mark.title += " · " + n + " " + labels[name];
        mark.append(bar);
    }
    if (g) mark.className = "active";
    if (g) mark.onclick = () => visit(g, item.id);
    $("distribution").append(mark);
}

$("listen").onclick = () => {
    open({ button: $("listen"), author: "Iris", narrator: "iris", parts: [
        { title: "Two ways into the same batch", text: "Start with batch sixty one. Choose repeated retry at position eight. On the right, position eight has a retry on five out of five occasions on day one. Now choose same slot, different case. We have stayed with the very same arrival. This time we followed the case. Four of those five observations belonged to H. The fifth belonged to J. On the left, check who arrived. Would you have noticed the substitution from the rhythm alone?" },
        { title: group.batch.id + " · " + group.batch.date, text: group.items.map(s => labels[s.source] + ". " + s.title + ". " + s.text).join("\n") }
    ] });
    $("welcome-guides").scrollIntoView({ block: "nearest" });
};
visit(groups.find(g => g.batch.id === query.get("batch")) ?? groups.find(g => g.batch.id === "B61"),
    query.get("signal") ?? "cycle-8");
