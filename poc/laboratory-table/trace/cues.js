// Two short, non-musical UI sounds. Make them once at the device's sample rate.
export function waveform(axis, rate) {
    const step = axis === "time";
    const samples = new Float32Array(Math.ceil(rate * (step ? 0.052 : 0.104)));
    let seed = 1327, slow = 0, fast = 0, peak = 0;
    const low = 1 - Math.exp(-2 * Math.PI * 240 / rate);
    const high = 1 - Math.exp(-2 * Math.PI * (step ? 1200 : 1700) / rate);
    for (let i = 0; i < samples.length; i++) {
        const t = i / rate;
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        slow += low * (noise - slow);
        fast += high * (noise - fast);
        // A felt tap for one day, a longer brushing sound for a change of dimension.
        const texture = (fast - slow) * (step ? 0.8 : 1.9);
        const contact = Math.sin(2 * Math.PI * (step ? 540 : 360) * t) * Math.exp(-t * 190);
        const envelope = step ? (1 - Math.exp(-t * 1100)) * Math.exp(-t * 118)
            : Math.sin(Math.PI * i / samples.length) ** 2 * (0.75 + 0.25 * Math.cos(100 * t));
        samples[i] = (contact + texture) * envelope;
        peak = Math.max(peak, Math.abs(samples[i]));
    }
    for (let i = 0; i < samples.length; i++) samples[i] *= 0.21 / peak;
    return samples;
}

export function createCues(unavailable) {
    let context, volume, buffers, last = -Infinity;
    function initialise() {
        context = new AudioContext({ latencyHint: "interactive" });
        volume = context.createGain();
        volume.connect(context.destination);
        buffers = {};
        for (const key of ["time", "dimension"]) {
            const samples = waveform(key, context.sampleRate);
            const buffer = context.createBuffer(1, samples.length, context.sampleRate);
            buffer.copyToChannel(samples, 0);
            buffers[key] = buffer;
        }
    }
    return {
        setLevel(level) {
            if (volume) volume.gain.setTargetAtTime(level, context.currentTime, 0.004);
        },
        play(axis, level) {
            if (!level) return;
            try {
                if (!context) initialise();
                if (context.state === "suspended") context.resume().catch(unavailable);
                const now = context.currentTime;
                if (now - last < 0.026) return;
                last = now;
                volume.gain.value = level;
                const source = context.createBufferSource();
                source.buffer = buffers[axis];
                source.connect(volume);
                source.start();
            } catch {
                unavailable();
            }
        }
    };
}
