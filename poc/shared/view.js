// Only an enclosing visualiser can ask a pane to restore a view. Standalone
// links use the very same fields. No window-wide message or persisted state.
export const initialView = Object.fromEntries(new URLSearchParams(location.search));
const host = window.frameElement;
if (host?.hasAttribute("data-panel")) document.body.classList.add("embedded");

export function onView(show) {
    window.addEventListener("show-batch", event => {
        show(event.detail);
        window.scrollTo(0, 0);
    });
    show(initialView);
}

export function reportView(detail) {
    host?.dispatchEvent(new CustomEvent("batch-view", { detail }));
}
