import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { guideCredits, preferredVoice, voiceOptions } from "../js/ui/guideVoices.js";
import { createSpeaker, readGuide, readProof, speechParts } from "../js/ui/listening.js";

test("the opening page offers both guides before connection, in short spoken passages", async () => {
    const root = new URL("../", import.meta.url);
    const html = await readFile(new URL("index.html", root), "utf8");
    assert.ok(html.indexOf("project-purpose.md") < html.indexOf("installation-guide.md"));
    for (const name of ["project-purpose", "installation-guide"]) {
        const path = "./docs/reference/" + name + ".md";
        assert.ok(html.split('id="connection-form"')[0].includes(path));
        const guide = readGuide(await readFile(new URL(path, root), "utf8"));
        assert.ok(guide.length > 1);
        for (const passage of guide) {
            const lines = speechParts(passage);
            assert.ok(lines.every(line => line.length <= 190));
            assert.ok(lines.join(" ").includes(passage.text.replace(/\s+/g, " ")));
            assert.ok(!lines.join(" ").includes("#"));
        }
    }
});

test("a cancelled sentence cannot advance a new guide or report an error", () => {
    const queue = [];
    const synth = { speak: line => queue.push(line), cancel: () => queue.at(-1).onend() };
    const voice = { lang: "en-GB" };
    const speaker = createSpeaker(synth, class { constructor(text) { this.text = text; } });
    const part = { title: "Test", text: "One sentence. ".repeat(22) };
    let finished = 0;
    speaker.play(part, voice, assert.fail, assert.fail);
    speaker.play(part, voice, () => finished++, assert.fail);
    queue[0].onerror();
    queue[0].onend();
    assert.equal(queue.length, 2);
    for (let i = 1; i < queue.length; i++) {
        assert.equal(queue[i].voice, voice);
        queue[i].onend();
    }
    assert.ok(queue.length > 2);
    assert.equal(finished, 1);
});

test("speech failure leaves the player able to restart", () => {
    let failed = 0;
    const speaker = createSpeaker({ speak: line => line.onerror() }, class {});
    for (let i = 0; i < 2; i++) {
        speaker.play({ title: "Listen", text: "Welcome." }, { lang: "en" }, assert.fail, () => failed++);
    }
    assert.equal(failed, 2);
});

// Simulate a voice that drops a paused utterance and can deliver late events
// from it, including during cancellation. No clock or network is involved.
function speechFixture() {
    const lines = [];
    const events = [];
    const voice = { lang: "en-US", voiceURI: "iris" };
    const synth = {
        speak(line) { lines.push(line); this.active = line; },
        pause() { this.active = null; },
        resume() {},
        cancel() {
            const old = this.active;
            this.active = null;
            old?.onerror({ error: "interrupted" });
            old?.onend();
        }
    };
    const speaker = createSpeaker(synth, class { constructor(text) { this.text = text; } });
    const play = part => speaker.play(part, voice, () => events.push("done"),
        () => events.push("failed"), () => events.push("started"));
    return { lines, events, voice, synth, speaker, play };
}

test("Resume can speak after the engine has forgotten the paused utterance", () => {
    const { speaker, play, lines, events, voice, synth } = speechFixture();
    play({ title: "Experiment", text: "Keep this precise reading still." });
    const first = lines[0];
    first.onboundary({ name: "word", charIndex: first.text.indexOf("precise") });
    speaker.pause();
    assert.equal(synth.active, null);
    speaker.resume();
    const resumed = synth.active;
    assert.equal(resumed?.text, "precise reading still.");
    assert.equal(resumed.voice, voice);
    assert.equal(resumed.rate, first.rate);
    assert.equal(resumed.lang, first.lang);
    first.onstart();
    first.onend();
    first.onerror();
    assert.deepEqual(events, ["started"]);
    resumed.onstart();
    resumed.onboundary({ name: "word", charIndex: 8 });
    assert.deepEqual(events, ["started", "started"]);
    resumed.onend();
    assert.deepEqual(events, ["started", "started", "done"]);
});

test("without word events only the unfinished speech part is repeated", () => {
    const { speaker, play, lines, events, synth } = speechFixture();
    const part = { title: "Trace", text: "One more point on the line. ".repeat(26) };
    const parts = speechParts(part);
    assert.ok(parts.length > 2);
    play(part);
    lines[0].onend();
    speaker.pause();
    lines[1].onend();
    lines[1].onerror();
    assert.equal(lines.length, 2);
    assert.deepEqual(events, []);
    speaker.resume();
    speaker.resume();
    assert.equal(synth.active?.text, parts[1]);
    for (let i = 2; i < lines.length; ++i) lines[i].onend();
    assert.deepEqual(lines.map(line => line.text), [parts[0], parts[1], ...parts.slice(1)]);
    assert.deepEqual(events, ["done"]);
});

test("repeated pauses bookmark the current words and ignore stale or invalid offsets", () => {
    const { speaker, play, lines, synth } = speechFixture();
    play({ title: "Trace", text: "Hold one observation and change the question." });
    const first = lines[0];
    first.onboundary({ charIndex: first.text.indexOf("observation") + 3 });
    speaker.pause();
    speaker.resume();
    const second = synth.active;
    assert.equal(second.text, "observation and change the question.");
    second.onboundary({ charIndex: second.text.indexOf("change") });
    for (const charIndex of [0, -1, NaN, 1.5, second.text.length, 500]) second.onboundary({ charIndex });
    first.onboundary({ charIndex: first.text.indexOf("question") });
    speaker.pause();
    speaker.pause();
    speaker.resume();
    assert.equal(synth.active.text, "change the question.");
});

test("Stop and a different passage revoke the bookmark, including before speech starts", () => {
    const { speaker, play, lines, events } = speechFixture();
    const part = { title: "First", text: "A question." };
    play(part);
    speaker.pause();
    speaker.stop();
    speaker.resume();
    assert.equal(lines.length, 1);
    play(part);
    speaker.pause();
    play({ title: "Second", text: "Another question." });
    speaker.resume();
    assert.equal(lines.length, 3);
    lines[0].onend();
    lines[1].onerror();
    lines[2].onend();
    assert.deepEqual(events, ["done"]);
});

test("a failed resubmission cannot report a start or retain a stale bookmark", () => {
    const { speaker, play, lines, events, synth } = speechFixture();
    play({ title: "Trace", text: "Try again." });
    speaker.pause();
    synth.speak = () => { throw new Error("voice unavailable"); };
    speaker.resume();
    lines[0].onstart();
    lines[0].onend();
    speaker.resume();
    assert.deepEqual(events, ["failed"]);
});

test("both opening guides credit Iris without speaking their metadata", async () => {
    for (const name of ["installation-guide", "project-purpose"]) {
        const md = await readFile(new URL("../docs/reference/" + name + ".md", import.meta.url), "utf8");
        assert.deepEqual(guideCredits(md), { author: "Iris", narrator: "iris" });
        assert.doesNotMatch(readGuide(md).flatMap(speechParts).join(" "), /author:|narrator:/);
    }
    assert.deepEqual(guideCredits("---\r\nauthor: Paul\r\nnarrator: iris\r\n---\r\n"),
        { author: "Paul", narrator: "iris" });
});

test("only Jenny represents Iris and a listener can override the narrator", () => {
    const local = { name: "English", voiceURI: "local", lang: "en-GB", localService: true };
    const jenny = { name: "Microsoft Jenny Online (Natural) - English (United States)", voiceURI: "jenny", lang: "en-US" };
    const options = voiceOptions([local, jenny]);
    assert.equal(options[0].label, "[{ Iris }] AI Lead");
    assert.equal(options[0].online, true);
    assert.equal(preferredVoice(options, "iris").voice, jenny);
    assert.equal(preferredVoice(options, "iris", "local").voice, local);
    assert.equal(preferredVoice(options, "iris", "missing"), undefined);
    assert.equal(preferredVoice(options, "ada"), undefined);
    assert.equal(preferredVoice(options, undefined).voice, jenny);
    assert.equal(preferredVoice(voiceOptions([local]), "iris"), undefined);
});

test("Rowan uses William Multilingual and never falls back to another William", () => {
    const william = { voiceURI: "william", lang: "en-AU", localService: false,
        name: "Microsoft William Multilingual Online (Natural) - English (Australia)" };
    const other = { ...william, voiceURI: "other", name: "Microsoft William Online (Natural)" };
    const options = voiceOptions([other, william]);
    const { narrator } = guideCredits("---\nauthor: Rowan\n---\n");
    const selected = preferredVoice(options, narrator);
    assert.equal(selected.label, "[{ Rowan }] AI Assistant");
    assert.equal(selected.voice, william);
    assert.equal(selected.online, true);
    assert.equal(preferredVoice(voiceOptions([other]), narrator), undefined);
    assert.equal(preferredVoice(options, narrator, "other").voice, other);
});

test("Paul’s notebook selects Eric and uncredited text uses Iris without assigning authorship", async () => {
    const md = await readFile(new URL("../docs/development/team/paul/paul.md", import.meta.url), "utf8");
    const { narrator } = guideCredits(md);
    assert.equal(narrator, "paul");
    const options = voiceOptions(["William Multilingual", "Eric Multilingual", "Eric", "Jenny"].map(name => ({
        name: `Microsoft ${name} Online (Natural) - English (United States)`,
        lang: "en-US", voiceURI: name, localService: false
    })));
    assert.equal(preferredVoice(options, narrator).voice.voiceURI, "Eric");
    assert.equal(preferredVoice(options, narrator).label, "[{ Paul }] Project Lead");
    const plain = guideCredits("# Notes");
    assert.deepEqual(plain, { author: undefined, narrator: undefined });
    assert.equal(preferredVoice(options, plain.narrator).voice.voiceURI, "Jenny");
    assert.equal(preferredVoice(options, "rowan").voice.voiceURI, "William Multilingual");
    assert.equal(preferredVoice(options, undefined, "Eric").voice.voiceURI, "Eric");
    assert.equal(preferredVoice(options.filter(o => o.voice.voiceURI !== "Eric"), narrator), undefined);
});

test("Iris invites listeners to the gallery in the closing Project Purpose passage", async () => {
    const text = await readFile(new URL("../docs/reference/project-purpose.md", import.meta.url), "utf8");
    const closing = speechParts(readGuide(text).at(-1)).join(" ");
    assert.match(closing, /Proofs of Concept/);
    assert.match(closing, /Instrument Reach/);
    assert.doesNotMatch(closing, /https?:|\.html/);
});

test("each gallery passage speaks its title and both paragraphs, including the delta control", async () => {
    const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
    const links = [...html.matchAll(/<a class="proof"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.ok(links.length);
    for (const [, body] of links) {
        const text = body.replace(/<\/?(?:span|strong)\b[^>]*>/g, "");
        const title = text.match(/<h3[^>]*>([^<]+)<\/h3>/)[1].trim();
        const paragraphs = [...text.matchAll(/<p>([^<]+)<\/p>/g)].map(m => m[1]);
        assert.equal(paragraphs.length, 2, title);
        const spoken = speechParts(readProof(title, paragraphs)).join(" ");
        assert.ok(spoken.startsWith(title));
        assert.ok(spoken.includes(paragraphs[0]));
        if (title === "Instrument Reach") {
            assert.match(spoken, /E two mapping and select delta versus revision five/);
        } else assert.ok(spoken.includes(paragraphs[1]));
    }
});

test("the first gallery entry and the table share one continuous Iris tour with selectable passages", async () => {
    const root = new URL("../", import.meta.url);
    const home = await readFile(new URL("index.html", root), "utf8");
    const table = new URL("poc/laboratory-table/index.html", root);
    const html = await readFile(table, "utf8");
    const tour = new URL(home.match(/<a class="proof"[^>]*data-tour="([^"]+)"/)[1], root);
    assert.equal(tour.href, new URL(html.match(/<a href="([^"]+)">Listen<\/a>/)[1], table).href);
    const markdown = await readFile(tour, "utf8");
    assert.match(markdown, /^narrator: iris$/m);
    const parts = readGuide(markdown);
    assert.equal(parts.length, 13);
    const utterances = parts.flatMap(speechParts);
    assert.ok(utterances.every(line => line.length <= 190));
    const speech = utterances.join(" ");
    assert.match(speech, /batch sixty one.*How does this look from over there\?/);
    assert.match(speech, /The experimenter is the choreographer.*stillness is part of the choreography\.$/);
});
