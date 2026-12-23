/* =========================================
   Comparison-side marker

   Small SVG direction marker shared by the comparison strip, result rows,
   event navigation and event detail. L is green/left; R is blue/right.
========================================= */

const SVG_NS = "http://www.w3.org/2000/svg";

const SIDE_STYLE = Object.freeze({
    L: Object.freeze({
        name: "Left",
        colour: "#26a269",
        path: "M13 5 L6 12 L13 19 M6 12 H20"
    }),
    R: Object.freeze({
        name: "Right",
        colour: "#159fdb",
        path: "M11 5 L18 12 L11 19 M4 12 H18"
    })
});

/** Create a crisp, accessible SVG marker for a comparison side. */
export function createComparisonSideMarker(side, { size = 20 } = {}) {
    const normalizedSide = String(side ?? "").toUpperCase();
    const style = SIDE_STYLE[normalizedSide];
    if (!style) throw new TypeError(`Unknown comparison side '${side}'. Expected L or R.`);

    const wrapper = document.createElement("span");
    wrapper.className = `comparison-side-marker comparison-side-marker-${normalizedSide.toLowerCase()}`;
    wrapper.title = `${style.name} comparison side (${normalizedSide})`;
    wrapper.setAttribute("aria-label", `${style.name} comparison side (${normalizedSide})`);

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", "12");
    circle.setAttribute("cy", "12");
    circle.setAttribute("r", "11");
    circle.setAttribute("fill", style.colour);

    const arrow = document.createElementNS(SVG_NS, "path");
    arrow.setAttribute("d", style.path);
    arrow.setAttribute("fill", "none");
    arrow.setAttribute("stroke", "#ffffff");
    arrow.setAttribute("stroke-width", "2.6");
    arrow.setAttribute("stroke-linecap", "round");
    arrow.setAttribute("stroke-linejoin", "round");

    svg.append(circle, arrow);
    wrapper.append(svg);
    return wrapper;
}

export function getComparisonSideName(side) {
    return SIDE_STYLE[String(side ?? "").toUpperCase()]?.name ?? "Unassigned";
}
