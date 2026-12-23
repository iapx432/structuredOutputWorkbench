function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

/** Render the same contextual explanation shown by a group's hover popup. */
export function createGroupSummaryElement(summary) {
    if (typeof summary !== "string" || !summary.trim()) return null;

    const section = element("section", "inspection-group-summary");
    section.append(element("div", "inspection-section-kicker", "GROUP SUMMARY"));
    section.append(element("p", "inspection-group-summary-text", summary.trim()));
    return section;
}
