import { assetTypes } from "./assetTypeRegistry.js";

// First navigation/identity-editor increment. There is deliberately no
// repository, local persistence or create operation until identity and the
// first type-defined draft revision can be created together.
export function createAssetWorkspace({ document }) {
    const get = id => document.getElementById(id);
    const panel = get("asset-workspace");
    const heading = get("asset-heading");
    const count = get("asset-count");
    const editor = get("asset-identity-editor");
    const note = get("asset-editor-note");
    const name = get("asset-field-name");
    const description = get("asset-field-description");
    let contextKey = null;

    function render(domain, typeKey, enabled) {
        const visible = !!domain;
        const type = assetTypes.find(entry => entry.assetType === typeKey);
        const key = visible ? JSON.stringify([domain.domainId, typeKey]) : null;
        if (key !== contextKey) {
            name.value = "";
            description.value = "";
            contextKey = key;
        }
        panel.hidden = !visible;
        heading.textContent = type?.label ?? "Asset Types";
        count.textContent = type ? "(0)" : "(" + assetTypes.length + ")";
        editor.hidden = !type;
        const inactive = domain?.status === "inactive";
        name.readOnly = description.readOnly = !enabled || inactive;
        note.textContent = inactive
            ? "Inactive Domain — read-only. Asset creation and persistence are not enabled yet."
            : "Editor preview only. Entries are not saved and are cleared when you leave this type. Creation requires an implemented revision content definition.";
    }

    return Object.freeze({ render });
}
