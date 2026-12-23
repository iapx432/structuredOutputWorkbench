import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
    renderMarkdown,
    renderPlainText,
    isSafeDocumentPath,
    resolveMarkdownDestination,
    findMarkdownMatches
} from "../js/ui/docsViewer.js";

const require = createRequire(import.meta.url);
const marked = require("../lib/marked/marked.umd.js");
globalThis.window = {
    marked,
    DOMPurify: { sanitize: value => value }
};

const documents = new Map([
    ["docs/GraphReadModels.md", { id: "graph-read-models", file: "docs/GraphReadModels.md" }],
    ["docs/DesignNotes.md", { id: "design-notes", file: "docs/DesignNotes.md" }],
    ["docs/neo4j/README.md", { id: "neo4j-operations", file: "docs/neo4j/README.md" }],
    ["LICENSE", { id: "license-openmatrixproject", file: "LICENSE", format: "text" }]
]);

const relative = resolveMarkdownDestination(
    "GraphReadModels.md#grain",
    "docs/Workstreams.md",
    documents
);
assert.deepEqual(relative, {
    kind: "document",
    documentId: "graph-read-models",
    path: "docs/GraphReadModels.md",
    fragment: "grain"
});

const rootRelative = resolveMarkdownDestination(
    "docs/GraphReadModels.md",
    "README.md",
    documents
);
assert.equal(rootRelative.kind, "document");
assert.equal(rootRelative.documentId, "graph-read-models");

const registeredTextDocument = resolveMarkdownDestination(
    "../LICENSE",
    "docs/Workflow.md",
    documents
);
assert.deepEqual(registeredTextDocument, {
    kind: "document",
    documentId: "license-openmatrixproject",
    path: "LICENSE",
    fragment: ""
}, "a registered plain-text licence link should stay inside the Docs viewer");

const hiddenReference = resolveMarkdownDestination(
    "TemporalHandoff-C7-Test.md",
    "docs/Workstreams.md",
    new Map([["docs/TemporalHandoff-C7-Test.md", { id: "temporal-c7" }]])
);
assert.equal(hiddenReference.kind, "document");
assert.equal(hiddenReference.documentId, "temporal-c7");

assert.deepEqual(
    resolveMarkdownDestination("#human-judgement", "docs/DesignNotes.md", documents),
    { kind: "anchor", anchor: "human-judgement" }
);

const external = resolveMarkdownDestination(
    "https://example.com/reference",
    "docs/Workflow.md",
    documents
);
assert.equal(external.kind, "external");
assert.equal(external.href, "https://example.com/reference");

const asset = resolveMarkdownDestination(
    "03-verify-schema.cypher",
    "docs/neo4j/README.md",
    documents
);
assert.equal(asset.kind, "asset");
assert.equal(asset.href, "./docs/neo4j/03-verify-schema.cypher");

assert.equal(
    resolveMarkdownDestination("Missing.md", "docs/Workflow.md", documents).kind,
    "unlisted-document"
);
assert.equal(
    resolveMarkdownDestination("javascript:alert(1)", "docs/Workflow.md", documents).kind,
    "invalid"
);
assert.equal(
    resolveMarkdownDestination("../../../outside.md", "docs/Workflow.md", documents).kind,
    "unlisted-document"
);

const markdown = [
    "# Docs Test",
    "",
    "See [Graph Read Models](GraphReadModels.md#grain).",
    "",
    "[External](https://example.com/docs).",
    "",
    "```mermaid",
    "flowchart TD",
    "  A[Start] --> B[Finish]",
    "```",
    "",
    "```javascript",
    "const answer = 42;",
    "```"
].join("\n");

const rendered = renderMarkdown(markdown, {
    sourceFile: "docs/Workstreams.md",
    documentByPath: documents
});
assert.match(rendered.html, /<a href="#docs-document-graph-read-models" data-doc-id="graph-read-models" data-doc-anchor="grain">Graph Read Models<\/a>/);
assert.match(rendered.html, /target="_blank" rel="noopener noreferrer"/);
assert.match(rendered.html, /<div class="mermaid docs-mermaid">flowchart TD/);
assert.match(rendered.html, /<pre><code class="language-javascript">const answer = 42;/);
assert.equal(rendered.headings[0].id, "docs-test");

const plainLicense = "MIT License\nCopyright (c) Example <owner>\n";
const plainRendered = renderPlainText(plainLicense);
assert.match(plainRendered.html, /^<pre class="docs-plain-text">/);
assert.match(plainRendered.html, /&lt;owner&gt;/,
    "plain-text licence content must be escaped rather than interpreted as HTML");
assert.deepEqual(plainRendered.headings, [], "plain-text licences do not produce a heading outline");
assert.equal(isSafeDocumentPath("LICENSE", "text"), true);
assert.equal(isSafeDocumentPath("lib/marked/LICENSE.txt", "text"), true);
assert.equal(isSafeDocumentPath("../outside.txt", "text"), false);
assert.equal(isSafeDocumentPath("docs/Workflow.md", "markdown"), true);

const coreSearch = findMarkdownMatches(
    "Core questions exercise supported behaviour. Extended questions probe the core boundary. OUTLIER questions sit beyond it.",
    "core"
);
assert.equal(coreSearch.matchCount, 2, "search should find repeated terms case-insensitively in document content");
assert.ok(coreSearch.snippet.toLowerCase().includes("core"), "search results should provide a useful text snippet");
assert.equal(findMarkdownMatches("No matching word here", "core").matchCount, 0);
assert.equal(findMarkdownMatches("Core core CORE", "core").matchCount, 3);
assert.equal(findMarkdownMatches("Core content", "   ").matchCount, 0);

const imageMarkdown = "![Diagram](../assets/OMLogo-Large.webp)";
const imageRendered = renderMarkdown(imageMarkdown, {
    sourceFile: "docs/Workflow.md",
    documentByPath: documents
});
assert.match(imageRendered.html, /src="\.\/assets\/OMLogo-Large\.webp"/);

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(path.join(projectRoot, "docs/manifest.json"), "utf8"));
const indexHtml = readFileSync(path.join(projectRoot, "index.html"), "utf8");
const appSource = readFileSync(path.join(projectRoot, "js/app.js"), "utf8");
assert.match(indexHtml, /id="docs-search-status"/);
assert.match(indexHtml, /Search documents and contents/);
assert.match(appSource, /searchStatus: docsSearchStatus/);
const manifestByPath = new Map(manifest.documents.map(item => [item.file, item]));
const licenseEntries = manifest.documents.filter(item => item.group === "LICENSES");
assert.equal(licenseEntries.length, 4, "Docs manifest should expose four licence documents");
for (const file of [
    "lib/marked/LICENSE.txt",
    "lib/dompurify/LICENSE.txt",
    "lib/mermaid/LICENSE.txt",
    "LICENSE"
]) {
    assert.equal(manifestByPath.get(file)?.format, "text", `${file} should render as plain text`);
    assert.ok(readFileSync(path.join(projectRoot, file), "utf8").length > 0,
        `${file} should exist and contain its licence text`);
}
assert.equal(manifestByPath.get("lib/marked/LICENSE.txt")?.version, "18.4.1");
assert.equal(manifestByPath.get("lib/dompurify/LICENSE.txt")?.version, "3.5.1");
assert.equal(manifestByPath.get("lib/mermaid/LICENSE.txt")?.version, "10.9.3");
assert.equal(manifestByPath.get("LICENSE")?.version, null,
    "the project does not currently declare an application release version");
assert.equal(manifestByPath.get("LICENSE")?.title, "OpenMatrixProject [unversioned]",
    "the project licence entry must not invent an application version");
assert.match(indexHtml, /<p class="connection-licences-note">A Technology Analysis Project by openmatrixproject - Copyright Paul Elford 2026. See Docs page for licenses<\/p>/);
const connectionSetupHtml = indexHtml.match(/<section id="connection-setup"[\s\S]*?<\/section>\s*<section class="provider-safety-warning"/);
assert.ok(connectionSetupHtml, "provider connection panel should be present before the warning");
assert.match(connectionSetupHtml[0], /A Technology Analysis Project by openmatrixproject - Copyright Paul Elford 2026. See Docs page for licenses/);
assert.doesNotMatch(connectionSetupHtml[0], /<a[^>]*>\s*A Technology Analysis Project by openmatrixproject - Copyright Paul Elford 2026. See Docs page for licenses/,
    "the licence note must not be a navigation link");
const linkedOnlyManifestItems = [
    "docs/TemporalHandoff-C7-Test.md",
    "docs/TemporalReferenceClock-E9-Test.md",
    "docs/TextBoundedExtraction-D8-Test.md",
    "docs/neo4j/README.md"
];
for (const file of linkedOnlyManifestItems) {
    assert.equal(manifestByPath.get(file)?.navigation, false, `${file} should be a hidden link target`);
}
assert.equal(manifestByPath.get("docs/ApplicationSupportEnvelope.md")?.navigation, undefined,
    "Application Support Envelope should be visible in the Docs navigation");
for (const item of manifest.documents) {
    assert.ok(readFileSync(path.join(projectRoot, item.file), "utf8").length > 0,
        `manifest document ${item.file} should exist and contain text`);
}

const coreSearchDocuments = manifest.documents.filter(item =>
    findMarkdownMatches(readFileSync(path.join(projectRoot, item.file), "utf8"), "core").matchCount > 0
);
assert.ok(coreSearchDocuments.length > 0, "the current documentation corpus should return results for the example term 'core'");
assert.ok(coreSearchDocuments.some(item => item.id === "workflow"), "Workflow should be discoverable by searching its Markdown contents");

console.log("PASS: Docs links resolve relative to their Markdown source and navigate through manifest identities.");
console.log("PASS: hidden manifest documents remain valid link targets without appearing in navigation.");
console.log("PASS: external links, local resources, anchors and unsafe/unlisted links are distinguished.");
console.log("PASS: Mermaid fences render as diagram containers while ordinary fenced code remains code.");
console.log("PASS: relative Markdown image references resolve from the source document path.");
console.log("PASS: Docs search finds case-insensitive terms in Markdown content and provides a snippet.");
console.log("PASS: Docs search status is wired into the visible search panel.");

console.log("PASS: plain-text licence documents render safely and are searchable through the Docs manifest.");
console.log("PASS: the provider connection panel points users to Docs for licences without a navigable link.");
