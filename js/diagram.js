// Only the embedding reader supplies source. Keep Mermaid's generated markup
// and styles inside this sandbox, and return only the display height.
window.addEventListener("message", async event => {
    const [port] = event.ports;
    if (event.source !== parent || !port || typeof event.data !== "string") return;
    try {
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "dark" });
        const { svg } = await mermaid.render("diagram", event.data);
        document.body.innerHTML = svg;
        const drawing = document.querySelector("svg");
        const { width, height } = drawing.viewBox.baseVal;
        drawing.setAttribute("width", Math.ceil(width));
        drawing.setAttribute("height", Math.ceil(height));
        port.postMessage(Math.ceil(height) + 20);
    } catch {
        port.postMessage(0);
    } finally {
        port.close();
    }
}, { once: true });
