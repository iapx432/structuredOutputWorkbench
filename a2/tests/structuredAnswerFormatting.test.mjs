import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { createJsonSchemaViewer } from "../js/analysis/inspection/components/jsonSchemaViewer.js";

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.attributes = new Map();
        this.dataset = {};
        this.className = "";
        this.textContent = "";
    }
    append(...items) { this.children.push(...items); }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    findAll(predicate) {
        const matches = predicate(this) ? [this] : [];
        return [...matches, ...this.children.flatMap(child => child.findAll(predicate))];
    }
}

const originalDocument = globalThis.document;
globalThis.document = {
    createElement: tagName => new FakeElement(tagName)
};

try {
    const answer = {
        constraints: [{
            description: "When clarification is required, clarification must be a non-empty string.",
            id: "clarification-required-has-text",
            require: { member: "clarification", rule: "nonEmptyString" },
            scope: "property",
            when: { equals: true, member: "clarificationRequired" }
        }]
    };

    const viewer = createJsonSchemaViewer(answer, null, {
        ariaLabel: "Structured JSON answer"
    });

    assert.equal(viewer.className, "inspection-json-viewer");
    assert.equal(viewer.attributes.get("aria-label"), "Structured JSON answer");

    const keys = viewer.findAll(item => item.className === "inspection-json-token inspection-json-key");
    const strings = viewer.findAll(item => item.className === "inspection-json-token inspection-json-string");
    assert.ok(keys.some(item => item.textContent === '"constraints"'), "JSON property names should use the Inspection key styling.");
    assert.ok(strings.some(item => item.textContent.includes("clarification-required-has-text")), "JSON string values should use the Inspection string styling.");
    assert.equal(
        viewer.findAll(item => String(item.className ?? "").includes("inspection-json-line is-selected")).length,
        0,
        "The Answer JSON viewer should not inherit the Inspection panel's property-selection highlight."
    );

    const rendererUrl = new URL("../js/ui/answerRenderer.js", import.meta.url);
    const rendererSource = await readFile(fileURLToPath(rendererUrl), "utf8");
    assert.match(rendererSource, /createJsonSchemaViewer\(data, null, \{/,
        "Parsed structured answers should use the shared Inspection JSON viewer.");
    assert.match(rendererSource, /result\.parseStatus === "passed"/,
        "Only successfully parsed JSON should use the syntax-coloured object renderer.");
    assert.match(rendererSource, /output\.textContent = rawContent/,
        "Unparseable model output should retain the existing plain-text fallback.");

    console.log("PASS: Structured JSON answers reuse the Inspection panel's safe syntax-coloured JSON viewer, with a plain-text fallback for parse failures.");
}
finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
}
