// A breadcrumb represents the current working locality, not navigation history.
// The caller supplies its segments and children from the authoritative context.
// This component neither knows entity types nor accesses the graph.
const SVG_NS = "http://www.w3.org/2000/svg";

export function createBreadcrumb({ document, window, track, popup }) {
    let path = [];
    let enabled = false;
    let signature;
    let openId = null;
    let anchor = null;

    function button(className, label, description, status) {
        const result = document.createElement("button");
        result.type = "button";
        result.className = className;
        result.title = description || label;
        result.setAttribute("aria-label", label);
        const accessibleDescription = [description, status ? `Status: ${status.label}` : null].filter(Boolean).join(". ");
        if (accessibleDescription) result.setAttribute("aria-description", accessibleDescription);
        return result;
    }

    function appendIcon(parent, url) {
        if (!url) return;
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("class", "breadcrumb-icon");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        const hitArea = document.createElementNS(SVG_NS, "rect");
        hitArea.setAttribute("width", "24");
        hitArea.setAttribute("height", "24");
        hitArea.setAttribute("fill", "transparent");
        hitArea.setAttribute("pointer-events", "all");
        const use = document.createElementNS(SVG_NS, "use");
        use.setAttribute("href", url);
        svg.append(hitArea, use);
        parent.append(svg);
    }

    function appendLabel(parent, item) {
        appendIcon(parent, item.icon);
        if (item.text) {
            const text = document.createElement("span");
            text.className = "breadcrumb-label";
            text.textContent = item.text;
            parent.append(text);
        }
    }

    function close({ restoreFocus = false } = {}) {
        if (anchor) {
            anchor.setAttribute("aria-expanded", "false");
            anchor.textContent = "›";
            if (restoreFocus && !anchor.disabled) anchor.focus();
        }
        popup.hidden = true;
        popup.replaceChildren();
        openId = null;
        anchor = null;
    }

    function navigate(item) {
        if (!enabled) return;
        close({ restoreFocus: true });
        // The caller revalidates availability and only changes the path after
        // successfully resolving the selected locality.
        item.navigate?.();
    }

    function positionPopup() {
        const rect = anchor.getBoundingClientRect();
        const margin = 8;
        const available = Math.max(0, window.innerWidth - 2 * margin);
        const width = Math.min(340, available);
        popup.style.width = `${width}px`;
        popup.style.left = `${Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin))}px`;
        popup.style.top = `${rect.bottom + 3}px`;
        popup.style.maxHeight = `${Math.max(48, Math.min(window.innerHeight * 0.55, window.innerHeight - rect.bottom - margin))}px`;
    }

    function toggle(segmentId, chevron) {
        if (!enabled) return;
        if (openId === segmentId) {
            close({ restoreFocus: true });
            return;
        }
        const segment = path.find(item => item.id === segmentId);
        if (!segment?.children?.length) return;
        close();
        anchor = chevron;
        openId = segmentId;
        anchor.setAttribute("aria-expanded", "true");
        anchor.textContent = "⌄";
        popup.setAttribute("aria-label", segment.childrenLabel ?? `Children of ${segment.label}`);
        const childButtons = [];
        for (const child of segment.children) {
            const row = button("breadcrumb-option", child.label, child.description, child.status);
            row.setAttribute("aria-current", String(path.some(item => item.id === child.id)));
            appendLabel(row, child);
            if (child.status) {
                const pill = document.createElement("span");
                pill.className = "state-pill";
                pill.textContent = child.status.label;
                pill.dataset.state = child.status.state;
                row.append(pill);
            }
            if (child.detail) {
                const detail = document.createElement("span");
                detail.className = "breadcrumb-option-detail";
                detail.textContent = child.detail;
                row.append(detail);
            }
            row.addEventListener("click", () => {
                const current = path.find(item => item.id === segmentId)?.children?.find(item => item.id === child.id);
                if (current) navigate(current);
            });
            popup.append(row);
            childButtons.push(row);
        }
        popup.hidden = false;
        positionPopup();
        (childButtons.find(row => row.getAttribute("aria-current") === "true") ?? childButtons[0]).focus();
    }

    function setPath(nextPath, { enabled: nextEnabled = true } = {}) {
        const nextSignature = JSON.stringify([nextEnabled, nextPath.map(item => ({
            id: item.id, label: item.label, text: item.text, icon: item.icon, description: item.description, status: item.status, childrenLabel: item.childrenLabel,
            children: item.children?.map(({ id, label, text, icon, detail, description, status }) => ({ id, label, text, icon, detail, description, status }))
        }))]);
        const pathChanged = path.map(item => item.id).join("\u0000") !== nextPath.map(item => item.id).join("\u0000");
        path = nextPath;
        enabled = nextEnabled;
        if (nextSignature === signature) return;
        signature = nextSignature;
        close();
        track.replaceChildren();
        for (let i = 0; i < path.length; i++) {
            const item = path[i];
            const segment = document.createElement("span");
            segment.className = "breadcrumb-segment";
            const locality = button("breadcrumb-locality", item.label, item.description, item.status);
            if (item.status) locality.dataset.state = item.status.state;
            if (i === path.length - 1) locality.setAttribute("aria-current", "location");
            locality.dataset.location = String(i);
            locality.disabled = !enabled;
            appendLabel(locality, item);
            locality.addEventListener("click", () => {
                const current = path.find(candidate => candidate.id === item.id);
                if (current) navigate(current);
            });
            segment.append(locality);
            if (item.children?.length) {
                const chevron = button("breadcrumb-chevron", item.childrenLabel ?? `Show children of ${item.label}`);
                chevron.setAttribute("aria-expanded", "false");
                chevron.setAttribute("aria-controls", popup.id);
                chevron.textContent = "›";
                chevron.dataset.location = String(i);
                chevron.disabled = !enabled;
                chevron.addEventListener("click", () => toggle(item.id, chevron));
                segment.append(chevron);
            }
            track.append(segment);
        }
        if (pathChanged) track.scrollLeft = track.scrollWidth;
    }

    document.addEventListener("click", event => {
        if (anchor && !anchor.contains(event.target) && !popup.contains(event.target)) close();
    });
    document.addEventListener("focusin", event => {
        if (anchor && !anchor.contains(event.target) && !popup.contains(event.target)) close();
    });
    document.addEventListener("keydown", event => {
        if (openId === null || event.key !== "Escape") return;
        event.preventDefault();
        close({ restoreFocus: true });
    });
    popup.addEventListener("keydown", event => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        const buttons = Array.from(popup.children);
        if (!buttons.length) return;
        const index = buttons.indexOf(event.target);
        const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
            (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
        event.preventDefault();
        buttons[next].focus();
    });
    track.addEventListener("scroll", close);
    window.addEventListener("scroll", close);
    window.addEventListener("resize", close);
    return Object.freeze({ setPath, close });
}
