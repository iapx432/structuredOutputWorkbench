import assert from "node:assert/strict";
import { createProtocolEntry } from "../js/ui/protocolRenderer.js";

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName.toUpperCase();
        this.children = [];
        this.style = {};
        this.className = "";
        this.textContent = "";
        this.hidden = false;
        this.open = false;
        this.scrollHeight = 100;
        this.clientHeight = 100;
        this.scrollTop = 0;
        this.listeners = new Map();
        this.classList = {
            add: () => {},
            toggle: () => {}
        };
    }

    append(...nodes) {
        this.children.push(...nodes);
    }

    appendChild(node) {
        this.children.push(node);
        return node;
    }

    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }

    contains(node) {
        return this.children.includes(node);
    }
}

function walk(node, results = []) {
    results.push(node);
    for (const child of node.children ?? []) {
        walk(child, results);
    }
    return results;
}

const previousDocument = globalThis.document;
globalThis.document = {
    createElement: tagName => new FakeElement(tagName)
};

try {
    const protocol = new FakeElement("div");
    const taxonomyRetrieval = {
        strategy: "lexical",
        strategyVersion: 1,
        taxonomy: { id: "journey-interpreter", version: 1 },
        candidateCount: 14,
        selectedCount: 2,
        selectedTerms: [
            {
                id: "t-1",
                canonicalName: "road",
                description: "A transportation surface.",
                synonyms: ["street", "highway"],
                form: "noun"
            },
            {
                id: "t-7",
                canonicalName: "travel",
                description: "The act of moving between places.",
                form: "verb"
            }
        ],
        matches: [
            {
                termId: "t-1",
                canonicalName: "road",
                matchedFields: ["canonicalName", "description"],
                matchedTokens: ["road"]
            }
        ]
    };

    createProtocolEntry(protocol, {
        provider: "ollama",
        model: "qwen3.5:4b",
        mode: "schema",
        method: "POST",
        url: "http://localhost:11434/api/chat",
        headers: { "Content-Type": "application/json" },
        requestBody: { messages: [{ role: "user", content: "Plan a journey." }] },
        requestBodyText: "{}"
    }, null, null, taxonomyRetrieval);

    const nodes = walk(protocol);
    const details = nodes.find(node =>
        node.tagName === "DETAILS" &&
        node.children?.[0]?.textContent.startsWith("Taxonomy Retrieval · lexical v1")
    );

    assert.ok(details, "Protocol inspector should contain a Taxonomy Retrieval disclosure.");
    const output = details.children.find(node => node.tagName === "PRE");
    assert.ok(output);
    const displayed = JSON.parse(output.textContent);
    assert.equal(displayed.includedInLLMRequest, false);
    assert.equal(displayed.candidateCount, 14);
    assert.equal(displayed.selectedCount, 2);
    assert.equal(displayed.selectedTerms[0].synonyms[1], "highway");
    assert.equal(displayed.selectedTerms[0].form, "noun");
    assert.equal(displayed.matchEvidence[0].matchedTokens[0], "road");

    console.log("PASS: Protocol inspector displays taxonomy strategy, counts, full selected term properties and match evidence.");
    console.log("PASS: Protocol inspector explicitly records that retrieved terms were not included in the LLM request.");
}
finally {
    if (previousDocument === undefined) {
        delete globalThis.document;
    }
    else {
        globalThis.document = previousDocument;
    }
}
