import assert from "node:assert/strict";

export function fakeElement(id = "", html = "") {
    const listeners = {};
    const attributes = {};
    const tag = html.match(new RegExp(`<[^>]*\\bid="${id}"[^>]*>`))?.[0] ?? "";
    return {
        id,
        get textContent() {
            return this.children.map(child => typeof child === "string" ? child : child.textContent).join("");
        },
        set textContent(value) { this.children = value ? [String(value)] : []; },
        value: "", dataset: {}, style: {}, children: [], readOnly: /\breadonly\b/.test(tag),
        disabled: /\bdisabled\b/.test(tag),
        hidden: /\bhidden\b/.test(tag),
        addEventListener(name, fn) { listeners[name] = fn; },
        dispatch(name, extras = {}) { return listeners[name]?.({ preventDefault() {}, ...extras }); },
        showModal() { this.open = true; }, close() { this.open = false; },
        focus() {}, querySelector() { return fakeElement(); },
        getBoundingClientRect() { return { left: 0, bottom: 0 }; },
        contains(target) { return this === target || this.children.some(child => child.contains?.(target)); },
        setAttribute(name, value) { attributes[name] = String(value); },
        getAttribute(name) { return attributes[name] ?? null; },
        append(...children) { this.children.push(...children); },
        prepend(child) { this.children.unshift(child); },
        replaceChildren(...children) { this.children = children; }
    };
}
export function fakeDocument(html) {
    const elements = new Map();
    const events = fakeElement();
    return {
        addEventListener: events.addEventListener,
        dispatch: events.dispatch,
        getElementById(id) {
            assert.ok(html.includes(`id="${id}"`), `Missing HTML element: ${id}`);
            if (!elements.has(id)) elements.set(id, fakeElement(id, html));
            return elements.get(id);
        },
        createElement() { return fakeElement(); },
        createElementNS() { return fakeElement(); }
    };
}
