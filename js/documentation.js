import { searchKey } from "./ui/documentSearch.js";
import { open, close } from "./welcomeGuides.js";
import { contributorId, guideCredits } from "./ui/guideVoices.js";
import { documentPassages, workItemOrigin } from "./ui/documentPassages.js";

const find = selector => document.querySelector(selector);
const list = find("#documents");
const area = find("#area");
const search = find("#search");
const player = find("#welcome-guides");
const play = find("#play");
const article = find("article");
const feedback = find("#feedback");
const catalogue = new Map();
let current, request;

function collection(path) {
    if (path.startsWith("a2/")) return "A2 · Historical";
    if (/^(lib\/|LICENSE|docs\/licenses)/.test(path)) return "Licences";
    if (path.startsWith("poc/")) return "Proofs of concept";
    if (path.startsWith("docs/development/team/")) return "Team & correspondence";
    const folder = path.match(/^docs\/([^/]+)\//)?.[1];
    return folder ? folder[0].toUpperCase() + folder.slice(1) : "Project & architecture";
}

function filter() {
    const terms = searchKey(search.value).trim().split(/\s+/);
    let count = 0;
    for (const doc of catalogue.values()) {
        doc.row.hidden = Boolean(area.value && doc.group !== area.value) ||
            !terms.every(term => doc.key.includes(term));
        if (!doc.row.hidden) count++;
    }
    find("#count").textContent = count ? `${count} of ${catalogue.size} documents` : "No matches. Try another title, path or collection.";
}

// Leave the original code readable until the local renderer succeeds.
function renderDiagrams() {
    article.querySelectorAll("pre > code.language-mermaid").forEach((code, index) => {
        const source = code.parentElement;
        const frame = document.createElement("iframe");
        frame.title = "Diagram " + (index + 1);
        frame.setAttribute("sandbox", "allow-scripts");
        frame.src = "./diagram.html";
        frame.height = "0";
        frame.addEventListener("load", () => {
            if (!frame.isConnected) return;
            const { port1, port2 } = new MessageChannel();
            port1.onmessage = ({ data: height }) => {
                port1.close();
                if (!frame.isConnected) return;
                if (!Number.isSafeInteger(height) || height <= 20) {
                    frame.remove();
                    return;
                }
                frame.height = String(height);
                const details = document.createElement("details");
                const summary = document.createElement("summary");
                summary.textContent = "Mermaid source";
                source.replaceWith(details);
                details.append(summary, source);
            };
            // A sandbox without allow-same-origin has an opaque origin.
            frame.contentWindow.postMessage(code.textContent, "*", [port2]);
        }, { once: true });
        source.before(frame);
    });
}

function render(doc, raw, url) {
    article.classList.toggle("plain", !doc.path.endsWith(".md"));
    if (article.classList.contains("plain")) {
        article.textContent = raw;
    } else {
        const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
        const fragment = DOMPurify.sanitize(marked.parse(body), {
            RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true },
            FORBID_TAGS: ["style", "form", "button", "input", "select", "textarea", "video", "audio"],
            FORBID_ATTR: ["style", "srcset", "id", "name", "hidden", "autofocus"]
        });
        for (const image of fragment.querySelectorAll("img[src]")) {
            const target = new URL(image.getAttribute("src"), url);
            if (target.origin !== location.origin) {
                image.replaceWith(image.alt);
                continue;
            }
            image.src = target.href;
            const portrait = target.pathname.match(/\/docs\/development\/team\/([\w-]+)\/\1\.png$/);
            const id = contributorId(portrait?.[1]);
            if (id) image.dataset.contributor = id;
        }
        for (const link of fragment.querySelectorAll("a[href]")) {
            const target = new URL(link.getAttribute("href"), url);
            if (!/^https?:$/.test(target.protocol)) { link.removeAttribute("href"); continue; }
            const relative = target.pathname.slice(new URL(".", location.href).pathname.length);
            const linked = target.href.startsWith(new URL(".", location.href).href)
                && catalogue.get(decodeURIComponent(relative));
            link.href = linked ? linked.href + target.hash : target.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
        }
        // Give document headings their own namespace, separate from the controls.
        const used = new Set();
        for (const heading of fragment.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
            const slug = heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-");
            let id = slug;
            for (let n = 1; used.has(id); n++) id = slug + "-" + n;
            used.add(id);
            heading.id = "section-" + id;
        }
        article.replaceChildren(fragment);
    }
    const parts = documentPassages(article, doc.title, workItemOrigin(doc.path, raw));
    renderDiagrams();
    const credits = guideCredits(raw);
    // A personal notebook identifies its author even when it only names a
    // narrator. The folder holding correspondence does not imply authorship.
    const notebook = doc.path.match(/^docs\/development\/team\/(iris|rowan|paul)\/\1\.md$/)?.[1];
    if (notebook) {
        credits.author ??= notebook[0].toUpperCase() + notebook.slice(1);
        credits.narrator ??= notebook;
    }
    play.textContent = doc.title;
    play.onclick = () => open({ button: play, parts, ...credits, confirmOnline: true });
    player.hidden = false;
    feedback.textContent = doc.group + " · " + parts.length + (parts.length === 1 ? " passage" : " passages");
}

async function select(doc, listen, navigate = true) {
    request?.abort();
    const operation = request = new AbortController();
    close();
    current?.row.classList.remove("current");
    current = doc;
    doc.row.classList.add("current");
    if (navigate) history.replaceState(null, "", doc.href);
    player.hidden = true;
    article.replaceChildren();
    feedback.textContent = "Opening " + doc.path;
    try {
        const url = new URL(doc.path, location.href);
        const response = await fetch(url, { signal: operation.signal });
        if (!response.ok) throw new Error();
        const text = await response.text();
        if (operation.signal.aborted) return;
        render(doc, text, url);
        if (listen) play.click();
        if (!navigate && location.hash) {
            document.getElementById("section-" + decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
        }
        if (navigate) {
            play.focus({ preventScroll: true });
            player.scrollIntoView({ block: "nearest" });
        }
    } catch {
        if (!operation.signal.aborted) feedback.textContent = "Could not open " + doc.path + ". Check the file and refresh the catalogue.";
    }
}

function add(doc) {
    doc.group = collection(doc.path);
    doc.key = searchKey(doc.title + " " + doc.path);
    doc.href = "?document=" + encodeURIComponent(doc.path);
    const row = doc.row = document.createElement("li");
    const button = document.createElement("button");
    button.className = "button";

    button.title = "Play " + doc.title + " · " + doc.path;
    button.setAttribute("aria-label", button.title);
    button.onclick = () => select(doc, true);
    const link = document.createElement("a");
    link.href = doc.href;
    link.textContent = (doc.path.startsWith("a2/") ? "A2 · " : "") + doc.title;
    const path = document.createElement("small");
    path.textContent = doc.path;
    link.append(path);
    link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(doc, false);
    };
    row.append(button, link);
    list.append(row);
    catalogue.set(doc.path, doc);
}

try {
    const response = await fetch("./documentation.json", { cache: "no-cache" });
    if (!response.ok) throw new Error();
    const docs = await response.json();
    docs.sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true })).forEach(add);
    for (const group of [...new Set(docs.map(d => d.group))].sort()) area.add(new Option(group, group));
    search.oninput = area.onchange = filter;
    filter();
    const path = new URLSearchParams(location.search).get("document") || "docs/reference/project-purpose.md";
    if (catalogue.has(path)) select(catalogue.get(path), false, false);
    else feedback.textContent = "This document is no longer listed. Choose another from the catalogue.";
} catch {
    find("#count").textContent = "Catalogue unavailable. Serve the repository root with Live Server and reload.";
}
