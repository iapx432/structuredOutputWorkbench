/* Safe, syntax-coloured JSON viewer with path-level highlighting. */

function token(text, type = "punctuation") {
    return { text, type };
}

function isPathAtOrBelow(path, targetPath) {
    if (!Array.isArray(targetPath) || path.length < targetPath.length) return false;
    return targetPath.every((segment, index) => String(path[index]) === String(segment));
}

function primitiveToken(value) {
    if (typeof value === "string") return token(JSON.stringify(value), "string");
    if (typeof value === "number") return token(String(value), "number");
    if (typeof value === "boolean") return token(String(value), "boolean");
    if (value === null) return token("null", "null");
    return token(String(value), "punctuation");
}

function appendJsonValue(lines, value, depth, path, highlightPath, prefix = [], suffix = "") {
    const indentation = "  ".repeat(depth);
    const selected = isPathAtOrBelow(path, highlightPath);
    const parts = [...prefix];

    if (Array.isArray(value)) {
        if (value.length === 0) {
            lines.push({ tokens: [...parts, token("[]"), token(suffix)], selected });
            return;
        }
        lines.push({ tokens: [...parts, token("[")], selected });
        value.forEach((item, index) => {
            appendJsonValue(
                lines,
                item,
                depth + 1,
                [...path, index],
                highlightPath,
                [token(`${"  ".repeat(depth + 1)}`)],
                index < value.length - 1 ? "," : ""
            );
        });
        lines.push({ tokens: [token(indentation), token("]"), token(suffix)], selected });
        return;
    }

    if (value && typeof value === "object") {
        const entries = Object.entries(value);
        if (entries.length === 0) {
            lines.push({ tokens: [...parts, token("{}"), token(suffix)], selected });
            return;
        }
        lines.push({ tokens: [...parts, token("{")], selected });
        entries.forEach(([key, child], index) => {
            const keyPrefix = [
                token(`${"  ".repeat(depth + 1)}`),
                token(JSON.stringify(key), "key"),
                token(": ")
            ];
            appendJsonValue(
                lines,
                child,
                depth + 1,
                [...path, key],
                highlightPath,
                keyPrefix,
                index < entries.length - 1 ? "," : ""
            );
        });
        lines.push({ tokens: [token(indentation), token("}"), token(suffix)], selected });
        return;
    }

    lines.push({ tokens: [...parts, primitiveToken(value), token(suffix)], selected });
}

export function createJsonSchemaViewer(schema, highlightedPath = [], options = {}) {
    const pre = document.createElement("pre");
    pre.className = "inspection-json-viewer";
    pre.setAttribute("aria-label", options.ariaLabel ?? "JSON schema definition");

    const code = document.createElement("code");
    const lines = [];
    appendJsonValue(lines, schema, 0, [], highlightedPath);

    lines.forEach((line, index) => {
        const lineElement = document.createElement("span");
        lineElement.className = `inspection-json-line${line.selected ? " is-selected" : ""}`;
        lineElement.dataset.line = String(index + 1);
        for (const item of line.tokens) {
            const span = document.createElement("span");
            span.className = `inspection-json-token inspection-json-${item.type}`;
            span.textContent = item.text;
            lineElement.append(span);
        }
        code.append(lineElement);
    });

    pre.append(code);
    return pre;
}
