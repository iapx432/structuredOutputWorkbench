// Only the IEP envelope has a continuing sequence of named contributions.
// A register, a payload, or a notebook is still an ordinary document.
export function workItemOrigin(path, markdown) {
    if (!/^docs\/development\/team\/[^/]+\/(?:working|completed|(?:from|to)-[^/]+)\/WorkItem-\d+\.md$/.test(path)) return;
    const header = markdown.replaceAll("\r", "").match(/^---\n([\s\S]*?)\n---\n/)?.[1];
    return header?.match(/^createdBy: *([\w-]+) *$/m)?.[1];
}

// Read the visible document in order. Structural cues stay audible even when
// the diagram or program itself needs to be inspected in the reader.
export function documentPassages(article, title, contributor) {
    const parts = [];
    let heading = title, words = [], pendingRoute = false;
    function flush() {
        // A forwarding heading can be the entire contribution.
        if (words.length || pendingRoute) {
            const part = { title: heading, text: words.join(" ") };
            if (contributor) part.contributor = contributor;
            parts.push(part);
            pendingRoute = false;
        }
        words = [];
    }
    function say(text) {
        const clean = text.trim().replace(/https?:\/\/\S+/g, "link");
        if (!clean) return;
        for (const word of clean.split(/\s+/)) {
            words.push(word);
            if ((words.length >= 115 && /[.!?][”’"]?$/.test(word)) || words.length >= 165) flush();
        }
    }
    function walk(node) {
        if (node.nodeType === 3 /* Text node */) return say(node.textContent);
        if (/^H[1-6]$/.test(node.tagName)) {
            flush();
            heading = node.textContent.trim() || title;
            if (contributor && node.parentElement === article && node.tagName === "H2") {
                const route = heading.match(/^([\w-]+) to [\w-]+ · Handoff [1-9]\d* · \S/);
                pendingRoute = Boolean(route);
                const name = route?.[1] ?? heading.match(/^(Iris|Rowan|Paul)\s+·\s+\S/i)?.[1];
                if (name) contributor = name;
            }
        } else if (node.tagName === "PRE") {
            say(node.querySelector(".language-mermaid") ? "Diagram in the document." : "Code or example in the document.");
        } else if (node.tagName === "IMG") {
            if (node.alt) say(node.alt + ".");
        } else if (node.tagName === "TABLE") {
            const headers = Array.from(node.querySelectorAll("thead th"), th => th.textContent.trim());
            for (const row of node.rows) {
                if (row.closest("thead")) continue;
                Array.from(row.cells).forEach((cell, i) => {
                    const value = cell.textContent.trim();
                    if (value) say((headers[i] ? headers[i] + ". " : "") + value + ".");
                });
            }
        } else {
            for (const child of node.childNodes) walk(child);
        }
    }
    walk(article);
    flush();
    return parts.length ? parts : [{ title, text: "No prose available. See the original document." }];
}
