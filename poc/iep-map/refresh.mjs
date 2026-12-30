import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import "../../lib/marked/marked.umd.js";
import { documentPassages, workItemOrigin } from "../../js/ui/documentPassages.js";
import { guideCredits } from "../../js/ui/guideVoices.js";
import { readGuide } from "../../js/ui/listening.js";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = join(here, "../../docs/development/team");
const dirs = p =>
    readdirSync(p, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name);
const members = dirs(root).sort(),
    items = [],
    warnings = [];
for (const owner of members) {
    const folders = dirs(join(root, owner));
    for (const folder of [
        "working",
        "completed",
        ...members.filter(m => m !== owner).flatMap(m => ["from-" + m, "to-" + m])
    ]) {
        const path = owner + "/" + folder;
        if (!folders.includes(folder)) {
            warnings.push("Unknown: " + path);
            continue;
        }
        for (const file of readdirSync(join(root, path)).filter(f => /^WorkItem-\d+\.md$/i.test(f))) {
            const raw = readFileSync(join(root, path, file), "utf8");
            const field = k =>
                raw
                    .split(/^---\s*$/m)[1]
                    ?.match(new RegExp("^" + k + ":\\s*(.+)$", "m"))?.[1]
                    .trim()
                    .replace(/["']/g, "");
            const author = field("createdBy"),
                num = field("backlogItemNumber"),
                h = field("handoff");
            if (!author || !num || !h) throw Error("Check identity in " + path + "/" + file);
            const id = author.toUpperCase() + "-" + num;
            const [from, to] = folder.startsWith("to-")
                ? [owner, folder.slice(3)]
                : folder.startsWith("from-")
                  ? [folder.slice(5), owner]
                  : [owner, owner];
            const key = JSON.stringify([id, h, from, to]);
            let item = items.find(i => i.key === key);
            if (!item) {
                item = {
                    raw,
                    payload: field("payloadFolder"),
                    key,
                    id,
                    h,
                    from,
                    to,
                    title: raw.match(/^# (.+)$/m)?.[1] || id,
                    paths: []
                };
                items.push(item);
            }
            if (item.raw !== raw) throw Error("Conflicting message copies: " + id);
            item.paths.push(path + "/" + file);
            if (folder.startsWith("to-")) item.sent = true;
            if (folder.startsWith("from-")) item.received = true;
            item.state =
                from === to
                    ? folder
                    : item.sent && item.received
                      ? "verify"
                      : warnings.includes("Unknown: " + from + "/to-" + to) ||
                          warnings.includes("Unknown: " + to + "/from-" + from)
                        ? "unknown"
                        : item.sent
                          ? "receive"
                          : "promote";
        }
    }
}
for (const i of items)
    if (i.from !== i.to && warnings.some(w => [i.from + "/to-" + i.to, i.to + "/from-" + i.from].includes(w.slice(9))))
        i.state = "unknown";

// Give the shared passage reader text and structural cues without rendering HTML.
function prose(token) {
    if (token.type === "html" || token.type === "space") return "";
    if (token.type === "code")
        return token.lang === "mermaid" ? "Diagram in the document." : "Code or example in the document.";
    if (token.type === "table")
        return token.rows
            .map(row => row.map((cell, i) => prose(token.header[i]) + ". " + prose(cell) + ".").join(" "))
            .join(" ");
    if (token.items) return token.items.map(prose).join(" ");
    if (token.tokens) return token.tokens.map(prose).join(token.type === "list_item" ? " " : "");
    return token.text ?? " ";
}
for (const item of items) {
    const doc = { childNodes: [] };
    const body = item.raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
    for (const token of globalThis.marked.lexer(body)) {
        const textContent = prose(token);
        doc.childNodes.push(
            token.type === "heading"
                ? { tagName: "H" + token.depth, textContent, parentElement: doc }
                : { nodeType: 3, textContent }
        );
    }
    item.parts = documentPassages(doc, item.title, workItemOrigin("docs/development/team/" + item.paths[0], item.raw));
    item.credits = guideCredits(item.raw);
    delete item.raw;
}
// Classify the conversation once, independently of copies and handoffs.
const classifications = JSON.parse(readFileSync(join(here, "classifications.json"), "utf8"));
for (const item of items) {
    for (const key of ["areas", "activities"]) {
        const values = classifications[item.id]?.[key] ?? [];
        if (!Array.isArray(values) || values.some(v => typeof v !== "string" || !v.trim()))
            throw Error("Invalid " + key + " for " + item.id);
        item[key] = [...new Set(values.map(v => v.trim()))];
    }
}
const tour = readGuide(readFileSync(join(here, "tour.md"), "utf8"));
// Embed local portraits so the map can still travel as a single file.
const portraits = Object.create(null);
for (const member of members) {
    const folder = join(root, member);
    const file = member + ".png";
    if (readdirSync(folder, { withFileTypes: true }).some(d => d.isFile() && d.name === file)) {
        portraits[member] = "data:image/png;base64," + readFileSync(join(folder, file)).toString("base64");
    }
}
const data = { tour, members, portraits, items, warnings, date: new Date().toLocaleString("en-GB") };
// Inline the existing reader so the snapshot works directly from disk.
const source = file => readFileSync(join(here, "../..", file), "utf8");
const reader = ["js/ui/guideVoices.js", "js/ui/listening.js", "js/welcomeGuides.js"]
    .map(file =>
        source(file)
            .replace(/^import .*;$/gm, "")
            .replace(/^export function /gm, "function ")
    )
    .join("\n");
const scripts = [];
scripts.push('const narration=(()=>{\n"use strict";\n' + reader + "\nreturn {open,close,panel}\n})()");
const bundle = scripts
    .map(js => "<script>\n        " + indent(js, 8).replace(/<\/script/gi, "<\\/script") + "\n</script>")
    .join("\n");
// Align embedded blocks with their placeholders in the standalone page.
function indent(text, spaces) {
    return text
        .trimEnd()
        .split(/\r?\n/)
        .map((line, i) => (i && line ? " ".repeat(spaces) + line : line))
        .join("\n");
}
const html = readFileSync(join(here, "template.html"), "utf8")
    .replace("/*LISTEN*/", () => indent(source("css/listening.css"), 8))
    .replace("<!--READER-->", () => indent(bundle, 4))
    .replace("/*DATA*/", () => JSON.stringify(data).replaceAll("<", "\\u003c"));
writeFileSync(join(here, "index.html"), html);
console.log(
    members,
    items.map(i => i.id + " " + i.state),
    warnings
);
