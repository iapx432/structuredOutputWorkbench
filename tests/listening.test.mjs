import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

import { guideCredits, preferredVoice, voiceOptions } from "../js/ui/guideVoices.js";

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
