import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
    calculateProgressPercent,
    createBatchProgressSnapshot
} from "../js/execution/batchProgress.js";
import { createProtocolEntry } from "../js/ui/protocolRenderer.js";


assert.equal(calculateProgressPercent(4, 10), 40);
assert.equal(calculateProgressPercent(12, 10), 100);
assert.equal(calculateProgressPercent(4, 0), 0);

const snapshot = createBatchProgressSnapshot({
    currentExecutionNumber: 17,
    totalExecutions: 35,
    completedExecutions: 16,
    batchNumber: 1,
    batchCount: 1,
    questionNumber: 1,
    questionCount: 1,
    repeatNumber: 17,
    repeatCount: 35,
    state: "running"
});
assert.equal(snapshot.executionNumber, 17);
assert.equal(snapshot.progressPercent, 16 / 35 * 100);
assert.equal(snapshot.batchNumber, 1);
assert.equal(snapshot.questionNumber, 1);
assert.equal(snapshot.repeatNumber, 17);
assert.equal("etaText" in snapshot, false, "Progress snapshots must not calculate or expose an ETA.");

const completedSnapshot = createBatchProgressSnapshot({
    currentExecutionNumber: 35,
    totalExecutions: 35,
    completedExecutions: 35,
    state: "complete"
});
assert.equal(completedSnapshot.progressPercent, 100);
assert.equal("etaText" in completedSnapshot, false);

const schemaEvidenceMapSnapshot = createBatchProgressSnapshot({
    currentExecutionNumber: 8,
    totalExecutions: 10,
    completedExecutions: 7,
    batchNumber: 1,
    batchCount: 1,
    questionNumber: 1,
    questionCount: 1,
    repeatNumber: 8,
    repeatCount: 10,
    state: "running"
});
assert.equal(schemaEvidenceMapSnapshot.executionNumber, 8);
assert.equal(schemaEvidenceMapSnapshot.totalExecutions, 10);
assert.equal(schemaEvidenceMapSnapshot.completedExecutions, 7);
assert.equal(schemaEvidenceMapSnapshot.progressPercent, 70);
assert.equal(schemaEvidenceMapSnapshot.repeatNumber, 8);
console.log("PASS: progress snapshots distinguish the active execution from completed progress and preserve batch/question/repeat coordinates.");


class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.style = {};
        this.attributes = new Map();
        this.className = "";
        this.classFlags = new Set();
        this.classList = {
            toggle: (name, enabled) => {
                if (enabled) this.classFlags.add(name);
                else this.classFlags.delete(name);
            },
            add: name => this.classFlags.add(name)
        };
        this.hidden = false;
        this.open = false;
        this.textContent = "";
        this.scrollTop = 0;
        this.scrollHeight = 0;
    }

    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
}

function collectElements(root) {
    return [root, ...root.children.flatMap(child => collectElements(child))];
}

const originalDocument = globalThis.document;
globalThis.document = { createElement: tagName => new FakeElement(tagName) };

try {
    const panel = new FakeElement("div");
    const requestBody = {
        model: "qwen3.5:4b",
        messages: [{ role: "user", content: "Example question" }]
    };
    const entry = createProtocolEntry(panel, {
        provider: "ollama",
        model: "qwen3.5:4b",
        mode: "schema",
        method: "POST",
        url: "http://localhost:11434/api/chat",
        headers: { "content-type": "application/json" },
        requestBody,
        requestBodyText: JSON.stringify(requestBody)
    }, null, snapshot);

    const elements = collectElements(entry.element);
    const find = className => elements.find(element => element.className === className);
    const executionNumber = find("protocol-progress-number");
    const fill = find("protocol-progress-fill");
    const track = find("protocol-progress-track");
    const caption = find("protocol-progress-caption");

    assert.ok(executionNumber, "The request should display the overall execution number.");
    assert.equal(executionNumber.textContent, "17 / 35");
    assert.equal(find("protocol-progress-eta-value"), undefined,
        "The progress header must not render an ETA element.");
    assert.equal(fill.style.width, `${16 / 35 * 100}%`);
    assert.equal(track.attributes.get("role"), "progressbar");
    assert.equal(track.attributes.get("aria-valuenow"), "46");
    assert.match(caption.textContent, /16 completed · 17 in progress · 18 queued/);
    assert.ok(!track.classFlags.has("is-running"),
        "The progress track must not use a running animation class.");

    entry.updateBatchProgress(completedSnapshot);
    assert.equal(executionNumber.textContent, "35 / 35");
    assert.equal(fill.style.width, "100%");
    assert.equal(track.attributes.get("aria-valuenow"), "100");
    assert.equal(caption.textContent, "35 executions completed");
    assert.ok(!track.classFlags.has("is-running"));

    console.log("PASS: LLM Interaction request entries render and update the overall counter, static progress bar and nested coordinates without an ETA.");
}
finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
}

const appSource = await readFile(new URL("../js/app.js", import.meta.url), "utf8");
assert.match(appSource, /createBatchProgressSnapshot/);
assert.match(appSource, /const progress = createBatchProgressSnapshot\(\{[\s\S]{0,300}currentExecutionNumber: runNumber/,
    "Schema Evidence Map Protocol entries must use the shared progress snapshot so the overall execution counter receives executionNumber.");
assert.match(appSource, /onProtocolEntry: entry =>/);
assert.match(appSource, /batchNumber: 1,[\s\S]*batchCount: 1,[\s\S]*questionNumber: 1,[\s\S]*questionCount: 1/,
    "The current single-question batch runner must report its actual 1/1 batch and question coordinates.");
assert.doesNotMatch(appSource, /completedExecutionDurations|currentRunStartedAt/,
    "The batch execution loop must not retain ETA-only timing state.");
console.log("PASS: the execution loop supplies real current-run progress without ETA-only timing state.");

console.log("PASS: all batch progress tests.");

const htmlSource = await readFile(new URL("../index.html", import.meta.url), "utf8");
assert.doesNotMatch(htmlSource, /protocol-progress-shimmer|protocol-progress-track\.is-running::after/,
    "The progress bar must not contain a shimmer animation.");
assert.doesNotMatch(htmlSource, /protocol-progress-fill\s*\{[^}]*transition\s*:/s,
    "The progress fill must update without a CSS transition animation.");
assert.doesNotMatch(htmlSource, /ESTIMATED REMAINING|protocol-progress-eta/,
    "The LLM Interaction progress header must not contain ETA UI.");
console.log("PASS: progress-bar styling is static and ETA UI has been removed.");
