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

// Keep the first unfinished part until its own end event. A paused reading
// has a bookmark but no live utterance. The browser can forget its queue.
export function createSpeaker(synth, Utterance) {
    let reading;

    function stop() {
        const line = reading?.line;
        reading = null;
        if (line) synth.cancel();
    }

    function pause() {
        if (!reading?.line) return;
        const { parts, offset } = reading;
        parts[0] = parts[0].slice(offset);
        // Invalidate first. Some engines report cancellation synchronously.
        reading.line = null;
        synth.cancel();
    }

    function resume() {
        if (reading && !reading.line) speak();
    }

    function play(passage, voice, done, failed, started = () => {}) {
        stop();
        reading = { parts: speechParts(passage), voice, done, failed, started };
        speak();
    }

    function speak() {
        const { parts, voice, done, failed, started } = reading;
        const text = parts[0];
        const line = new Utterance(text);
        reading.line = line;
        reading.offset = 0;
        line.voice = voice;
        line.lang = voice.lang;
        line.rate = 0.95;

        let acknowledged = false;
        function acknowledge() {
            if (reading?.line !== line || acknowledged) return;
            acknowledged = true;
            started();
        }
        line.onstart = acknowledge;
        line.onboundary = ({ charIndex }) => {
            if (reading?.line !== line) return;
            // A boundary can be approximate. Keep the whole word at the
            // last reported position. Without events we retain the short part.
            if (Number.isInteger(charIndex) && charIndex > reading.offset && charIndex < text.length) {
                let i = charIndex;
                while (i > 0 && !/\s/.test(text[i - 1])) i--;
                reading.offset = Math.max(reading.offset, i);
            }
            acknowledge();
        };
        line.onend = () => {
            if (reading?.line !== line) return;
            parts.shift();
            if (parts.length) return speak();
            reading = null;
            done();
        };
        line.onerror = () => {
            if (reading?.line !== line) return;
            reading = null;
            failed();
        };
        try {
            if (synth.paused) synth.resume();
            synth.speak(line);
        } catch { line.onerror(); }
    }

    return { play, stop, pause, resume };
}
