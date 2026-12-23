import assert from "node:assert/strict";
import { installProtocolScrollBehavior } from "../js/ui/protocolScrollBehavior.js";

class FakePanel {
    constructor() {
        this.scrollHeight = 1200;
        this.clientHeight = 600;
        this.scrollTop = 600;
        this.isConnected = true;
        this.listeners = new Map();
        this.children = new Set();
    }

    addEventListener(type, listener, capture = false) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push({ listener, capture });
        this.listeners.set(type, listeners);
    }

    contains(element) {
        return this.children.has(element);
    }

    dispatch(type, event) {
        for (const registration of this.listeners.get(type) ?? []) {
            registration.listener(event);
        }
    }
}

function createSummary() {
    return {
        closest(selector) {
            return selector === "summary" ? this : null;
        }
    };
}

function createDetails() {
    return { tagName: "DETAILS" };
}

function waitForFrames() {
    return new Promise(resolve => setTimeout(resolve, 30));
}

async function testPinnedPanelTracksExpandedContent() {
    const panel = new FakePanel();
    const summary = createSummary();
    const details = createDetails();
    panel.children.add(summary);
    panel.children.add(details);

    installProtocolScrollBehavior(panel);

    panel.dispatch("click", { target: summary });
    panel.scrollHeight = 1500;
    panel.dispatch("toggle", { target: details });
    await waitForFrames();

    assert.equal(
        panel.scrollTop,
        900,
        "A panel pinned at the bottom should follow newly expanded content."
    );
}

async function testReaderPositionIsPreservedWhenNotAtBottom() {
    const panel = new FakePanel();
    const summary = createSummary();
    const details = createDetails();
    panel.children.add(summary);
    panel.children.add(details);
    panel.scrollTop = 100;

    installProtocolScrollBehavior(panel);

    panel.dispatch("click", { target: summary });
    panel.scrollHeight = 1500;
    panel.dispatch("toggle", { target: details });
    await waitForFrames();

    assert.equal(
        panel.scrollTop,
        100,
        "Expanding a section must not move a reader who scrolled away from the bottom."
    );
}

async function testKeyboardActivationUsesSameBehaviour() {
    const panel = new FakePanel();
    const summary = createSummary();
    const details = createDetails();
    panel.children.add(summary);
    panel.children.add(details);

    installProtocolScrollBehavior(panel);

    panel.dispatch("keydown", {
        target: summary,
        key: "Enter"
    });
    panel.scrollHeight = 1450;
    panel.dispatch("toggle", { target: details });
    await waitForFrames();

    assert.equal(
        panel.scrollTop,
        850,
        "Keyboard disclosure activation should preserve bottom anchoring."
    );
}

async function testInstallationIsIdempotent() {
    const panel = new FakePanel();

    installProtocolScrollBehavior(panel);
    installProtocolScrollBehavior(panel);

    assert.equal(panel.listeners.get("click")?.length, 1);
    assert.equal(panel.listeners.get("keydown")?.length, 1);
    assert.equal(panel.listeners.get("toggle")?.length, 1);
}

await testPinnedPanelTracksExpandedContent();
await testReaderPositionIsPreservedWhenNotAtBottom();
await testKeyboardActivationUsesSameBehaviour();
testInstallationIsIdempotent();

console.log("PASS: protocol panel stays pinned to the new bottom when disclosures change.");
console.log("PASS: user scroll position is preserved when not near the bottom.");
console.log("PASS: keyboard disclosure activation follows the same behaviour.");
console.log("PASS: scroll behaviour is installed only once per panel.");
