/* Domain Registry UI: all persisted Domain state comes from the repository.
 * Only an explicit Save commits edits. Database operations are
 * serialized; failed edits are retained for explicit retry or discard.
 */
import { activationErrors, createDomainRepository } from "./domainRepository.js";

const fieldLabels = Object.freeze({
    domainName: "Domain name",
    capability: "Capability",
    purpose: "Purpose",
    scope: "Scope",
    boundaries: "Boundaries",
    context: "Context"
});
const fieldNames = Object.keys(fieldLabels);
const editableFields = fieldNames.filter(key => key !== "domainName");
const lifecycle = {
    draft: { label: "Draft", state: "warning" },
    active: { label: "Active", state: "success" },
    inactive: { label: "Inactive", state: "neutral" }
};

export function statusForDomain(domain) {
    return Object.hasOwn(lifecycle, domain.status) ? lifecycle[domain.status] : { label: "Unknown", state: "error" };
}

export function createDomainRegistry({
    document,
    canOperate,
    ask,
    autoSaveEnabled = () => false,
    onSelectionChanged = () => {},
    onBusyChanged = () => {},
    onNavigationChanged = () => {},
    loadRepository = createDomainRepository
}) {
    const get = id => document.getElementById(id);
    const el = {
        count: get("domain-count"),
        refresh: get("domain-refresh-button"), createForm: get("domain-create-form"),
        newName: get("domain-new-name"), create: get("domain-create-button"),
        feedback: get("domain-feedback"), noSelection: get("domain-no-selection"),
        detail: get("domain-detail"), lifecycle: get("domain-lifecycle"),
        note: get("domain-editor-note"), activationStatus: get("domain-activation-status"),
        recovery: get("domain-recovery"), save: get("domain-save-button"), discard: get("domain-discard-button"),
        activate: get("domain-activate-button"), deactivate: get("domain-deactivate-button"), reactivate: get("domain-reactivate-button"),
        deleteButton: get("domain-delete-button"), deletePreview: get("domain-delete-preview"),
        deleteDescription: get("domain-delete-description"), deleteName: get("domain-delete-name"),
        deleteConfirm: get("domain-delete-confirm"), deleteCancel: get("domain-delete-cancel"),
        id: get("domain-id"), createdAt: get("domain-created-at"), updatedAt: get("domain-updated-at")
    };
    const inputs = Object.fromEntries(fieldNames.map(key => [key, get(`domain-field-${key}`)]));
    let repo = null;
    let domains = [];
    let selected = null; // Last confirmed persisted record, never mutated from inputs.
    let opened = false;
    let busy = false;
    let loaded = false;
    let generation = 0;
    let saveFailed = false;
    let writing = false;
    let deletion = null;

    function current(token = generation) {
        return opened && token === generation && canOperate();
    }
    function editable() {
        return selected?.status === "draft" || selected?.status === "active";
    }
    function edits() {
        if (!editable()) return {};
        return Object.fromEntries(editableFields
            .map(key => [key, inputs[key].value.trim()])
            .filter(([key, value]) => value !== (selected[key] ?? "")));
    }
    const dirty = () => Object.keys(edits()).length > 0;
    const pendingEdits = () => dirty() || saveFailed;

    function feedback(message = "", state = "neutral") {
        el.feedback.textContent = message;
        el.feedback.dataset.state = state;
    }
    function errorMessage(error) {
        if (error?.code?.includes("ConstraintValidationFailed")) {
            return "A uniqueness constraint rejected this write. Check that the Domain name is unique.";
        }
        return error?.message ?? String(error);
    }

    function missingFields(domain) {
        // Repository owns the required-field rule. Translate its messages for display.
        return activationErrors(domain).map(message =>
            fieldLabels[message.split(" ")[0]] ?? message);
    }

    function updateControls() {
        const available = current() && !!repo;
        const unsaved = pendingEdits();
        const usable = available && loaded && !busy;
        el.refresh.disabled = !available || busy;
        el.create.disabled = !usable || unsaved;
        el.newName.disabled = !usable;
        el.count.textContent = loaded ? `(${domains.length})` : "(—)";
        const pending = edits();
        for (const key of fieldNames) {
            inputs[key].readOnly = key === "domainName" || !usable || !editable();
            inputs[key].dataset.unsaved = Object.hasOwn(pending, key) ? "true" : "false";
        }
        el.recovery.hidden = !unsaved;
        el.save.textContent = saveFailed ? "Retry save" : "Save changes";
        el.save.disabled = !usable || !dirty();
        // A failed commit may have reached the server. Offer an explicit reload.
        el.discard.hidden = !saveFailed;
        el.discard.disabled = !usable || !saveFailed;
        const status = selected?.status;
        const missing = selected ? missingFields(selected) : [];
        el.activate.hidden = status !== "draft";
        el.deactivate.hidden = status !== "active";
        el.reactivate.hidden = status !== "inactive";
        el.deleteButton.hidden = status !== "inactive";
        el.deleteButton.disabled = !usable || unsaved || status !== "inactive" || !!deletion;
        el.deletePreview.hidden = !deletion;
        el.deleteName.disabled = !usable;
        el.deleteCancel.disabled = !usable;
        el.deleteConfirm.disabled = !usable || !deletion || el.deleteName.value !== deletion.domainName;
        el.activate.disabled = !usable || unsaved || status !== "draft" || missing.length > 0;
        el.deactivate.disabled = !usable || unsaved || status !== "active";
        el.reactivate.disabled = !usable || unsaved || status !== "inactive" || missing.length > 0;
        if (unsaved) {
            el.activationStatus.textContent = "Save or discard pending edits before changing lifecycle.";
        }
        else if (status === "draft") {
            el.activationStatus.textContent = missing.length
                ? `Required for activation: ${missing.join(", ")}.`
                : "Required descriptions complete. Activate to make this Domain available for normal work.";
        }
        else if (status === "active") {
            el.activationStatus.textContent = "Available for normal work. Deactivation retains the Domain for read-only inspection.";
        }
        else if (status === "inactive") {
            el.activationStatus.textContent = missing.length
                ? `Cannot reactivate: missing ${missing.join(", ")}. Inspect the database integrity.`
                : "Read-only. Reactivate to restore normal working capability.";
        }
        else el.activationStatus.textContent = "";
        onNavigationChanged({
            loaded, domains: loaded ? orderedDomains() : [],
            selected,
            enabled: usable && !unsaved,
            canPrompt: usable && unsaved
        });
    }

    function setBusy(value) {
        busy = value;
        updateControls();
        onBusyChanged(value);
    }

    function orderedDomains() {
        return [...domains].sort((a, b) => String(a.domainName ?? "").localeCompare(String(b.domainName ?? "")));
    }

    function renderSelection(domain) {
        deletion = null;
        el.deleteName.value = "";
        selected = domain ?? null;
        saveFailed = false;
        el.noSelection.hidden = !!selected;
        el.detail.hidden = !selected;
        el.lifecycle.hidden = !selected;
        for (const key of fieldNames) inputs[key].value = selected?.[key] ?? "";
        el.id.textContent = selected?.domainId ?? "";
        el.createdAt.textContent = selected?.createdAt?.toString() ?? "—";
        el.updatedAt.textContent = selected?.updatedAt?.toString() ?? "—";
        el.lifecycle.textContent = selected ? statusForDomain(selected).label : "";
        el.lifecycle.dataset.state = selected ? statusForDomain(selected).state : "neutral";
        el.note.textContent = selected?.status === "inactive"
            ? "Inactive Domains are read-only."
            : editable() ? "Use Auto-save below the address to choose whether the Workbench asks before saving." : "Unknown lifecycle state. This Domain is read-only.";
        updateControls();
        onSelectionChanged(selected);
    }

    function upsert(domain) {
        const index = domains.findIndex(item => item.domainId === domain.domainId);
        if (index < 0) domains.push(domain);
        else domains[index] = domain;
        renderSelection(domain);
    }

    function canStart({ allowEdits = false, requireLoaded = true } = {}) {
        return current() && !!repo && !busy && (!requireLoaded || loaded) && (allowEdits || !pendingEdits());
    }

    // A navigation reset invalidates outstanding responses; a stale response
    // must not repopulate a different connection's workspace.
    async function operation(message, work, { onError, writes = false, ...options } = {}) {
        if (!canStart(options)) return;
        const token = generation;
        writing = writes;
        setBusy(true);
        feedback(message, "working");
        try {
            await work(token);
        }
        catch (error) {
            if (current(token)) {
                const detail = onError?.(error);
                feedback(typeof detail === "string" ? detail : errorMessage(error), "error");
            }
        }
        finally {
            if (current(token)) {
                writing = false;
                setBusy(false);
            }
        }
    }

    async function refresh(preferredId = selected?.domainId) {
        await operation("Loading Domains…", async token => {
            const result = await repo.list();
            if (!current(token)) return;
            domains = result;
            loaded = true;
            renderSelection(domains.find(domain => domain.domainId === preferredId) ?? null);
            feedback(`${domains.length} Domain${domains.length === 1 ? "" : "s"} loaded.`, "success");
        }, { requireLoaded: false });
    }

    function selectCollection() {
        if (!canStart() || !selected) return;
        renderSelection(null);
        feedback();
    }

    async function select(id, { expectedName } = {}) {
        if (id === selected?.domainId) return;
        await operation("Loading Domain…", async token => {
            const domain = await repo.get(id);
            if (!current(token)) return;
            if (!domain) {
                domains = domains.filter(item => item.domainId !== id);
                updateControls();
                feedback("The selected Domain no longer exists. Refresh the registry.", "warning");
                return;
            }
            if (expectedName !== undefined && domain.domainName !== expectedName) {
                feedback("Domain name changed. Refresh the registry.", "warning");
                return;
            }
            upsert(domain);
            feedback();
            if (expectedName === undefined) inputs.domainName.focus();
        });
    }

    async function create(event) {
        event.preventDefault();
        if (!canStart()) return;
        const name = el.newName.value.trim();
        if (!name) {
            feedback("Enter a Domain name.", "warning");
            el.newName.focus();
            return;
        }
        await operation("Creating draft Domain…", async token => {
            const domain = await repo.create({ domainName: name });
            if (!current(token)) return;
            el.newName.value = "";
            upsert(domain);
            feedback("Draft Domain created and saved.", "success");
            inputs.capability.focus();
        }, { writes: true });
    }

    async function saveChanges() {
        if (!canStart({ allowEdits: true }) || !editable()) return;
        const changes = edits();
        if (!Object.keys(changes).length) {
            for (const key of fieldNames) inputs[key].value = selected[key] ?? "";
            updateControls();
            return;
        }
        if (selected.status === "active") {
            const missing = missingFields({ ...selected, ...changes });
            if (missing.length) {
                saveFailed = true;
                feedback(`An active Domain must retain its required descriptions: ${missing.join(", ")}.`, "error");
                updateControls();
                return;
            }
        }
        const id = selected.domainId;
        await operation("Saving Domain changes…", async token => {
            const domain = await repo.update(id, changes);
            if (!current(token)) return;
            upsert(domain);
            feedback("Changes saved to Neo4j.", "success");
        }, {
            allowEdits: true,
            writes: true,
            onError: () => { saveFailed = true; }
        });
    }

    async function discardChanges() {
        if (!canStart({ allowEdits: true }) || !saveFailed) return;
        const id = selected.domainId;
        await operation("Reloading persisted Domain…", async token => {
            const domain = await repo.get(id);
            if (!current(token)) return;
            if (domain) upsert(domain);
            else {
                domains = domains.filter(item => item.domainId !== id);
                renderSelection(null);
            }
            feedback(domain ? "Persisted Domain reloaded." : "Domain no longer exists.", domain ? "success" : "warning");
        }, {
            allowEdits: true,
            onError: error => {
                // The user explicitly chose to discard locally buffered text.
                // If the database is unreachable, do not restore a possibly
                // stale snapshot or trap the user in the operational screen.
                domains = [];
                loaded = false;
                renderSelection(null);
                return `Local edits discarded, but the persisted Domain could not be reloaded: ${errorMessage(error)} Refresh or return to connection settings.`;
            }
        });
    }

    async function transition(method, from, to) {
        if (!canStart() || selected?.status !== from) return;
        if (to === "active") {
            const missing = missingFields(selected);
            if (missing.length) {
                feedback(`Required for activation: ${missing.join(", ")}.`, "warning");
                return;
            }
        }
        const id = selected.domainId;
        await operation(`Changing Domain lifecycle to ${to}…`, async token => {
            const domain = await repo[method](id);
            if (!current(token)) return;
            upsert(domain);
            feedback(`Domain is now ${to}.`, "success");
        }, { writes: true });
    }

    async function previewDeletion() {
        if (!canStart() || selected?.status !== "inactive" || deletion) return;
        await operation("Checking deletion eligibility…", async token => {
            const domain = await repo.deletionPreview(selected.domainId);
            if (!current(token)) return;
            deletion = domain;
            el.deleteName.value = "";
            el.deleteDescription.textContent = `Permanently delete ${domain.domainName} (${domain.domainId})? Preview: 1 Domain node, 0 relationships, 0 owned child nodes. This cannot be undone.`;
            feedback("Review the deletion preview and confirm the Domain name.", "warning");
        });
    }
    async function confirmDeletion() {
        if (!canStart() || !deletion || selected?.domainId !== deletion.domainId || selected.status !== "inactive" || el.deleteName.value !== deletion.domainName) return;
        const { domainId, domainName } = deletion;
        await operation("Deleting Domain…", async token => {
            await repo.deleteDomain(domainId, domainName);
            if (!current(token)) return;
            domains = domains.filter(domain => domain.domainId !== domainId);
            renderSelection(null);
            feedback(`Domain ${domainName} permanently deleted.`, "success");
            try {
                const result = await repo.list();
                if (!current(token)) return;
                domains = result;
                updateControls();
            } catch (error) {
                if (current(token)) feedback(`Domain deleted, but registry refresh failed: ${errorMessage(error)}`, "warning");
            }
        }, { writes: true, onError: () => { deletion = null; el.deleteName.value = ""; } });
    }
    el.deleteButton.addEventListener("click", () => void previewDeletion());
    el.deleteName.addEventListener("input", updateControls);
    el.deleteConfirm.addEventListener("click", () => void confirmDeletion());
    el.deleteCancel.addEventListener("click", () => {
        if (!canStart()) return;
        deletion = null;
        el.deleteName.value = "";
        feedback("Deletion cancelled.");
        updateControls();
    });

    let deciding = false;
    async function resolveEdits(nextFocus = null) {
        if (!pendingEdits()) return true;
        if (busy || deciding || !current()) return false;
        deciding = true;
        const token = generation;
        const keys = Object.keys(edits());
        const source = inputs[keys[0]] ?? inputs.domainName;
        const description = keys.map(key => fieldLabels[key]).join(", ");
        const prompt = saveFailed
            ? `The last save for ${selected.domainName} was not confirmed. Cancel keeps your edits. Discard reloads the stored Domain.`
            : `Save changes to ${description} in ${selected.domainName}? Cancel keeps you here. Discard restores the last saved value.`;
        try {
            // An uncertain write must never be retried implicitly.
            const choice = autoSaveEnabled() && !saveFailed
                ? "save"
                : await ask(prompt, { canSave: keys.length > 0 });
            if (!current(token)) return false;
            if (choice === "save") await saveChanges();
            if (choice === "discard") {
                if (saveFailed) await discardChanges();
                else {
                    for (const key of keys) inputs[key].value = selected[key] ?? "";
                    feedback("Changes discarded.");
                    updateControls();
                }
            }
            if (!current(token) || !loaded) return false;
            if (choice === "cancel" || pendingEdits()) {
                source.focus();
                return false;
            }
            nextFocus?.focus();
            return true;
        } finally {
            deciding = false;
        }
    }

    for (const key of editableFields) {
        inputs[key].addEventListener("input", () => {
            if (!current() || busy || !editable()) return;
            if (!saveFailed) feedback(dirty() ? "Unsaved changes." : "");
            updateControls();
        });
        inputs[key].addEventListener("blur", event => {
            if (!current() || busy || deciding || !pendingEdits()) return;
            void resolveEdits(event.relatedTarget);
        });
    }
    el.createForm.addEventListener("submit", event => void create(event));
    el.refresh.addEventListener("click", () => void refresh());
    el.save.addEventListener("click", () => void saveChanges());
    el.discard.addEventListener("click", () => void discardChanges());
    el.activate.addEventListener("click", () => void transition("activate", "draft", "active"));
    el.deactivate.addEventListener("click", () => void transition("deactivate", "active", "inactive"));
    el.reactivate.addEventListener("click", () => void transition("reactivate", "inactive", "active"));

    async function open(client, preferredId = null) {
        if (opened || !canOperate()) return;
        opened = true;
        onSelectionChanged(null);
        const token = ++generation;
        setBusy(true);
        feedback("Loading Domains…", "working");
        try {
            const repository = await loadRepository(client);
            if (!current(token)) return;
            repo = repository;
        }
        catch (error) {
            if (current(token)) feedback(`Domain repository unavailable: ${errorMessage(error)}`, "error");
        }
        finally {
            if (current(token)) setBusy(false);
        }
        if (current(token) && repo) await refresh(preferredId);
    }

    function close({ force = false } = {}) {
        if (!force && opened && (busy || pendingEdits())) {
            if (pendingEdits() && !busy) feedback("Save or discard pending edits before leaving the Domain Registry.", "warning");
            return false;
        }
        ++generation;
        opened = false;
        repo = null;
        domains = [];
        selected = null;
        deletion = null;
        el.deleteName.value = "";
        loaded = false;
        saveFailed = false;
        writing = false;
        el.newName.value = "";
        el.noSelection.hidden = false;
        el.detail.hidden = true;
        el.lifecycle.hidden = true;
        for (const key of fieldNames) inputs[key].value = "";
        el.id.textContent = el.createdAt.textContent = el.updatedAt.textContent = "";
        feedback();
        setBusy(false);
        updateControls();
        return true;
    }

    return Object.freeze({ open, close, select, selectCollection, resolveEdits, hasPendingChanges: () => opened && (pendingEdits() || writing) });
}
