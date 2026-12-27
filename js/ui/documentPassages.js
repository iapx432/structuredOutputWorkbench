// Read the visible document in order. Structural cues stay audible even when
// the diagram or program itself needs to be inspected in the reader.
export function documentPassages(article, title) {
    const parts = [];
    let heading = title, words = [];
    function flush() {
        if (words.length) parts.push({ title: heading, text: words.join(" ") });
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
        if (node.nodeType === Node.TEXT_NODE) return say(node.textContent);
        if (/^H[1-6]$/.test(node.tagName)) {
            flush();
            heading = node.textContent.trim() || title;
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
