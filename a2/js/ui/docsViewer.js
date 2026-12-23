const MANIFEST_URL = "./docs/manifest.json";
const MERMAID_SCRIPT_URL = "./lib/mermaid/mermaid.min.js";
const LOCAL_DOCS_ORIGIN = "https://docs.local";

export function isSafeDocumentPath(file, format = "markdown") {
    if (typeof file !== "string" || file.includes("\\") || file.startsWith("/")) {
        return false;
    }

    const parts = file.split("/");
    if (parts.some(part => !part || part === ".." || part === ".")) {
        return false;
    }

    if (format === "text") {
        // Plain-text documents are limited to text/license files, plus the
        // repository's conventional root-level LICENSE file.
        return file === "LICENSE" || /\.txt$/i.test(file);
    }

    if (format !== "markdown") return false;
    return file === "README.md" || /\.md$/i.test(file);
}

function slugify(value) {
    return String(value)
        .toLowerCase()
        .trim()
        .replace(/[`']/g, "")
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
}

function createHeadingId(text, used) {
    const base = slugify(text) || "section";
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


export function renderPlainText(text) {
    return {
        html: `<pre class="docs-plain-text">${escapeHtml(text)}</pre>`,
        headings: []
    };
}

function encodeProjectPath(path) {
    return path.split("/").map(segment => encodeURIComponent(segment)).join("/");
}

function plainTextForSearchSnippet(markdown) {
    return String(markdown ?? "")
        .replace(/```[^\n]*\n?/g, "\n")
        .replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1")
        .replace(/<[^>]*>/g, " ")
        .replace(/^\s{0,3}#{1,6}\s+/gm, "")
        .replace(/^\s*>\s?/gm, "")
        .replace(/(`{1,3}|\*{1,3}|_{1,3}|~~)/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Search one document source using a literal, case-insensitive query.
 * The returned snippet is plain text so it can be inserted safely with textContent.
 */
export function findMarkdownMatches(markdown, query, contextLength = 90) {
    const source = String(markdown ?? "");
    const needle = String(query ?? "").trim();
    if (!needle) return { matchCount: 0, firstIndex: -1, snippet: "" };

    const lowerSource = source.toLocaleLowerCase();
    const lowerNeedle = needle.toLocaleLowerCase();
    let matchCount = 0;
    let firstIndex = -1;
    let offset = 0;

    while (offset <= lowerSource.length - lowerNeedle.length) {
        const index = lowerSource.indexOf(lowerNeedle, offset);
        if (index < 0) break;
        if (firstIndex < 0) firstIndex = index;
        matchCount += 1;
        offset = index + Math.max(1, lowerNeedle.length);
    }

    const plain = plainTextForSearchSnippet(source);
    const plainIndex = plain.toLocaleLowerCase().indexOf(lowerNeedle);
    const snippetIndex = plainIndex >= 0 ? plainIndex : 0;
    const start = Math.max(0, snippetIndex - contextLength);
    const end = Math.min(plain.length, snippetIndex + needle.length + contextLength);
    let snippet = plain.slice(start, end);
    if (start > 0) snippet = `…${snippet}`;
    if (end < plain.length) snippet = `${snippet}…`;

    return { matchCount, firstIndex, snippet };
}

/**
 * Resolve a local destination relative to its source document.
 * Registered documents of any supported format open inside Docs; other local
 * files are served relative to the project root. External HTTP(S) links remain external.
 */
export function resolveMarkdownDestination(href, sourceFile, documentByPath) {
    if (typeof href !== "string" || !href.trim()) return { kind: "invalid" };

    const trimmed = href.trim();
    if (trimmed.startsWith("#")) {
        let anchor;
        try { anchor = decodeURIComponent(trimmed.slice(1)); }
        catch { anchor = trimmed.slice(1); }
        return { kind: "anchor", anchor };
    }

    let url;
    try {
        url = new URL(trimmed, `${LOCAL_DOCS_ORIGIN}/${sourceFile}`);
    } catch {
        return { kind: "invalid" };
    }

    if (url.origin !== LOCAL_DOCS_ORIGIN) {
        if (["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) {
            return { kind: "external", href: url.href };
        }
        return { kind: "invalid" };
    }

    let path;
    try { path = decodeURIComponent(url.pathname.replace(/^\//, "")); }
    catch { return { kind: "invalid" }; }

    if (!path || path.includes("\\") || path.includes("\0") ||
        path.split("/").some(part => part === ".." || part === ".")) {
        return { kind: "invalid" };
    }

    const fragment = (() => {
        try { return decodeURIComponent(url.hash.slice(1)); }
        catch { return url.hash.slice(1); }
    })();

    const registeredDocument = documentByPath.get(path);
    if (registeredDocument) {
        return {
            kind: "document",
            documentId: registeredDocument.id,
            path,
            fragment
        };
    }

    if (path.toLowerCase().endsWith(".md")) {
        return { kind: "unlisted-document", path, fragment };
    }

    const suffix = `${url.search}${url.hash}`;
    return {
        kind: "asset",
        path,
        href: `./${encodeProjectPath(path)}${suffix}`
    };
}

export function renderMarkdown(markdown, options = {}) {
    const sourceFile = options.sourceFile ?? "README.md";
    const documentByPath = options.documentByPath ?? new Map();
    const tokens = window.marked.lexer(markdown);
    const used = new Map();
    const headings = [];

    for (const token of tokens) {
        if (token.type === "heading") {
            const id = createHeadingId(token.text, used);
            token._docsHeadingId = id;
            headings.push({ level: token.depth, text: token.text, id });
        }
    }

    const renderer = new window.marked.Renderer();
    const defaultCodeRenderer = renderer.code.bind(renderer);
    const defaultImageRenderer = renderer.image.bind(renderer);
    let headingIndex = 0;

    renderer.heading = token => {
        const text = token.text ?? "";
        const level = token.depth ?? 2;
        const id = headings[headingIndex++]?.id ?? slugify(text);
        const safeText = window.DOMPurify.sanitize(window.marked.parseInline(text));
        return `<h${level} id="${escapeHtml(id)}">${safeText}</h${level}>\n`;
    };

    renderer.link = function (token) {
        const label = this.parser.parseInline(token.tokens ?? []);
        const resolved = resolveMarkdownDestination(token.href, sourceFile, documentByPath);
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";

        if (resolved.kind === "document") {
            const fragment = resolved.fragment
                ? ` data-doc-anchor="${escapeHtml(resolved.fragment)}"`
                : "";
            return `<a href="#docs-document-${escapeHtml(resolved.documentId)}" data-doc-id="${escapeHtml(resolved.documentId)}"${fragment}${title}>${label}</a>`;
        }

        if (resolved.kind === "anchor") {
            return `<a href="#${escapeHtml(resolved.anchor)}" data-doc-anchor="${escapeHtml(resolved.anchor)}" data-doc-current-anchor="true"${title}>${label}</a>`;
        }

        if (resolved.kind === "external") {
            return `<a href="${escapeHtml(resolved.href)}" target="_blank" rel="noopener noreferrer"${title}>${label}</a>`;
        }

        if (resolved.kind === "asset") {
            return `<a href="${escapeHtml(resolved.href)}" target="_blank" rel="noopener noreferrer"${title}>${label}</a>`;
        }

        if (resolved.kind === "unlisted-document") {
            return `<span class="docs-unlisted-link" title="This document is not registered in docs/manifest.json">${label}</span>`;
        }

        return `<span class="docs-invalid-link" title="This link could not be resolved">${label}</span>`;
    };

    renderer.image = function (token) {
        const resolved = resolveMarkdownDestination(token.href, sourceFile, documentByPath);
        if (resolved.kind === "external" && /^https?:/i.test(resolved.href)) {
            return defaultImageRenderer.call(this, { ...token, href: resolved.href });
        }
        if (resolved.kind === "asset") {
            return defaultImageRenderer.call(this, { ...token, href: resolved.href });
        }
        return `<span class="docs-invalid-image" title="Image path could not be resolved">${escapeHtml(token.text || "Image unavailable")}</span>`;
    };

    renderer.code = token => {
        const language = (token.lang ?? "").trim().split(/[\s,]+/)[0].toLowerCase();
        if (language === "mermaid") {
            return `<div class="mermaid docs-mermaid">${escapeHtml(token.text)}</div>\n`;
        }
        return defaultCodeRenderer(token);
    };

    const html = window.marked.parse(markdown, { renderer });
    return {
        html: window.DOMPurify.sanitize(html),
        headings
    };
}

export function installDocsViewer(elements, options = {}) {
    const fetchImpl = options.fetch ?? globalThis.fetch?.bind(globalThis);
    const documentRef = options.document ?? globalThis.document;
    const windowRef = options.window ?? globalThis.window;
    let documents = [];
    let documentById = new Map();
    let documentByPath = new Map();
    let selectedDocumentId = null;
    let mermaidLoadPromise = null;
    let mermaidConfigured = false;
    let searchSequence = 0;
    const documentTextCache = new Map();

    const setStatus = message => {
        if (elements.status) elements.status.textContent = message;
    };

    async function loadDocumentText(item) {
        if (documentTextCache.has(item.file)) return documentTextCache.get(item.file);
        const response = await fetchImpl(`./${encodeProjectPath(item.file)}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const sourceText = await response.text();
        documentTextCache.set(item.file, sourceText);
        return sourceText;
    }

    function appendHighlightedText(container, text, query) {
        const source = String(text ?? "");
        const needle = String(query ?? "").trim();
        if (!needle) {
            container.textContent = source;
            return;
        }

        const lowerSource = source.toLocaleLowerCase();
        const lowerNeedle = needle.toLocaleLowerCase();
        let offset = 0;
        let index = lowerSource.indexOf(lowerNeedle, offset);
        while (index >= 0) {
            container.append(documentRef.createTextNode(source.slice(offset, index)));
            const mark = documentRef.createElement("mark");
            mark.className = "docs-search-snippet-hit";
            mark.textContent = source.slice(index, index + needle.length);
            container.append(mark);
            offset = index + needle.length;
            index = lowerSource.indexOf(lowerNeedle, offset);
        }
        container.append(documentRef.createTextNode(source.slice(offset)));
    }

    function renderSearchResults(query, results, failedCount, sequence) {
        if (sequence !== searchSequence) return;
        elements.navigation.replaceChildren();

        const totalMatches = results.reduce((sum, result) => sum + result.matchCount, 0);
        const contentDocumentCount = results.filter(result => result.matchCount > 0).length;
        const metadataOnlyCount = results.length - contentDocumentCount;
        if (elements.searchStatus) {
            if (totalMatches) {
                elements.searchStatus.textContent = `Found ${totalMatches} text match(es) in ${contentDocumentCount} document(s). Select a result to open and highlight matches.`;
            } else if (metadataOnlyCount) {
                elements.searchStatus.textContent = `No content matches. Showing ${metadataOnlyCount} title or document-info match(es).`;
            } else {
                elements.searchStatus.textContent = `No content matches found for “${query}”.`;
            }
            if (failedCount) elements.searchStatus.textContent += ` ${failedCount} document(s) could not be searched.`;
        }

        if (!results.length) {
            const empty = documentRef.createElement("p");
            empty.className = "docs-empty-state";
            empty.textContent = `No matches found for “${query}”.`;
            elements.navigation.append(empty);
            return;
        }

        const heading = documentRef.createElement("h3");
        heading.className = "docs-nav-group";
        heading.textContent = "SEARCH RESULTS";
        elements.navigation.append(heading);

        for (const result of results) {
            const button = documentRef.createElement("button");
            button.type = "button";
            button.className = "docs-search-result";
            button.dataset.documentId = result.document.id;
            button.setAttribute("aria-current", String(result.document.id === selectedDocumentId));

            const title = documentRef.createElement("span");
            title.className = "docs-search-result-title";
            title.textContent = result.document.title;

            const meta = documentRef.createElement("span");
            meta.className = "docs-search-result-meta";
            meta.textContent = result.matchCount
                ? `${result.matchCount} match(es) · ${result.document.group}`
                : `Title or document information · ${result.document.group}`;

            const snippet = documentRef.createElement("span");
            snippet.className = "docs-search-result-snippet";
            appendHighlightedText(snippet, result.snippet || result.document.file, query);

            button.append(title, meta, snippet);
            button.addEventListener("click", () => openDocument(result.document.id, "", query));
            elements.navigation.append(button);
        }
    }

    async function searchDocuments(query) {
        const sequence = ++searchSequence;
        elements.navigation.replaceChildren();
        if (elements.searchStatus) elements.searchStatus.textContent = "Searching document contents…";
        const settled = await Promise.all(documents.map(async document => {
            try {
                const markdown = await loadDocumentText(document);
                const found = findMarkdownMatches(markdown, query);
                const metadata = `${document.title} ${document.group} ${document.file}`.toLocaleLowerCase();
                const metadataMatch = metadata.includes(query.toLocaleLowerCase());
                if (!found.matchCount && !metadataMatch) return null;
                return {
                    document,
                    matchCount: found.matchCount,
                    snippet: found.matchCount ? found.snippet : document.file
                };
            } catch {
                return { failed: true };
            }
        }));
        if (sequence !== searchSequence) return;
        const failedCount = settled.filter(result => result?.failed).length;
        const results = settled.filter(result => result && !result.failed);
        renderSearchResults(query, results, failedCount, sequence);
    }

    function renderNavigation() {
        const query = elements.search?.value?.trim() ?? "";
        if (query) {
            void searchDocuments(query);
            return;
        }

        searchSequence += 1;
        if (elements.searchStatus) elements.searchStatus.textContent = "";
        elements.navigation.replaceChildren();
        const visibleDocuments = documents.filter(document => document.navigation !== false);
        const groups = new Map();
        for (const item of visibleDocuments) {
            if (!groups.has(item.group)) groups.set(item.group, []);
            groups.get(item.group).push(item);
        }
        for (const [group, items] of groups) {
            const heading = documentRef.createElement("h3");
            heading.className = "docs-nav-group";
            heading.textContent = group;
            elements.navigation.append(heading);
            for (const item of items) {
                const button = documentRef.createElement("button");
                button.type = "button";
                button.className = "docs-nav-item";
                button.textContent = item.title;
                button.dataset.documentId = item.id;
                button.setAttribute("aria-current", String(item.id === selectedDocumentId));
                button.addEventListener("click", () => openDocument(item.id));
                elements.navigation.append(button);
            }
        }
        if (!visibleDocuments.length) {
            const empty = documentRef.createElement("p");
            empty.className = "docs-empty-state";
            empty.textContent = "No documents are available in the navigation.";
            elements.navigation.append(empty);
        }
    }

    function highlightArticleMatches(query) {
        const needle = String(query ?? "").trim();
        if (!needle) return 0;

        const nodeFilter = windowRef.NodeFilter?.SHOW_TEXT ?? 4;
        const walker = documentRef.createTreeWalker(elements.article, nodeFilter);
        const textNodes = [];
        let current;
        while ((current = walker.nextNode())) {
            const parent = current.parentElement;
            if (!parent || parent.closest?.("script, style, mark, .docs-mermaid svg")) continue;
            if (current.nodeValue.toLocaleLowerCase().includes(needle.toLocaleLowerCase())) {
                textNodes.push(current);
            }
        }

        let total = 0;
        for (const textNode of textNodes) {
            const source = textNode.nodeValue;
            const lowerSource = source.toLocaleLowerCase();
            const lowerNeedle = needle.toLocaleLowerCase();
            const fragment = documentRef.createDocumentFragment();
            let offset = 0;
            let index = lowerSource.indexOf(lowerNeedle, offset);
            while (index >= 0) {
                fragment.append(documentRef.createTextNode(source.slice(offset, index)));
                const mark = documentRef.createElement("mark");
                mark.className = "docs-search-hit";
                mark.textContent = source.slice(index, index + needle.length);
                fragment.append(mark);
                total += 1;
                offset = index + needle.length;
                index = lowerSource.indexOf(lowerNeedle, offset);
            }
            fragment.append(documentRef.createTextNode(source.slice(offset)));
            textNode.parentNode.replaceChild(fragment, textNode);
        }

        const first = elements.article.querySelector("mark.docs-search-hit");
        if (first) {
            const articleRect = elements.article.getBoundingClientRect();
            const targetRect = first.getBoundingClientRect();
            elements.article.scrollTo({
                top: elements.article.scrollTop + targetRect.top - articleRect.top - 24,
                behavior: "auto"
            });
        }
        return total;
    }

    function renderContents(headings) {
        elements.toc.replaceChildren();
        const visible = headings.filter(item => item.level <= 3);
        if (!visible.length) {
            elements.toc.hidden = true;
            return;
        }
        elements.toc.hidden = false;
        const title = documentRef.createElement("div");
        title.className = "docs-toc-title";
        title.textContent = "ON THIS PAGE";
        elements.toc.append(title);
        for (const item of visible) {
            const link = documentRef.createElement("a");
            link.href = `#${item.id}`;
            link.textContent = item.text;
            link.className = `docs-toc-link docs-toc-level-${item.level}`;
            link.addEventListener("click", event => {
                event.preventDefault();
                scrollToAnchor(item.id);
            });
            elements.toc.append(link);
        }
    }

    function scrollToAnchor(anchor) {
        if (!anchor) return false;
        const target = Array.from(elements.article.querySelectorAll("[id]"))
            .find(node => node.id === anchor);
        if (!target) return false;
        const articleRect = elements.article.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        elements.article.scrollTo({
            top: elements.article.scrollTop + targetRect.top - articleRect.top - 8,
            behavior: "auto"
        });
        return true;
    }

    function ensureMermaid() {
        if (windowRef.mermaid) return Promise.resolve(windowRef.mermaid);
        if (mermaidLoadPromise) return mermaidLoadPromise;
        mermaidLoadPromise = new Promise((resolve, reject) => {
            const script = documentRef.createElement("script");
            script.src = options.mermaidScriptUrl ?? MERMAID_SCRIPT_URL;
            script.async = true;
            script.onload = () => windowRef.mermaid
                ? resolve(windowRef.mermaid)
                : reject(new Error("Mermaid loaded but did not expose its browser API."));
            script.onerror = () => reject(new Error("Could not load the local Mermaid library."));
            documentRef.head.append(script);
        });
        return mermaidLoadPromise;
    }

    async function renderMermaidDiagrams() {
        const nodes = Array.from(elements.article.querySelectorAll(".docs-mermaid"));
        if (!nodes.length) return;

        try {
            const mermaid = await ensureMermaid();
            if (!mermaidConfigured) {
                mermaid.initialize({
                    startOnLoad: false,
                    securityLevel: "strict",
                    theme: "dark",
                    flowchart: {
                        htmlLabels: true,
                        useMaxWidth: true
                    }
                });
                mermaidConfigured = true;
            }

            for (const node of nodes) {
                const source = node.textContent;
                try {
                    await mermaid.run({ nodes: [node] });
                    node.classList.add("docs-mermaid-rendered");
                } catch (error) {
                    node.classList.add("docs-mermaid-error");
                    node.textContent = source;
                    const message = documentRef.createElement("div");
                    message.className = "docs-render-error";
                    message.textContent = `Diagram could not be rendered: ${error.message}`;
                    node.after(message);
                }
            }
        } catch (error) {
            for (const node of nodes) {
                node.classList.add("docs-mermaid-error");
                const message = documentRef.createElement("div");
                message.className = "docs-render-error";
                message.textContent = `${error.message} Mermaid source is shown below.`;
                node.before(message);
            }
        }
    }

    async function openDocument(id, anchor = "", highlightQuery = "") {
        const item = documentById.get(id);
        if (!item) return;
        selectedDocumentId = id;
        renderNavigation();
        elements.title.textContent = item.title;
        elements.path.textContent = item.file;
        elements.article.innerHTML = "<p class=\"docs-loading\">Loading document…</p>";
        elements.toc.replaceChildren();
        try {
            const sourceText = await loadDocumentText(item);
            const rendered = item.format === "text"
                ? renderPlainText(sourceText)
                : renderMarkdown(sourceText, {
                    sourceFile: item.file,
                    documentByPath
                });
            elements.article.innerHTML = rendered.html;
            renderContents(rendered.headings);
            await renderMermaidDiagrams();
            elements.article.scrollTop = 0;
            if (highlightQuery) highlightArticleMatches(highlightQuery);
            if (anchor) scrollToAnchor(anchor);
            setStatus("");
        } catch (error) {
            elements.article.textContent = `Could not load ${item.file}: ${error.message}`;
            setStatus("Document could not be loaded.");
        }
    }

    async function handleArticleClick(event) {
        const link = event.target.closest?.("a[data-doc-id], a[data-doc-anchor]");
        if (!link || !elements.article.contains(link)) return;
        event.preventDefault();
        const targetId = link.dataset.docId;
        const anchor = link.dataset.docAnchor ?? "";
        if (targetId) {
            await openDocument(targetId, anchor);
        } else {
            scrollToAnchor(anchor);
        }
    }

    async function initialise() {
        if (!fetchImpl) {
            setStatus("Document loading is not available in this browser.");
            return;
        }
        if (!windowRef.marked || !windowRef.DOMPurify) {
            setStatus("Markdown libraries are missing. Check the local lib directory.");
            return;
        }
        try {
            const response = await fetchImpl(MANIFEST_URL);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const manifest = await response.json();
            if (manifest?.version !== 1 || !Array.isArray(manifest.documents)) {
                throw new Error("Unsupported or malformed document manifest.");
            }

            const ids = new Set();
            const paths = new Set();
            documents = manifest.documents.filter(item => {
                if (!item || typeof item.id !== "string" || !item.id ||
                    typeof item.title !== "string" || typeof item.group !== "string" ||
                    !isSafeDocumentPath(item.file, item.format ?? "markdown") ||
                    ids.has(item.id) || paths.has(item.file)) {
                    return false;
                }
                ids.add(item.id);
                paths.add(item.file);
                return true;
            }).sort((a, b) => a.group.localeCompare(b.group) ||
                (Number(a.order) || 0) - (Number(b.order) || 0) ||
                a.title.localeCompare(b.title));

            documentById = new Map(documents.map(item => [item.id, item]));
            documentByPath = new Map(documents.map(item => [item.file, item]));
            renderNavigation();
            if (!documents.length) throw new Error("The manifest contains no valid documents.");
            const firstNavigable = documents.find(item => item.navigation !== false) ?? documents[0];
            await openDocument(firstNavigable.id);
        } catch (error) {
            elements.article.textContent = `Could not load documentation: ${error.message}`;
            setStatus("Documentation initialisation failed.");
        }
    }

    elements.search?.addEventListener("input", renderNavigation);
    elements.article.addEventListener("click", handleArticleClick);
    initialise();

    return {
        openDocument,
        reload: initialise,
        getDocuments: () => [...documents],
        searchDocuments
    };
}
