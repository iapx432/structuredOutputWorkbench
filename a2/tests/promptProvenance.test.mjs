import assert from "node:assert/strict";
import { createProtocolEntry } from "../js/ui/protocolRenderer.js";

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.style = {};
        this.className = "";
        this.classList = {
            toggle() {},
            add() {}
        };
        this.hidden = false;
        this.open = false;
        this.textContent = "";
        this.scrollTop = 0;
        this.scrollHeight = 0;
    }

    append(...children) {
        this.children.push(...children);
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }
}

function collectElements(root) {
    return [
        root,
        ...root.children.flatMap(child => collectElements(child))
    ];
}

const originalDocument = globalThis.document;
globalThis.document = {
    createElement: tagName => new FakeElement(tagName)
};

try {
    const promptComponents = {
        staticGuidanceContent: "Static guidance text for this mode.",
        referenceContextContent: "REFERENCE CONTEXT:\nCurrent UTC time: 2026-11-29T12:00:00.000Z\nReference timezone: Europe/London",
        referenceContextValues: {
            currentUtcTime: "2026-11-29T12:00:00.000Z",
            timeZone: "Europe/London"
        },
        effectiveSystemMessageContent:
            "Static guidance text for this mode.\n\n" +
            "REFERENCE CONTEXT:\nCurrent UTC time: 2026-11-29T12:00:00.000Z\nReference timezone: Europe/London"
    };

    const requestBody = {
        model: "lfm3:1.7b",
        messages: [
            { role: "system", content: promptComponents.effectiveSystemMessageContent },
            { role: "user", content: "Test question" }
        ]
    };

    const protocolElement = new FakeElement("div");
    const protocolEntry = createProtocolEntry(
        protocolElement,
        {
            provider: "ollama",
            model: "lfm3:1.7b",
            mode: "instructions",
            method: "POST",
            url: "http://localhost:11434/api/chat",
            headers: { "content-type": "application/json" },
            requestBody,
            requestBodyText: JSON.stringify(requestBody)
        },
        promptComponents
    );

    const elements = collectElements(protocolEntry.element);
    const detailBySummary = new Map(
        elements
            .filter(element => element.tagName === "details")
            .map(element => [element.children[0]?.textContent, element])
    );

    const staticDetails = detailBySummary.get(
        "Static Guidance · composed static prompt content:"
    );
    const contextDetails = detailBySummary.get(
        "Reference Context · per-batch prompt content:"
    );
    const contextValuesDetails = detailBySummary.get(
        "Reference Context values · resolved snapshot:"
    );
    const effectiveMessageDetails = detailBySummary.get("Message 1 · SYSTEM");

    assert.ok(staticDetails, "Static Guidance should be independently inspectable.");
    assert.equal(staticDetails.children[1].textContent, promptComponents.staticGuidanceContent);

    assert.ok(contextDetails, "Reference Context should be independently inspectable.");
    assert.equal(contextDetails.children[1].textContent, promptComponents.referenceContextContent);

    assert.ok(contextValuesDetails, "Resolved context values should be inspectable as JSON.");
    assert.deepEqual(
        JSON.parse(contextValuesDetails.children[1].textContent),
        promptComponents.referenceContextValues
    );

    assert.ok(effectiveMessageDetails, "The exact assembled system message must remain visible.");
    assert.equal(
        effectiveMessageDetails.children[1].textContent,
        promptComponents.effectiveSystemMessageContent
    );

    console.log("PASS: LLM Interaction independently displays Static Guidance and Reference Context.");
    console.log("PASS: resolved Reference Context values remain inspectable as JSON.");
    console.log("PASS: Message 1 · SYSTEM retains the exact assembled text.");
}
finally {
    if (originalDocument === undefined) {
        delete globalThis.document;
    }
    else {
        globalThis.document = originalDocument;
    }
}

console.log("PASS: prompt provenance protocol rendering tests completed.");
