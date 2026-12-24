/* =========================================
   A3 application entry point

   Permanent opening screen; explicit entry to the operational workspace.
   No A2 application modules or graph repositories are imported here.
========================================= */

import {
    A3_DATABASE_NAME,
    A3_SETTINGS_STORAGE_KEY,
    createDefaultA3Settings,
    loadA3Settings,
    saveA3Settings,
    validateA3Settings
} from "./config/settings.js";
import { applyA3GraphMigrations, readA3GraphStatus } from "./graph/graphSchema.js";
import { loadA3Migrations } from "./graph/migrationCatalog.js";
import { createDomainRegistry, statusForDomain } from "./domain/domainRegistry.js";
import { createUnsavedChanges } from "./ui/unsavedChanges.js";
import { createCollectionViews } from "./ui/collectionViews.js";
import { createAddressBar, resolveAddress, assetPathPart, assetTypeSummary } from "./ui/workbenchAddress.js";
import { createBreadcrumb } from "./ui/breadcrumb.js";
import { assetTypes } from "./asset/assetTypeRegistry.js";
import { createAssetWorkspace } from "./asset/assetWorkspace.js";

// Dependency injection allows the opening screen lifecycle to be tested without a live database.
export function startA3Application({
    document,
    window,
    storage = globalThis.localStorage,
    loadClient = async () => (await import("./graph/neo4jDriver.js")).neo4jClient,
    loadMigrations = loadA3Migrations,
    loadDomainRepository
}) {
    const elements = {
        openingScreen: document.getElementById("opening-screen"),
        workspaceScreen: document.getElementById("workspace-screen"),
        workspaceHeading: document.getElementById("workspace-heading"),
        breadcrumb: document.getElementById("workbench-breadcrumb"),
        licences: document.getElementById("licences"),
        licencesLink: document.getElementById("licences-link"),
        connectionForm: document.getElementById("connection-form"),
        url: document.getElementById("neo4j-url"),
        instanceName: document.getElementById("neo4j-instance-name"),
        databaseName: document.getElementById("neo4j-database-name"),
        userName: document.getElementById("neo4j-user-name"),
        password: document.getElementById("neo4j-password"),
        connectButton: document.getElementById("connect-button"),
        disconnectButton: document.getElementById("disconnect-button"),
        connectionStatus: document.getElementById("connection-status"),
        serverDetails: document.getElementById("server-details"),
        applyButton: document.getElementById("apply-migrations-button"),
        verifyButton: document.getElementById("verify-graph-button"),
        graphStatus: document.getElementById("graph-status"),
        graphDetails: document.getElementById("graph-details"),
        appliedVersion: document.getElementById("applied-version"),
        availableVersion: document.getElementById("available-version"),
        outstandingMigrations: document.getElementById("outstanding-migrations"),
        continueButton: document.getElementById("continue-button"),
        continueStatus: document.getElementById("continue-status"),
        returnButton: document.getElementById("return-button"),
        activity: document.getElementById("activity-log")
    };
    const connectionFields = [elements.url, elements.instanceName, elements.userName, elements.password];

    let neo4jClient = null;
    let connected = false;
    let connectedFingerprint = null;
    let graphReady = false;
    let migrationAllowed = false;
    let busy = false;
    // Application-level Domain selection; a registry response updates it only
    // after the persisted record is confirmed. Other future facilities can use it.
    let selectedDomain = null;
    const breadcrumb = createBreadcrumb({
        document, window,
        track: document.getElementById("breadcrumb-track"),
        popup: document.getElementById("breadcrumb-children")
    });
    const ask = createUnsavedChanges({ document });
    const assetWorkspace = createAssetWorkspace({ document });
    // Domain collections are application-defined working contexts, not graph nodes.
    // Logical paths use singular nouns independently of menu labels and registry keys.
    const domainCollections = [
        { key: "assets", pathPart: "asset", label: "Assets", icon: "asset", description: "Reusable design material that defines what the model is expected to understand, produce and do. Assets can be selected when assembling an Experiment; they are distinct from the input being investigated and the evidence produced by execution." },
        { key: "texts", pathPart: "text", label: "Texts", icon: "texts", description: "The source material to be interpreted: questions, instructions, requests or other input text. Texts can be reused across experiments, with each Experiment choosing its own corpus and the role of each Text within it. Unlike Examples, these are inputs to the investigation rather than demonstrations of how to interpret." },
        { key: "experiments", pathPart: "experiment", label: "Experiments", icon: "experiments", description: "A controlled investigation of how structured interpretation behaves under chosen conditions. An Experiment brings together the selected assets, input corpus and model or execution configuration. Sealing freezes those conditions so that repeated executions, comparisons and analysis can be traced back to the same experimental definition." }
    ];
    const address = createAddressBar({ document, window, navigate: navigateAddress,
        getDomains: () => domainNavigation.domains, collections: domainCollections });
    const folders = createCollectionViews(document, window);
    const domainActions = document.getElementById("domain-actions-panel");
    const domainDetails = document.getElementById("domain-detail-panel");
    const emptyCollection = document.getElementById("empty-domain-collection");
    const emptyHeading = document.getElementById("empty-collection-heading");
    const emptyNote = document.getElementById("empty-collection-note");
    let childContext = null;
    let domainNavigation = { domains: [], selected: null, enabled: false };
    // Save the preference separately so it never changes the connection fingerprint.
    const autoSave = document.getElementById("auto-save");
    const preferenceKey = A3_SETTINGS_STORAGE_KEY + ".autoSave";
    try {
        autoSave.checked = storage.getItem(preferenceKey) === "true";
    } catch {
        autoSave.checked = false; // Ask if a stored preference cannot be read.
    }
    // Clicking the preference is not a request to leave or commit the current edit.
    const autoSaveOption = document.getElementById("auto-save-option");
    autoSaveOption.addEventListener("mousedown", event => {
        if (event.button === 0) event.preventDefault();
    });
    autoSaveOption.addEventListener("click", event => {
        if (event.target === autoSave) return;
        event.preventDefault();
        autoSave.click();
    });
    autoSave.addEventListener("change", () => {
        try {
            storage.setItem(preferenceKey, String(autoSave.checked));
        } catch {
            const status = document.getElementById("address-status");
            status.dataset.state = "error";
            status.textContent = "Auto-save preference applies to this page only. Browser storage unavailable.";
        }
    });
    const domainRegistry = createDomainRegistry({
        autoSaveEnabled: () => autoSave.checked,
        document,
        ask,
        canOperate: () => !elements.workspaceScreen.hidden && canEnterWorkspace(),
        onSelectionChanged: domain => {
            selectedDomain = domain;
        },
        onBusyChanged: value => { elements.returnButton.disabled = value; },
        onNavigationChanged: renderDomainBreadcrumb,
        loadRepository: loadDomainRepository
    });

    const previewFields = ["asset-field-name", "asset-field-description"].map(id => document.getElementById(id));
    const newName = document.getElementById("domain-new-name");
    const previewDirty = () => !!childContext?.typeKey && previewFields.some(field => field.value);
    const previewPrompt = "This Asset editor is a preview and cannot save entries. Discard the preview text and leave?";
    function leavePreview(action) {
        if (!previewDirty()) return action();
        return ask(previewPrompt).then(choice => {
            if (choice === "discard") return action();
            previewFields.find(field => field.value)?.focus();
        });
    }

    // For pointer navigation keep focus in the editor until the requested action
    // is known. A save can replace breadcrumb buttons, so resume on the new one.
    function pendingButton(event) {
        if (!domainNavigation.canPrompt) return null;
        // Resume only known navigation controls. Never replay a lifecycle action.
        return event.target.closest("#breadcrumb-track button, #return-button, #licences-link, #working-context-path, #domain-refresh-button");
    }
    window.addEventListener("mousedown", event => {
        if (event.button === 0 && (pendingButton(event) || event.target.closest("#domain-recovery button"))) {
            event.preventDefault();
        }
    }, true);
    window.addEventListener("click", async event => {
        const button = pendingButton(event);
        if (!button) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const location = button.dataset.location;
        if (!await domainRegistry.resolveEdits()) return;
        if (location === undefined) button.click();
        else {
            // Let the editor shrink and scroll settle before opening a menu
            // that normally closes on any scroll.
            const track = document.getElementById("breadcrumb-track");
            const selector = button.classList.contains("breadcrumb-chevron")
                ? ".breadcrumb-chevron" : ".breadcrumb-locality";
            const destination = track.children[location]?.querySelector(selector);
            destination?.focus({ preventScroll: true });
            window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
                if (destination && document.activeElement === destination) destination.click();
            }));
        }
    }, true);

    // Fixed type localities come from application code; named Domains come
    // from the graph. The collection/type localities are real working contexts
    // but not graph nodes. No named child entities exist in this schema milestone.
    function renderDomainBreadcrumb(snapshot) {
        domainNavigation = snapshot;
        const { domains, selected, enabled } = snapshot;
        if (childContext && childContext.domainId !== selected?.domainId) childContext = null;

        function leaveChildContext() {
            childContext = null;
            address.reset();
            renderDomainBreadcrumb(domainNavigation);
        }
        function navigateDomain(id) {
            if (!domainNavigation.enabled) return;
            leaveChildContext();
            if (id !== domainNavigation.selected?.domainId) void domainRegistry.select(id);
        }
        function navigateCollection(key, typeKey = null) {
            const current = domainNavigation;
            if (!current.enabled || current.selected?.domainId !== selected?.domainId || !selected) return;
            address.reset();
            childContext = { domainId: selected.domainId, key, typeKey };
            renderDomainBreadcrumb(current);
        }
        const typeItem = (type, inPicker = false) => ({
            pathPart: assetPathPart(type.assetType),
            id: `asset-type:${type.assetType}`,
            label: type.label,
            text: inPicker ? type.label : undefined,
            description: `${type.label}: ${type.description}`,
            icon: type.icon,
            summary: assetTypeSummary(type),
            navigate: () => childContext?.typeKey === type.assetType
                ? navigateCollection("assets", type.assetType)
                : leavePreview(() => navigateCollection("assets", type.assetType))
        });
        const collectionItem = (collection, inPicker = false) => ({
            pathPart: collection.pathPart,
            id: collection.key === "assets" ? "asset-collection" : `${collection.key}-collection`,
            label: collection.label,
            text: inPicker ? collection.label : undefined,
            icon: `./assets/icons/icon-concept-${collection.icon}.svg#glyph`,
            description: `${collection.label}: ${collection.description}`,
            ...(collection.key === "assets" ? {
                childrenLabel: "Select an Asset Type",
                children: assetTypes.map(type => typeItem(type, true))
            } : {}),
            navigate: () => leavePreview(() => navigateCollection(collection.key))
        });
        const domainItem = domain => ({
            pathPart: domain.domainName,
            id: domain.domainId,
            label: domain.domainName,
            text: domain.domainName,
            description: domain.capability?.trim() ? `Capability: ${domain.capability.trim()}` : "Capability not yet defined.",
            status: statusForDomain(domain),
            navigate: () => leavePreview(() => navigateDomain(domain.domainId))
        });
        const path = [{
            pathPart: "domain",
            id: "domain-collection",
            label: "Domains",
            icon: "./assets/icons/icon-concept-domain.svg#glyph",
            description: "Domains: A Domain defines a bounded application capability: what is being investigated, why, and where its responsibilities end. It is the outer unit of containment for Assets, Texts and Experiments, keeping work for different capabilities separate.",
            childrenLabel: "Select a Domain",
            children: domains.map(domainItem),
            navigate: () => leavePreview(() => {
                if (!domainNavigation.enabled) return;
                leaveChildContext();
                domainRegistry.selectCollection();
            })
        }];
        if (selected) path.push({
            ...domainItem(selected),
            childrenLabel: "Select a working context within this Domain",
            children: domainCollections.map(collection => collectionItem(collection, true))
        });
        const collection = domainCollections.find(item => item.key === childContext?.key);
        const isAssets = collection?.key === "assets";
        if (collection) {
            path.push(collectionItem(collection));
            if (isAssets) {
                const type = assetTypes.find(entry => entry.assetType === childContext.typeKey);
                if (type) path.push(typeItem(type));
            }
        }
        domainActions.hidden = domainDetails.hidden = !!collection;
        assetWorkspace.render(isAssets ? selected : null, childContext?.typeKey, enabled);
        emptyCollection.hidden = !collection || isAssets;
        emptyHeading.textContent = collection?.label ?? "";
        emptyNote.textContent = collection
            ? `No ${collection.label} yet. Creation and persistence are not enabled.`
            : "";
        folders.render(path, snapshot);
        breadcrumb.setPath(path, { enabled: enabled || snapshot.canPrompt });
        address.update(path, enabled);
        renderPathVisibility();
    }

    async function navigateAddress(text) {
        if (!domainNavigation.enabled || !canEnterWorkspace() || elements.workspaceScreen.hidden) {
            throw new Error("Wait for loading to finish and save or discard pending Domain edits before navigating.");
        }
        // Validate the whole destination before changing the current editor.
        const target = resolveAddress(text, domainNavigation.domains, domainCollections);
        const { domain, key, typeKey = null } = target;
        if (previewDirty() && (childContext.domainId !== domain?.domainId || childContext.typeKey !== typeKey)
            && await ask(previewPrompt) !== "discard") {
            return null;
        }
        if (!domain) domainRegistry.selectCollection();
        else if (domain.domainId !== domainNavigation.selected?.domainId) {
            await domainRegistry.select(domain.domainId, { expectedName: domain.domainName });
        }
        if (!domainNavigation.enabled || domainNavigation.selected?.domainId !== domain?.domainId) {
            throw new Error("Could not open this Domain. Refresh the registry and try again.");
        }
        childContext = key ? { domainId: domain.domainId, key, typeKey } : null;
        renderDomainBreadcrumb(domainNavigation);
        return target;
    }

    function renderPathVisibility() {
        address.visible(!elements.workspaceScreen.hidden);
    }

    function clearDomainSession() {
        domainRegistry.close({ force: true });
        selectedDomain = null;
        renderPathVisibility();
    }


    function setStatus(target, message, state = "neutral") {
        target.textContent = message;
        target.dataset.state = state;
    }

    function readSettingsFromForm() {
        return {
            ...createDefaultA3Settings(),
            neo4j: {
                url: elements.url.value.trim(),
                instanceName: elements.instanceName.value.trim(),
                databaseName: A3_DATABASE_NAME,
                userName: elements.userName.value.trim(),
                password: elements.password.value
            }
        };
    }

    function settingsFingerprint(settings) {
        return JSON.stringify(settings.neo4j);
    }

    function populateForm(settings) {
        elements.url.value = settings.neo4j.url;
        elements.instanceName.value = settings.neo4j.instanceName;
        elements.databaseName.value = A3_DATABASE_NAME;
        elements.userName.value = settings.neo4j.userName;
        elements.password.value = settings.neo4j.password;
    }

    function isCurrentConnection() {
        return connected && connectedFingerprint === settingsFingerprint(readSettingsFromForm());
    }

    function canEnterWorkspace() {
        return !busy && isCurrentConnection() && graphReady;
    }

    function resetGraphStatus(message = "Connect to Neo4j to check the A3 graph schema.") {
        clearDomainSession();
        graphReady = false;
        migrationAllowed = false;
        clearVersionDisplay();
        setStatus(elements.graphStatus, "Not checked");
        elements.graphDetails.textContent = message;
    }

    function updateControls() {
        const current = isCurrentConnection();
        elements.connectButton.disabled = busy || current;
        elements.disconnectButton.disabled = busy || !connected;
        elements.applyButton.disabled = busy || !current || !migrationAllowed;
        elements.verifyButton.disabled = busy || !current;
        elements.continueButton.disabled = !canEnterWorkspace();
        for (const field of connectionFields) field.disabled = busy;

        if (connected && !current) {
            resetGraphStatus("Reconnect using the current settings before inspecting the graph.");
            setStatus(elements.connectionStatus, "Connection settings changed. Reconnect before using the graph.", "warning");
        }
        else if (current && !busy && elements.connectionStatus.dataset.state === "warning") {
            setStatus(elements.connectionStatus, `Connected to ${A3_DATABASE_NAME}.`, "success");
            if (!graphReady) resetGraphStatus("Verify the graph again before continuing.");
        }

        elements.continueStatus.textContent = canEnterWorkspace()
            ? "Connection and A3 graph verified. The workbench is ready."
            : "A verified database connection and a fully migrated graph schema are required.";
        // Never leave the operational workspace visible with an invalid session.
        if (!canEnterWorkspace() && !elements.workspaceScreen.hidden) showOpeningScreen({ force: true });
        renderPathVisibility();
    }

    function logActivity(message, state = "neutral") {
        const item = document.createElement("div");
        item.className = "activity-item";
        item.dataset.state = state;

        const time = document.createElement("time");
        time.dateTime = new Date().toISOString();
        time.textContent = new Date().toLocaleTimeString();

        const text = document.createElement("span");
        text.textContent = message;
        item.append(time, text);
        elements.activity.prepend(item);
    }

    function displayServerInfo(serverInfo) {
        const parts = [serverInfo?.agent, serverInfo?.address]
            .filter(value => typeof value === "string" && value.length > 0);
        elements.serverDetails.textContent = parts.join(" · ") || "Neo4j connection verified.";
    }

    function clearVersionDisplay() {
        for (const element of [elements.appliedVersion, elements.availableVersion, elements.outstandingMigrations]) {
            element.textContent = "—";
        }
    }

    function displayGraphStatus(status) {
        graphReady = status.compatible === true;
        if (!graphReady) clearDomainSession();
        migrationAllowed = status.canMigrate === true;
        const labels = {
            ready: "Ready",
            uninitialised: "Initialisation required",
            "migration-required": "Migration required",
            newer: "Database schema newer",
            "consistency-error": "Database consistency error"
        };
        const state = graphReady ? "success" : migrationAllowed ? "warning" : "error";
        setStatus(elements.graphStatus, labels[status.state], state);
        elements.graphDetails.textContent = status.message;
        elements.appliedVersion.textContent = status.appliedVersion === null
            ? (status.state === "uninitialised" ? "None" : "Unknown")
            : String(status.appliedVersion);
        elements.availableVersion.textContent = String(status.availableVersion);
        elements.outstandingMigrations.textContent = graphReady ? "0" : migrationAllowed
            ? String(status.availableVersion - (status.appliedVersion ?? -1)) : "—";
        logActivity(status.message, state);
    }

    async function readGraph() {
        graphReady = false;
        migrationAllowed = false;
        clearVersionDisplay();
        setStatus(elements.graphStatus, "Checking graph schema…", "working");
        try {
            const migrations = await loadMigrations();
            displayGraphStatus(await readA3GraphStatus(neo4jClient, migrations));
        }
        catch (error) {
            clearDomainSession();
            setStatus(elements.graphStatus, "Verification failed", "error");
            elements.graphDetails.textContent = error.message;
            logActivity(`A3 graph verification failed: ${error.message}`, "error");
        }
    }

    async function connectToA3Database() {
        if (busy || isCurrentConnection() || !elements.workspaceScreen.hidden) return;
        const settings = readSettingsFromForm();
        const validation = validateA3Settings(settings);
        if (!validation.valid) {
            setStatus(elements.connectionStatus, validation.errors.join(" "), "error");
            return;
        }

        busy = true;
        connected = false;
        connectedFingerprint = null;
        resetGraphStatus();
        elements.serverDetails.textContent = "No verified connection.";
        setStatus(elements.connectionStatus, "Connecting and testing…", "working");
        updateControls();

        try {
            // The pre-connection screen works without a CDN request.
            neo4jClient ??= await loadClient();
            const result = await neo4jClient.connect(settings);
            connected = true;
            connectedFingerprint = settingsFingerprint(settings);
            setStatus(elements.connectionStatus, `Connected to ${result.database}.`, "success");
            displayServerInfo(result.serverInfo);
            logActivity(`Connected to Neo4j database '${result.database}'.`, "success");

            try {
                saveA3Settings(settings, storage);
            }
            catch (error) {
                logActivity(`Connected, but browser settings could not be saved: ${error.message}`, "warning");
                elements.serverDetails.textContent += " · Settings not saved (see activity log).";
            }
            await readGraph();
        }
        catch (error) {
            connected = false;
            connectedFingerprint = null;
            resetGraphStatus();
            setStatus(elements.connectionStatus, error.message, "error");
            logActivity(error.message, "error");
        }
        finally {
            busy = false;
            updateControls();
        }
    }

    async function applyMigrations() {
        if (busy || !isCurrentConnection() || !migrationAllowed || !elements.workspaceScreen.hidden) return;
        busy = true;
        graphReady = false;
        migrationAllowed = false;
        setStatus(elements.graphStatus, "Applying graph migrations…", "working");
        updateControls();
        try {
            const migrations = await loadMigrations();
            const status = await applyA3GraphMigrations(neo4jClient, migrations, message => {
                elements.graphDetails.textContent = message;
                logActivity(message);
            });
            displayGraphStatus(status);
        }
        catch (error) {
            clearVersionDisplay();
            setStatus(elements.graphStatus, "Migration failed", "error");
            elements.graphDetails.textContent = error.message;
            logActivity(error.message, "error");
        }
        finally {
            busy = false;
            updateControls();
        }
    }

    async function verifyGraph() {
        if (busy || !isCurrentConnection() || !elements.workspaceScreen.hidden) return;
        busy = true;
        graphReady = false;
        updateControls();
        try {
            await readGraph();
        }
        finally {
            busy = false;
            updateControls();
        }
    }

    async function disconnect() {
        if (busy || !elements.workspaceScreen.hidden) return;
        busy = true;
        graphReady = false;
        updateControls();
        try {
            await neo4jClient?.close();
            setStatus(elements.connectionStatus, "Disconnected.");
            logActivity("Disconnected from Neo4j.");
        }
        catch (error) {
            setStatus(elements.connectionStatus, "Connection closed locally; driver close reported an error.", "warning");
            logActivity(`Neo4j driver close reported: ${error.message}`, "error");
        }
        finally {
            connected = false;
            connectedFingerprint = null;
            resetGraphStatus();
            elements.serverDetails.textContent = "No active connection.";
            busy = false;
            updateControls();
        }
    }

    function enterWorkspace() {
        if (!canEnterWorkspace() || !elements.workspaceScreen.hidden) return;
        elements.openingScreen.hidden = true;
        elements.workspaceScreen.hidden = false;
        elements.breadcrumb.hidden = false;
        elements.returnButton.hidden = false;
        renderPathVisibility();
        elements.workspaceHeading.focus();
        void domainRegistry.open(neo4jClient, selectedDomain?.domainId ?? null);
    }

    function leaveWorkspace(action) {
        if (elements.workspaceScreen.hidden) return action();
        return leavePreview(async () => {
            if (newName.value && await ask("The new Domain has not been created. Discard the name and leave?") !== "discard") {
                newName.focus();
                return;
            }
            action();
        });
    }

    function showOpeningScreen({ force = false } = {}) {
        if (!domainRegistry.close({ force })) return false;
        if (force) selectedDomain = null;
        elements.workspaceScreen.hidden = true;
        elements.breadcrumb.hidden = true;
        elements.returnButton.hidden = true;
        breadcrumb.close();
        elements.openingScreen.hidden = false;
        renderPathVisibility();
        return true;
    }

    function initialise() {
        const loaded = loadA3Settings(storage);
        populateForm(loaded.settings);
        if (loaded.error) {
            setStatus(elements.connectionStatus, loaded.error, "warning");
        }
        else if (loaded.exists && loaded.valid) {
            setStatus(elements.connectionStatus, "Saved A3 settings loaded. Connect to verify them.");
        }

        elements.connectionForm.addEventListener("submit", event => {
            event.preventDefault();
            void connectToA3Database();
        });
        elements.disconnectButton.addEventListener("click", () => void disconnect());
        elements.applyButton.addEventListener("click", () => void applyMigrations());
        elements.verifyButton.addEventListener("click", () => void verifyGraph());
        elements.continueButton.addEventListener("click", enterWorkspace);
        elements.returnButton.addEventListener("click", () => leaveWorkspace(() => {
            if (showOpeningScreen()) elements.continueButton.focus();
        }));
        elements.licencesLink.addEventListener("click", event => {
            event.preventDefault();
            leaveWorkspace(() => {
                if (!showOpeningScreen()) return;
                elements.licences.open = true;
                elements.licences.querySelector("summary").focus();
            });
        });
        for (const field of connectionFields) {
            field.addEventListener("input", updateControls);
        }

        updateControls();
        logActivity("A3 application loaded. A2 settings and database are not used.");
    }

    initialise();
    window.addEventListener("beforeunload", event => {
        if (domainRegistry.hasPendingChanges() || previewDirty() || newName.value) {
            event.preventDefault();
            event.returnValue = "";
        }
    });
    window.addEventListener("pagehide", () => {
        clearDomainSession();
        void neo4jClient?.close().catch(() => {});
    });
    window.addEventListener("pageshow", event => {
        if (!event.persisted) return;
        // A restored back/forward-cache page must verify a fresh connection.
        connected = false;
        connectedFingerprint = null;
        busy = false;
        resetGraphStatus();
        setStatus(elements.connectionStatus, "Reconnect to verify the database.");
        elements.serverDetails.textContent = "No active connection.";
        showOpeningScreen({ force: true });
        updateControls();
    });
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
    startA3Application({ document, window });
}
