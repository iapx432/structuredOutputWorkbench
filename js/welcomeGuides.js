import { guideCredits, preferredVoice, voiceOptions } from "./ui/guideVoices.js";
import { createSpeaker, readGuide } from "./ui/listening.js";

const root = document.querySelector("#welcome-guides");
const synth = window.speechSynthesis;
const speaker = synth && window.SpeechSynthesisUtterance && Intl.Segmenter
    ? createSpeaker(synth, window.SpeechSynthesisUtterance) : null;

root.insertAdjacentHTML("beforeend", `
    <div class="listen-panel" hidden>
      <div class="listen-content">
        <div class="listen-row listen-tools">
            <button class="button button-primary listen-toggle" type="button"></button>
            <strong class="listen-title"></strong>
            <span class="listen-count"></span>
            <button class="button listen-less" type="button" aria-label="Shrink player" title="Shrink player">−</button>
            <button class="button listen-more" type="button" aria-label="Enlarge player" title="Enlarge player">+</button>
            <button class="button listen-close" type="button">Close</button>
        </div>
        <div class="listen-row listen-passages" role="group" aria-label="Passages"></div>
        <div class="listen-text" tabindex="0"></div>
        <div class="listen-row listen-controls">
            <button class="button button-primary listen-run" type="button">Run</button>
            <button class="button listen-pause" type="button">Pause</button>
            <button class="button listen-stop" type="button">Stop</button>
            <label><input type="checkbox" checked> Play all</label>
            <select aria-label="English voice"></select>
        </div>
        <div class="listen-note"></div>
        <div class="listen-status" role="status"></div>
      </div>
    </div>`);

const find = selector => root.querySelector(selector);
const panel = find(".listen-panel");
const toggle = find(".listen-toggle");
const choices = find("select");
const run = find(".listen-run");
const pause = find(".listen-pause");
const stop = find(".listen-stop");
const blocks = find(".listen-passages");
let guide, index, voices = [], state = "Ready";

// Give unattributed reading its own preference. The legacy shared key
// can contain a voice auditioned before the notebooks had narrators.
const overrides = new Map();
function preferenceKey() {
    const base = "structuredOutputWorkbenchA3.guideVoice";
    return guide?.narrator ? base + "." + guide.narrator : base + ".unattributed";
}
function voiceOverride() {
    const key = preferenceKey();
    if (!overrides.has(key)) {
        try { overrides.set(key, localStorage.getItem(key)); }
        catch { /* Storage is optional. */ }
    }
    return overrides.get(key);
}
const approved = new Set();
const selectedVoice = () => voices.find(o => o.voice.voiceURI === choices.value);

function refreshVoices() {
    // Never change the speaker partway through an utterance or Play all.
    if (state === "Playing" || state === "Paused") return;
    voices = voiceOptions(speaker ? synth.getVoices() : []);
    const preferred = preferredVoice(voices, guide?.narrator, voiceOverride());
    choices.replaceChildren(...voices.map(({ label, voice }) => new Option(label, voice.voiceURI)));
    if (!preferred) choices.prepend(new Option("Choose a voice", ""));
    choices.value = preferred?.voice.voiceURI ?? "";
    update(state);
}

function update(status) {
    state = status;
    const active = state === "Playing" || state === "Paused";
    run.disabled = active || !choices.value;
    pause.disabled = stop.disabled = !active;
    pause.textContent = state === "Paused" ? "Resume" : "Pause";
    choices.disabled = active || !voices.length;
    if (!guide) return;
    const option = selectedVoice();
    const action = state === "Playing" ? "Pause" : state === "Paused" ? "Resume"
        : !option || (option.online && !approved.has(choices.value)) ? "Expand player" : "Play";
    const label = action + " · " + guide.button.textContent + " · Passage " + (index + 1);
    toggle.title = label + " · Press + to expand";
    toggle.setAttribute("aria-label", label);
    toggle.dataset.action = action;
    find(".listen-count").textContent = (index + 1) + " / " + guide.parts.length + " · " + state;
    const note = option?.online ? "Online voice · Document text may be sent to a speech service." : "";
    find(".listen-note").textContent = note;
    choices.title = option?.voice.name ?? "";
    const message = !voices.length ? "No English speech available. Read the transcript above."
        : !choices.value ? "Preferred voice unavailable. Choose a voice and press Run."
        : status;
    find(".listen-status").textContent = `Passage ${index + 1} of ${guide.parts.length} · ${message}`;
}

// Document links can open another tab. Only a listener's action takes
// playback from another Workbench player. Never broadcast document text.
const playback = window.BroadcastChannel
    ? new BroadcastChannel("structuredOutputWorkbenchA3.playback") : null;
let lastRequest = 0;
function requestPlayback() {
    lastRequest = performance.timeOrigin + performance.now();
    playback?.postMessage(lastRequest);
}
playback?.addEventListener("message", ({ data }) => {
    if (!Number.isFinite(data) || data < lastRequest) return;
    if (state === "Playing" || state === "Paused") {
        speaker.stop();
        update("Stopped");
    }
});

function select(i, { explicitRun = false, automatic = false } = {}) {
    if (!automatic) requestPlayback();
    speaker?.stop();
    index = i;
    const part = guide.parts[i];
    find(".listen-title").textContent = guide.button.textContent === part.title
        ? part.title : guide.button.textContent + " · " + part.title;
    const transcript = find(".listen-text");
    transcript.textContent = part.text;
    transcript.scrollTop = 0;
    Array.from(blocks.children).forEach((button, n) => button.setAttribute("aria-current", String(n === i)));
    if (!choices.value) return update("Ready");
    const option = selectedVoice();
    if (option.online && !approved.has(choices.value)) {
        if (!explicitRun) return update("Press Run to use this online voice.");
        approved.add(choices.value);
    }
    update("Playing");
    speaker.play(part, option.voice, () => {
        if (find("input").checked && i + 1 < guide.parts.length) select(i + 1, { automatic: true });
        else update("Finished");
    }, () => update("Speech interrupted. Try Run or choose another voice."));
}

export function close() {
    speaker?.stop();
    panel.hidden = true;
    if (guide) guide.button.removeAttribute("title");
    guide?.button.setAttribute("aria-expanded", "false");
    guide = null;
    update("Ready");
}

// Size changes only affect presentation. Leave the utterance and transcript intact.
const sizes = [[48, 32], [300, 58], [470, 212]];

// Compare the same border-box dimensions we set in resizeToStep.
// Zoom can round the borders and change the content size at minimum.
new ResizeObserver(() => {
    const [width, height] = sizes[0];
    const { offsetWidth, offsetHeight } = panel;
    panel.classList.toggle("listen-docked", offsetWidth > 0 && offsetWidth <= width && offsetHeight <= height);
}).observe(panel, { box: "border-box" });

function resizeToStep(step) {
    const size = sizes[step];
    panel.style.width = size ? size[0] + "px" : "";
    panel.style.height = size ? size[1] + "px" : "";
    (step < 2 ? toggle : find(".listen-less")).focus({ preventScroll: true });
}

function stepBy(delta) {
    const { width, height } = panel.getBoundingClientRect();
    const step = width < 162 || height < 54 ? 0 : height < 174 ? 1 : height < 300 ? 2 : 3;
    resizeToStep(Math.max(0, Math.min(3, step + delta)));
}

find(".listen-less").onclick = () => stepBy(-1);
find(".listen-more").onclick = () => stepBy(1);
panel.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target === choices) return;
    if (event.key === "+" || event.key === "-") {
        event.preventDefault();
        stepBy(event.key === "+" ? 1 : -1);
    }
});
toggle.onclick = () => {
    if (toggle.dataset.action === "Expand player") resizeToStep(3);
    else if (state === "Playing" || state === "Paused") pause.click();
    else run.click();
};

export function open(next) {
    if (guide?.button === next.button) {
        resizeToStep(3);
        return;
    }
    panel.style.width = panel.style.height = "";
    close();
    guide = next;
    if (guide.confirmOnline) approved.clear();
    refreshVoices();
    if (guide.author) find(".listen-title").title = "Written by " + guide.author;
    else find(".listen-title").removeAttribute("title");
    guide.button.setAttribute("aria-expanded", "true");
    guide.button.title = "Restore full player";
    panel.hidden = false;
    blocks.replaceChildren(...guide.parts.map((part, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button";
        button.textContent = i + 1;
        button.title = part.title;
        button.setAttribute("aria-label", `Passage ${i + 1}. ${part.title}`);
        button.onclick = () => select(i);
        return button;
    }));
    select(0);
}

run.onclick = () => select(index, { explicitRun: true });
pause.onclick = () => {
    if (state === "Playing") { speaker.pause(); update("Paused"); }
    else { requestPlayback(); speaker.resume(); update("Playing"); }
};
stop.onclick = () => { speaker.stop(); update("Stopped"); };
find(".listen-close").onclick = () => { guide.button.focus(); close(); };
choices.onchange = () => {
    const key = preferenceKey();
    const override = selectedVoice()?.narrator === (guide.narrator ?? "iris") ? null : choices.value;
    overrides.set(key, override);
    try {
        if (override) localStorage.setItem(key, override);
        else localStorage.removeItem(key);
    } catch { /* The current selection still works. */ }
    update("Ready");
};
refreshVoices();
synth?.addEventListener("voiceschanged", refreshVoices);
window.addEventListener("pagehide", close);
const screen = root.closest("main");
new MutationObserver(() => { if (screen.hidden) close(); }).observe(screen, { attributes: true, attributeFilter: ["hidden"] });

// Keep the original document links usable if a guide cannot be loaded.
for (const link of root.querySelectorAll("a")) {
    fetch(link.href).then(async response => {
        if (!response.ok) return;
        const markdown = await response.text();
        const parts = readGuide(markdown);
        const button = document.createElement("button");
        button.className = "button listen-guide";
        button.type = "button";
        button.textContent = link.textContent;
        button.setAttribute("aria-expanded", "false");
        button.onclick = () => open({ button, parts, ...guideCredits(markdown) });
        link.replaceWith(button);
    }).catch(() => { /* Direct Markdown link remains. */ });
}
