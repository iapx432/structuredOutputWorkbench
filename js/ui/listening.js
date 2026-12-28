// The guides use one document title, a question or instruction per H2,
// and plain paragraphs. Only this small Markdown subset is narrated.
export function readGuide(markdown) {
    const sections = markdown.replaceAll("\r", "").split(/^## +/m).slice(1);
    if (!sections.length) throw new Error("No guide passages");
    return sections.map(section => {
        const [title, ...body] = section.trim().split("\n");
        const text = body.join("\n").trim().replace(/\n+/g, "\n");
        if (!text) throw new Error("Empty passage");
        return { title, text };
    });
}

// Keep the visible control names on screen and expand the symbols for speech.
export function readProof(title, paragraphs) {
    return {
        title: title.trim(),
        text: paragraphs.map(p => p.trim()).join("\n")
            .replaceAll("Δ vs R5", "delta versus revision five")
            .replace(/\bE2\b/g, "E two")
    };
}

// An audible passage can span several short browser utterances.
export function speechParts({ title, text }) {
    const heading = /[.?!]$/.test(title) ? title : title + ".";
    const sentences = new Intl.Segmenter("en", { granularity: "sentence" });
    const parts = [];
    for (const { segment } of sentences.segment(heading + " " + text)) {
        let sentence = segment.trim();
        // Reference tables and licence clauses can run for hundreds of words.
        while (sentence.length > 190) {
            const space = sentence.lastIndexOf(" ", 190);
            const cut = space > 0 ? space : 190;
            parts.push(sentence.slice(0, cut));
            sentence = sentence.slice(cut).trimStart();
        }
        if (!sentence) continue;
        const last = parts.at(-1);
        if (last && last.length + sentence.length < 190) parts[parts.length - 1] += " " + sentence;
        else parts.push(sentence);
    }
    return parts;
}

export function createSpeaker(synth, Utterance) {
    let current;
    function stop() {
        if (!current) return;
        current = null; // Discard late end/error events, including synchronous cancellation.
        synth.cancel();
        if (synth.paused) synth.resume();
    }
    function play(passage, voice, done, failed) {
        stop();
        const parts = speechParts(passage);
        function next() {
            if (!parts.length) {
                current = null;
                done();
                return;
            }
            const line = new Utterance(parts.shift());
            current = line;
            line.voice = voice;
            line.lang = voice.lang;
            line.rate = 0.95;
            line.onend = () => { if (line === current) next(); };
            line.onerror = () => {
                if (line !== current) return;
                current = null;
                failed();
            };
            try { synth.speak(line); }
            catch { line.onerror(); }
        }
        next();
    }
    return { play, stop, pause: () => synth.pause(), resume: () => synth.resume() };
}
