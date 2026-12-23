/* =========================================
   Protocol Scroll Behaviour

   Keeps the LLM Interaction panel pinned to
   its bottom when the user expands or collapses
   a disclosure section while already reading
   the latest content.

   If the user has scrolled away from the bottom,
   disclosure changes do not move their viewport.
========================================= */


const installedPanels = new WeakSet();
const BOTTOM_TOLERANCE_PX = 40;


function scheduleFrame(callback) {
    if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(callback);
    }
    else {
        setTimeout(callback, 0);
    }
}


/**
 * Install sticky-bottom behaviour for disclosure sections inside a
 * scrollable protocol panel.
 *
 * The intent is captured before the browser toggles <details>. Once the
 * native toggle event fires, the scroll position is moved to the new bottom
 * only when the user was already at (or very near) the bottom.
 *
 * @param {HTMLElement} protocolElement
 * @returns {void}
 */
export function installProtocolScrollBehavior(protocolElement) {

    if (
        !protocolElement ||
        typeof protocolElement.addEventListener !== "function" ||
        installedPanels.has(protocolElement)
    ) {
        return;
    }

    installedPanels.add(protocolElement);

    let shouldRemainAtBottom = false;

    function captureSummaryActivation(event) {

        const summary = event.target?.closest?.("summary");

        if (!summary || !protocolElement.contains(summary)) {
            return;
        }

        const distanceFromBottom =
            protocolElement.scrollHeight -
            protocolElement.clientHeight -
            protocolElement.scrollTop;

        shouldRemainAtBottom =
            distanceFromBottom <= BOTTOM_TOLERANCE_PX;

    }


    function captureKeyboardActivation(event) {

        if (event.key !== "Enter" && event.key !== " ") {
            return;
        }

        captureSummaryActivation(event);

    }


    function handleDisclosureToggle(event) {

        const disclosure = event.target;

        if (
            !disclosure ||
            disclosure.tagName !== "DETAILS" ||
            !protocolElement.contains(disclosure)
        ) {
            return;
        }

        const shouldScroll = shouldRemainAtBottom;
        shouldRemainAtBottom = false;

        if (!shouldScroll) {
            return;
        }

        // Native <details> layout updates can complete after the toggle event.
        // Two animation frames ensure scrollHeight reflects the expanded or
        // collapsed content before moving to the new bottom.
        scheduleFrame(() => {
            scheduleFrame(() => {
                if (protocolElement.isConnected === false) {
                    return;
                }

                protocolElement.scrollTop = Math.max(
                    0,
                    protocolElement.scrollHeight - protocolElement.clientHeight
                );
            });
        });

    }


    protocolElement.addEventListener(
        "click",
        captureSummaryActivation,
        true
    );

    protocolElement.addEventListener(
        "keydown",
        captureKeyboardActivation,
        true
    );

    // The native toggle event does not bubble, so capture it at the panel.
    protocolElement.addEventListener(
        "toggle",
        handleDisclosureToggle,
        true
    );

}
