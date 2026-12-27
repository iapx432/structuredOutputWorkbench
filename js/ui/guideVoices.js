// These guides use simple, unquoted identifiers in Markdown front matter.
// Attribution stays with the author even if the listener changes voices.
export function guideCredits(markdown) {
    const header = markdown.replaceAll("\r", "").match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    const author = header.match(/^author: *([\w-]+) *$/m)?.[1];
    const narrator = header.match(/^narrator: *([\w-]+) *$/m)?.[1];
    return { author, narrator: (narrator ?? author)?.toLowerCase() };
}

// Only bind identities for which the team has chosen a specific voice.
const profiles = [
    { id: "paul", label: "[{ Paul }] Project Lead", match: /^Microsoft Eric Online \(Natural\) - English \(United States\)$/i },
    { id: "iris", label: "[{ Iris }] AI Lead", match: /^Microsoft Jenny Online \(Natural\)(?:$| - English\b)/i },
    { id: "rowan", label: "[{ Rowan }] AI Assistant", match: /^Microsoft William Multilingual Online \(Natural\)(?:$| - English\b)/i }
];

export function contributorId(name) {
    return profiles.find(profile => profile.id === name?.toLowerCase())?.id;
}

export function voiceOptions(voices) {
    return voices.filter(v => /^en(-|$)/i.test(v.lang)).map(voice => {
        const profile = profiles.find(p => p.match.test(voice.name));
        return {
            voice,
            narrator: profile?.id,
            label: profile?.label ?? voice.name + (voice.localService ? "" : " (online)"),
            online: !voice.localService || Boolean(profile)
        };
    }).sort((a, b) => Number(Boolean(b.narrator)) - Number(Boolean(a.narrator))
        || Number(b.voice.lang === "en-GB") - Number(a.voice.lang === "en-GB"));
}

export function preferredVoice(options, narrator, override) {
    if (override) return options.find(o => o.voice.voiceURI === override);
    if (narrator) return options.find(o => o.narrator === narrator);
    return options.find(o => o.narrator === "iris") ?? options.find(o => !o.online);
}
