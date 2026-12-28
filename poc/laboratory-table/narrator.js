// Move the existing reader between the controls and the table. Keeping the same
// player also keeps a paused utterance, the voice, passage and Play all setting.
export function createNarrator({ desk, icon, button, front, place, expand, windowControls }) {
    const dock = document.getElementById("welcome-guides");
    const el = dock.querySelector(".listen-panel");
    const tools = el.querySelector(".listen-tools");
    const close = tools.querySelector(".listen-close");
    const title = document.createElement("button");
    title.type = "button";
    title.className = "title";
    title.dataset.action = "move";
    title.title = "Drag or use arrows to move. Double-click to maximise or restore.";
    title.innerHTML = '<i class="grip"></i>' + icon("narrator", 18);
    title.append(tools.querySelector(".listen-title"), tools.querySelector(".listen-count"));
    tools.querySelector(".listen-toggle").after(title);
    tools.classList.add("head");
    close.insertAdjacentHTML("beforebegin", button("expand", "Maximise narrator"));
    close.title = "Close narrator";
    close.setAttribute("aria-label", close.title);
    close.innerHTML = icon("close");
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", "Laboratory Table narration");
    el.dataset.type = "narrator";
    el.insertAdjacentHTML("beforeend", `<button class="resize" data-action="size"
        aria-label="Resize narrator with arrow keys" title="Drag or use arrows to resize">${icon("resize", 15)}</button>`);

    const zoom = tools.querySelector('[data-action="expand"]');
    // A compact control is temporary. Retain the last readable rectangle.
    let reading = { x: 16, y: 16, width: 620, height: 420 };
    const w = { el, ...reading, fit, maximise, remember, restore, bounds: () => reading };

    function remember() {
        const { x, y, width, height } = w;
        if (height >= 300) reading = { x, y, width, height };
    }

    function restore(rect) {
        reading = { ...rect, height: Math.max(rect.height, 300) };
        if (el.parentElement === desk) place(w, reading);
    }

    windowControls(w);
    zoom.onclick = () => expand(w);

    function maximise(full) {
        zoom.title = full ? "Restore narrator" : "Maximise narrator";
        zoom.setAttribute("aria-label", zoom.title);
        zoom.innerHTML = icon(full ? "restore" : "expand");
        if (!full) fit();
        // Keep keyboard navigation inside the narrative while reading.
        for (const section of document.querySelectorAll("main > header, main > .focus, main > footer")) {
            section.inert = full;
        }
    }

    function fit() {
        if (el.parentElement === desk && !el.classList.contains("full")) place(w);
    }

    function show() {
        el.classList.add("win");
        desk.append(el);
        place(w, reading);
        front(w);
        title.focus({ preventScroll: true });
        el.scrollIntoView({ block: "nearest" });
    }

    function stow() {
        if (el.classList.contains("full")) expand(null);
        el.classList.remove("win", "activeWin");
        dock.append(el);
    }

    // Only scroll the list of passages. Leave the transcript and table alone.
    const chapters = el.querySelector(".listen-passages");
    function revealChapter() {
        const part = chapters.querySelector('[aria-current="true"]');
        if (!part || !chapters.clientHeight) return;
        const list = chapters.getBoundingClientRect();
        const box = part.getBoundingClientRect();
        if (box.top < list.top) chapters.scrollTop += box.top - list.top;
        else if (box.bottom > list.bottom) chapters.scrollTop += box.bottom - list.bottom;
    }
    new MutationObserver(revealChapter).observe(chapters, {
        subtree: true, attributeFilter: ["aria-current"]
    });
    new ResizeObserver(revealChapter).observe(chapters);

    // The shared reader owns opening, speech and closing. Its passage titles are
    // also the chapter list in the expanded view.
    new MutationObserver(() => {
        if (el.hidden) {
            stow();
            dock.querySelector(".listen-guide")?.focus({ preventScroll: true });
            return;
        }
        for (const part of el.querySelectorAll(".listen-passages button")) {
            part.dataset.chapter = part.title.replace(/^Iris · /, "");
        }
        show();
    }).observe(el, { attributes: true, attributeFilter: ["hidden"] });

    // The reader's own − and + controls have four sizes, including its single
    // play button. Only that smallest size leaves the table for the toolbar.
    // Reparenting changes the available space. Wait for the shared reader to
    // finish measuring the toolbar before applying the new bounds.
    new ResizeObserver(() => requestAnimationFrame(() => {
        if (el.hidden || el.classList.contains("full")) return;
        const { offsetWidth: width, offsetHeight: height } = el;
        if (el.classList.contains("listen-docked")) {
            if (el.parentElement === desk) {
                stow();
                el.querySelector(".listen-toggle").focus({ preventScroll: true });
            }
        } else if (el.parentElement !== desk) {
            show();
        } else if (width !== Math.round(w.width) || height !== Math.round(w.height)) {
            place(w, el.style.width ? { ...w, width, height } : reading);
        }
    })).observe(el, { box: "border-box" });
    new ResizeObserver(fit).observe(desk);
    // The toolbar also brings a covered window back to the front.
    dock.addEventListener("click", event => {
        if (event.target.closest(".listen-guide") && !el.hidden && el.parentElement === desk) {
            place(w, reading);
            front(w);
            el.scrollIntoView({ block: "nearest" });
        }
    });
    return w;
}
