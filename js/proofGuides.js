import { readGuide, readProof } from "./ui/listening.js";
import { open } from "./welcomeGuides.js";

// Narrate the gallery itself so editing a description updates its spoken version.
const links = [...document.querySelectorAll(".proof-gallery a.proof")];
const parts = [];
// A proof can add a longer tour after its introduction. Keep the two visible
// paragraphs and every subsequent starting point usable if a tour is missing.
const entries = await Promise.all(links.map(async link => {
    const intro = readProof(link.querySelector("h3").textContent,
        [...link.querySelectorAll("p")].map(p => p.textContent));
    if (link.dataset.tour) {
        try {
            const response = await fetch(link.dataset.tour);
            if (response.ok) return [intro, ...readGuide(await response.text())];
        } catch { /* The gallery description still stands on its own. */ }
    }
    return [intro];
}));

links.forEach((link, i) => {
    const startIndex = parts.length;
    parts.push(...entries[i]);
    const row = document.createElement("div");
    row.className = "proof-entry";
    const host = document.createElement("div");
    host.className = "listening";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button listen-guide";
    button.textContent = "Listen";
    button.setAttribute("aria-label", "Listen to " + parts[startIndex].title);
    button.setAttribute("aria-expanded", "false");
    button.onclick = () => {
        open({ button, host, parts, startIndex, author: "Iris", narrator: "iris" });
        host.scrollIntoView({ block: "nearest" });
    };
    link.replaceWith(row);
    row.append(link, button, host);
});
