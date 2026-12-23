/* =========================================
   Workspace navigation and analysis layout

   Keeps view switching and the resizable analysis
   workspace independent from application execution.
========================================= */

const DEFAULT_SPLITTER_OPTIONS = Object.freeze({
    initialSecondarySize: 170,
    minPrimarySize: 140,
    minSecondarySize: 40,
    splitterSize: 10,
    keyboardStep: 16,
    keyboardLargeStep: 48
});


/**
 * Calculate the height allocated to the lower analysis pane.
 *
 * This function is intentionally DOM-independent so layout constraints
 * can be regression-tested without a browser.
 *
 * @param {number} requestedSize Desired lower-pane height in pixels.
 * @param {number} availableSize Total split-layout height in pixels.
 * @param {Object} options Layout constraints.
 * @returns {number} Clamped lower-pane height.
 */
export function calculateSecondaryPaneSize(
    requestedSize,
    availableSize,
    options = {}
) {

    const {
        minPrimarySize = DEFAULT_SPLITTER_OPTIONS.minPrimarySize,
        minSecondarySize = DEFAULT_SPLITTER_OPTIONS.minSecondarySize,
        splitterSize = DEFAULT_SPLITTER_OPTIONS.splitterSize
    } = options;

    const available = Math.max(0, Number(availableSize) || 0);
    const requestedValue = Number(requestedSize);
    const requested = Number.isNaN(requestedValue)
        ? minSecondarySize
        : requestedValue;

    const maximum = Math.max(
        0,
        available - minPrimarySize - splitterSize
    );

    // On short viewports, relax the lower-pane minimum rather than
    // forcing the combined panes beyond the available height.
    const minimum = Math.min(minSecondarySize, maximum);

    return Math.min(Math.max(requested, minimum), maximum);

}


/**
 * Apply the selected top-level workspace view.
 *
 * @param {"execution"|"analysis"|"docs"} view View to activate.
 * @param {Object} elements Tab and view elements.
 * @returns {string} Activated view.
 */
export function setWorkspaceView(view, elements) {

    if (view !== "execution" && view !== "analysis" && view !== "docs") {
        throw new RangeError(`Unknown workspace view: ${view}`);
    }

    const views = ["execution", "analysis", "docs"];
    for (const name of views) {
        const active = view === name;
        elements[`${name}View`].hidden = !active;
        elements[`${name}Tab`].setAttribute("aria-selected", String(active));
        elements[`${name}Tab`].tabIndex = active ? 0 : -1;
    }

    return view;

}


/**
 * Install click and keyboard navigation for the Execution, Analysis and Docs views.
 *
 * @param {Object} elements Tab and view elements.
 * @returns {Function} Cleanup function.
 */
export function installWorkspaceNavigation(elements) {

    const names = ["execution", "analysis", "docs"];
    const activate = name => setWorkspaceView(name, elements);
    const cleanups = [];

    for (let index = 0; index < names.length; index += 1) {
        const name = names[index];
        const tab = elements[`${name}Tab`];
        const next = names[(index + 1) % names.length];
        const previous = names[(index + names.length - 1) % names.length];
        const click = () => activate(name);
        const keydown = event => {
            if (event.key === "ArrowRight") {
                event.preventDefault();
                activate(next);
                elements[`${next}Tab`].focus();
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                activate(previous);
                elements[`${previous}Tab`].focus();
            } else if (event.key === "Home") {
                event.preventDefault();
                activate(names[0]);
                elements[`${names[0]}Tab`].focus();
            } else if (event.key === "End") {
                event.preventDefault();
                activate(names[names.length - 1]);
                elements[`${names[names.length - 1]}Tab`].focus();
            }
        };
        tab.addEventListener("click", click);
        tab.addEventListener("keydown", keydown);
        cleanups.push(() => {
            tab.removeEventListener("click", click);
            tab.removeEventListener("keydown", keydown);
        });
    }

    setWorkspaceView("execution", elements);
    return () => cleanups.forEach(cleanup => cleanup());

}


/**
 * Install a horizontal splitter between the analysis canvas and its
 * lower inspection area.
 *
 * Dragging the splitter changes the lower pane's height; the canvas takes
 * the remaining space. Arrow keys provide an accessible alternative.
 *
 * @param {Object} elements Split layout container and separator.
 * @param {Object} options Optional sizing configuration.
 * @returns {Function} Cleanup function.
 */
export function installAnalysisSplitter(elements, options = {}) {

    const settings = {
        ...DEFAULT_SPLITTER_OPTIONS,
        ...options
    };

    const { container, splitter } = elements;

    if (!container || !splitter) {
        return () => {};
    }

    const view = container.ownerDocument?.defaultView ?? globalThis.window;

    if (!view) {
        return () => {};
    }

    let secondarySize = settings.initialSecondarySize;
    let isDragging = false;

    function applySize(requestedSize) {

        const availableSize = container.getBoundingClientRect().height;

        // The Analysis view starts hidden, so its first layout measurement
        // can be zero. ResizeObserver will apply the initial size when shown.
        if (availableSize <= 0) {
            return;
        }

        secondarySize = calculateSecondaryPaneSize(
            requestedSize,
            availableSize,
            settings
        );

        container.style.setProperty(
            "--analysis-inspection-height",
            `${secondarySize}px`
        );

        const maximum = Math.max(
            0,
            availableSize - settings.minPrimarySize - settings.splitterSize
        );

        const minimum = Math.min(settings.minSecondarySize, maximum);
        container.style.setProperty(
            "--analysis-inspection-min-height",
            `${minimum}px`
        );

        splitter.setAttribute(
            "aria-valuemin",
            String(minimum)
        );
        splitter.setAttribute("aria-valuemax", String(maximum));
        splitter.setAttribute("aria-valuenow", String(Math.round(secondarySize)));
        splitter.setAttribute(
            "aria-valuetext",
            `Inspection area ${Math.round(secondarySize)} pixels high`
        );

    }


    function handlePointerDown(event) {

        if (event.button !== undefined && event.button !== 0) {
            return;
        }

        event.preventDefault();
        isDragging = true;
        splitter.classList.add("dragging");
        splitter.setAttribute("aria-orientation", "horizontal");

        if (typeof splitter.setPointerCapture === "function" && event.pointerId !== undefined) {
            splitter.setPointerCapture(event.pointerId);
        }

    }


    function handlePointerMove(event) {

        if (!isDragging) {
            return;
        }

        const bounds = container.getBoundingClientRect();
        applySize(bounds.bottom - event.clientY - settings.splitterSize / 2);

    }


    function stopDragging() {
        isDragging = false;
        splitter.classList.remove("dragging");
    }


    function handleKeyDown(event) {

        const step = event.shiftKey
            ? settings.keyboardLargeStep
            : settings.keyboardStep;

        if (event.key === "ArrowUp") {
            event.preventDefault();
            applySize(secondarySize + step);
        }
        else if (event.key === "ArrowDown") {
            event.preventDefault();
            applySize(secondarySize - step);
        }
        else if (event.key === "Home") {
            event.preventDefault();
            applySize(0);
        }
        else if (event.key === "End") {
            event.preventDefault();
            applySize(Number.POSITIVE_INFINITY);
        }

    }


    function handleDoubleClick() {
        applySize(settings.initialSecondarySize);
    }


    function handleWindowResize() {
        applySize(secondarySize);
    }


    function handleWorkspaceReveal() {
        const schedule = typeof view.requestAnimationFrame === "function"
            ? view.requestAnimationFrame.bind(view)
            : callback => setTimeout(callback, 0);

        schedule(() => applySize(secondarySize));
    }


    splitter.addEventListener("pointerdown", handlePointerDown);
    splitter.addEventListener("pointermove", handlePointerMove);
    splitter.addEventListener("pointerup", stopDragging);
    splitter.addEventListener("pointercancel", stopDragging);
    splitter.addEventListener("keydown", handleKeyDown);
    splitter.addEventListener("dblclick", handleDoubleClick);
    view.addEventListener("pointerup", stopDragging);
    view.addEventListener("pointercancel", stopDragging);
    view.addEventListener("resize", handleWindowResize);
    elements.revealTrigger?.addEventListener("click", handleWorkspaceReveal);

    const resizeObserver = typeof view.ResizeObserver === "function"
        ? new view.ResizeObserver(() => applySize(secondarySize))
        : null;

    resizeObserver?.observe(container);
    applySize(secondarySize);

    return () => {
        splitter.removeEventListener("pointerdown", handlePointerDown);
        splitter.removeEventListener("pointermove", handlePointerMove);
        splitter.removeEventListener("pointerup", stopDragging);
        splitter.removeEventListener("pointercancel", stopDragging);
        splitter.removeEventListener("keydown", handleKeyDown);
        splitter.removeEventListener("dblclick", handleDoubleClick);
        view.removeEventListener("pointerup", stopDragging);
        view.removeEventListener("pointercancel", stopDragging);
        view.removeEventListener("resize", handleWindowResize);
        elements.revealTrigger?.removeEventListener("click", handleWorkspaceReveal);
        resizeObserver?.disconnect();
    };

}


/**
 * Install the vertical splitter between the analysis workspace and the
 * right-hand issue-analysis console.
 *
 * The requested size is the console width. The analysis workspace receives
 * the remaining width. Pointer dragging and keyboard controls are supported.
 *
 * @param {Object} elements Outer layout container and separator.
 * @param {Object} options Optional sizing configuration.
 * @returns {Function} Cleanup function.
 */
export function installAnalysisConsoleSplitter(elements, options = {}) {

    const settings = {
        initialSecondarySize: 320,
        minPrimarySize: 320,
        minSecondarySize: 180,
        splitterSize: 10,
        keyboardStep: 16,
        keyboardLargeStep: 48,
        ...options
    };

    const { container, splitter } = elements;

    if (!container || !splitter) {
        return () => {};
    }

    const view = container.ownerDocument?.defaultView ?? globalThis.window;

    if (!view) {
        return () => {};
    }

    let secondarySize = settings.initialSecondarySize;
    let isDragging = false;

    function applySize(requestedSize) {

        const availableSize = container.getBoundingClientRect().width;

        // The Analysis view starts hidden; wait until it can be measured.
        if (availableSize <= 0) {
            return;
        }

        const maximum = Math.max(
            0,
            availableSize - settings.minPrimarySize - settings.splitterSize
        );
        const minimum = Math.min(settings.minSecondarySize, maximum);
        const requested = Number.isFinite(Number(requestedSize))
            ? Number(requestedSize)
            : maximum;

        secondarySize = Math.min(Math.max(requested, minimum), maximum);

        container.style.setProperty(
            "--analysis-console-width",
            `${secondarySize}px`
        );
        container.style.setProperty(
            "--analysis-console-min-width",
            `${minimum}px`
        );

        splitter.setAttribute("aria-valuemin", String(minimum));
        splitter.setAttribute("aria-valuemax", String(maximum));
        splitter.setAttribute("aria-valuenow", String(Math.round(secondarySize)));
        splitter.setAttribute(
            "aria-valuetext",
            `Analysis console ${Math.round(secondarySize)} pixels wide`
        );

    }

    function handlePointerDown(event) {
        if (event.button !== undefined && event.button !== 0) return;

        event.preventDefault();
        isDragging = true;
        splitter.classList.add("dragging");

        if (typeof splitter.setPointerCapture === "function" && event.pointerId !== undefined) {
            splitter.setPointerCapture(event.pointerId);
        }
    }

    function handlePointerMove(event) {
        if (!isDragging) return;

        const bounds = container.getBoundingClientRect();
        applySize(bounds.right - event.clientX - settings.splitterSize / 2);
    }

    function stopDragging() {
        isDragging = false;
        splitter.classList.remove("dragging");
    }

    function handleKeyDown(event) {
        const step = event.shiftKey
            ? settings.keyboardLargeStep
            : settings.keyboardStep;

        if (event.key === "ArrowLeft") {
            event.preventDefault();
            applySize(secondarySize + step);
        }
        else if (event.key === "ArrowRight") {
            event.preventDefault();
            applySize(secondarySize - step);
        }
        else if (event.key === "Home") {
            event.preventDefault();
            applySize(settings.minSecondarySize);
        }
        else if (event.key === "End") {
            event.preventDefault();
            applySize(Number.POSITIVE_INFINITY);
        }
    }

    function handleDoubleClick() {
        applySize(settings.initialSecondarySize);
    }

    function handleResize() {
        applySize(secondarySize);
    }

    function handleWorkspaceReveal() {
        const schedule = typeof view.requestAnimationFrame === "function"
            ? view.requestAnimationFrame.bind(view)
            : callback => setTimeout(callback, 0);

        schedule(() => applySize(secondarySize));
    }

    splitter.addEventListener("pointerdown", handlePointerDown);
    splitter.addEventListener("pointermove", handlePointerMove);
    splitter.addEventListener("pointerup", stopDragging);
    splitter.addEventListener("pointercancel", stopDragging);
    splitter.addEventListener("keydown", handleKeyDown);
    splitter.addEventListener("dblclick", handleDoubleClick);
    view.addEventListener("pointerup", stopDragging);
    view.addEventListener("pointercancel", stopDragging);
    view.addEventListener("resize", handleResize);
    elements.revealTrigger?.addEventListener("click", handleWorkspaceReveal);

    const resizeObserver = typeof view.ResizeObserver === "function"
        ? new view.ResizeObserver(handleResize)
        : null;

    resizeObserver?.observe(container);
    applySize(secondarySize);

    return () => {
        splitter.removeEventListener("pointerdown", handlePointerDown);
        splitter.removeEventListener("pointermove", handlePointerMove);
        splitter.removeEventListener("pointerup", stopDragging);
        splitter.removeEventListener("pointercancel", stopDragging);
        splitter.removeEventListener("keydown", handleKeyDown);
        splitter.removeEventListener("dblclick", handleDoubleClick);
        view.removeEventListener("pointerup", stopDragging);
        view.removeEventListener("pointercancel", stopDragging);
        view.removeEventListener("resize", handleResize);
        elements.revealTrigger?.removeEventListener("click", handleWorkspaceReveal);
        resizeObserver?.disconnect();
    };

}
