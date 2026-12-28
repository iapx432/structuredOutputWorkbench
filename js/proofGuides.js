import { readProof } from "./ui/listening.js";
import { open } from "./welcomeGuides.js";

// Narrate the gallery itself so editing a description updates its spoken version.
const links = [...document.querySelectorAll(".proof-gallery a.proof")];
const parts = links.map(link => readProof(
    link.querySelector("h3").textContent,
    [...link.querySelectorAll("p")].map(p => p.textContent)
));

links.forEach((link, startIndex) => {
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
