const el = id => document.getElementById(id);
const dimensions = ["functionalAreas", "activityTypes"];
const headings = ["Functional areas", "Activity types"];
const choices = [new Set(), new Set()];
const expanded = new Set();
const examples = [
    "",
    "Could we move Friday’s Schema Editor review to Thursday afternoon?",
    "Can you investigate why the narrator skips a range of identifiers and add a regression test?",
    "Could we discuss the overall direction of the laboratory before deciding which instrument to build?"
];
let tab = 0;
let draft = "";

function add(parent, tag, text = "", cls = "") {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    parent.append(node);
    return node;
}

function select(parent, d, path) {
    const label = add(parent, "label");
    const input = add(label, "input");
    input.type = "checkbox";
    input.value = path.join(" / ");
    input.dataset.dimension = d;
    input.checked = choices[d].has(input.value);
    label.append(path.at(-1));
    label.title = input.value;
    input.onchange = () => {
        if (input.checked) choices[d].add(input.value);
        else choices[d].delete(input.value);
        update();
    };
}

function group(parent, d, path, open) {
    const row = add(parent, "div", "", "row");
    const toggle = add(row, "button");
    const key = d + path.join("/");
    select(row, d, path);
    const content = add(parent, "div");
    function reveal(on) {
        toggle.textContent = on ? "▾" : "▸";
        toggle.setAttribute("aria-label", (on ? "Collapse " : "Expand ") + path.at(-1));
        toggle.setAttribute("aria-expanded", on);
        content.hidden = !on;
    }
    reveal(open || expanded.has(key));
    toggle.onclick = () => {
        if (content.hidden) expanded.add(key);
        else expanded.delete(key);
        reveal(content.hidden);
    };
    return content;
}

function render() {
    const query = el("query").value.trim().toLowerCase();
    el("expand").textContent = query ? "Collapse all" : "Expand all";
    const root = el("tree");
    root.replaceChildren();
    dimensions.forEach((key, d) => {
        const families = vocabulary[key];
        const button = el(d ? "activities" : "areas");
        button.textContent = headings[d] + " · " + families.length;
        button.setAttribute("aria-pressed", !query && tab === d);
        if (!query && tab !== d) return;
        const container = add(root, "div", "", d ? "activity" : "");
        if (query) add(container, "h3", headings[d]);
        let matches = 0;
        for (const family of families) {
            const branches = family.branches.map(({ label, terms }) => ({
                label,
                terms: terms.filter(t => [family.title, label, t].join(" ").toLowerCase().includes(query))
            })).filter(b => b.terms.length);
            if (!branches.length) continue;
            matches++;
            const body = group(add(container, "div", "", "family"), d, [family.title], !!query);
            for (const branch of branches) {
                const path = [family.title, branch.label];
                const terms = group(add(body, "div", "", "branch"), d, path, !!query);
                terms.className = "terms";
                for (const term of branch.terms) select(terms, d, [...path, term]);
            }
        }
        if (!matches) add(container, "p", "No matching categories.");
        if (!query || "other".includes(query)) select(add(container, "div", "", "family"), d, ["Other"]);
    });
}

function update() {
    el("status").textContent = "";
    const panel = el("selection");
    panel.replaceChildren();
    const fields = [];
    choices.forEach((set, d) => {
        const box = add(panel, "div", "", d ? "activity" : "");
        add(box, "h3", headings[d] + " · " + set.size);
        if (!set.size) add(box, "p", "Unclassified");
        for (const path of set) {
            const remove = add(box, "button", path.split(" / ").at(-1) + " ×");
            remove.title = path;
            remove.setAttribute("aria-label", "Remove " + path);
            remove.onclick = () => {
                set.delete(path);
                update();
            };
        }
        fields.push(dimensions[d] + (set.size ? ":" : ": []"));
        for (const path of set) fields.push("  - " + JSON.stringify(path));
    });
    el("fields").textContent = fields.join("\n");
    el("clear").disabled = el("copy").disabled = !choices.some(set => set.size);
    for (const input of document.querySelectorAll("#tree input")) {
        input.checked = choices[input.dataset.dimension].has(input.value);
    }
}

function clearLabels() {
    choices.forEach(set => set.clear());
    update();
}

el("example").onchange = event => {
    const index = event.target.selectedIndex;
    el("message").value = index ? examples[index] : draft;
    clearLabels();
};
el("message").oninput = event => {
    draft = event.target.value;
    el("example").selectedIndex = 0;
};
el("clear").onclick = clearLabels;
el("query").oninput = render;
["areas", "activities"].forEach((id, d) => {
    el(id).onclick = () => {
        tab = d;
        el("query").value = "";
        render();
    };
});
el("expand").onclick = () => {
    const open = el("expand").textContent === "Expand all";
    document.querySelectorAll('#tree button[aria-expanded="' + !open + '"]').forEach(b => b.click());
    el("expand").textContent = open ? "Collapse all" : "Expand all";
};
el("copy").onclick = async () => {
    try {
        await navigator.clipboard.writeText(el("fields").textContent);
        el("status").textContent = "Fields copied.";
    } catch {
        const range = document.createRange();
        range.selectNodeContents(el("fields"));
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        el("status").textContent = "Fields selected. Use your browser’s Copy command.";
    }
};
render();
update();
