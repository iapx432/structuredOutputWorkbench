import { resolveInspectionEntity } from "./inspectionDataResolver.js";
import { getInspectionFormatter } from "./inspectionFormatterRegistry.js";

function createMessage(container, className, message) {
    const article = document.createElement("article");
    article.className = className;
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    article.append(paragraph);
    container.replaceChildren(article);
}

/** Coordinate semantic selections, data resolution and formatter rendering. */
export function createInspectionController(container, options = {}) {
    const resolver = options.resolver ?? resolveInspectionEntity;
    const formatterLookup = options.formatterLookup ?? getInspectionFormatter;
    let currentSelection = null;
    let destroyed = false;

    function clear() {
        currentSelection = null;
        if (container) {
            container.dataset.entityType = "";
            createMessage(container, "inspection-empty-state", "Select an Interpretation element to inspect its details and supporting evidence.");
        }
    }

    function inspect(selection, context = {}) {
        if (destroyed || !container) return null;
        if (!selection) {
            clear();
            return null;
        }

        try {
            const resolved = resolver(selection, context);
            const formatter = formatterLookup(selection.entityType);
            if (typeof formatter !== "function") {
                throw new Error(`No inspection formatter is available for '${selection.entityType}'.`);
            }
            const content = formatter(resolved);
            if (!content) throw new Error(`The '${selection.entityType}' inspection formatter returned no content.`);
            container.replaceChildren(content);
            container.dataset.entityType = selection.entityType;
            currentSelection = { entityType: selection.entityType, entityId: selection.entityId };
            return resolved;
        }
        catch (error) {
            container.dataset.entityType = selection.entityType ?? "";
            createMessage(container, "inspection-error-state", `Inspection could not be rendered: ${error.message}`);
            currentSelection = { entityType: selection.entityType, entityId: selection.entityId };
            return null;
        }
    }

    clear();

    return {
        inspect,
        clear,
        get selection() {
            return currentSelection ? { ...currentSelection } : null;
        },
        destroy() {
            destroyed = true;
            currentSelection = null;
        }
    };
}
