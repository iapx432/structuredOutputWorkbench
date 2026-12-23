/* =========================================
   Provider connection setup

   Keeps the local Neo4j and Ollama endpoints/credentials in the
   browser-local structuredOutputWorkbench settings object.
   The setup panel remains in the LLM Interaction scroll area after unlock,
   so users can scroll back to edit connections while new protocol entries
   naturally move it out of the visible area.
========================================= */

import {
    buildOllamaTagsUrl,
    createDefaultProviderSettings,
    loadProviderSettings,
    providerSettingsFingerprint,
    saveProviderSettings,
    validateLlmProviderSettings,
    validateNeo4jProviderSettings,
    validateProviderSettingsStructure
} from "../config/providerSettings.js";


const FIELD_IDS = Object.freeze({
    neo4j: {
        url: "neo4j-url",
        instanceName: "neo4j-instance-name",
        databaseName: "neo4j-database-name",
        userName: "neo4j-user-name",
        password: "neo4j-password"
    },
    llm: {
        url: "llm-url"
    }
});


function element(id) {
    return document.getElementById(id);
}


export function readConnectionSettingsFromForm() {
    const neo4j = Object.fromEntries(
        Object.entries(FIELD_IDS.neo4j).map(([key, id]) => [key, element(id)?.value ?? ""])
    );
    const llm = Object.fromEntries(
        Object.entries(FIELD_IDS.llm).map(([key, id]) => [key, element(id)?.value ?? ""])
    );

    return {
        version: 1,
        providers: { neo4j, llm }
    };
}


export function populateConnectionSettingsForm(settings) {
    for (const [key, id] of Object.entries(FIELD_IDS.neo4j)) {
        const field = element(id);
        if (field) field.value = settings?.providers?.neo4j?.[key] ?? "";
    }
    for (const [key, id] of Object.entries(FIELD_IDS.llm)) {
        const field = element(id);
        if (field) field.value = settings?.providers?.llm?.[key] ?? "";
    }
}


function setStatus(target, message, state = "neutral") {
    if (!target) return;
    target.textContent = message;
    target.dataset.state = state;
}


function setButtonBusy(button, busy, label, idleLabel) {
    if (!button) return;
    button.disabled = busy;
    button.textContent = busy ? label : idleLabel;
}


export async function testNeo4jConnection(settings, {
    loadClient = () => import("../graph/providers/neo4j/neo4jClient.js")
} = {}) {
    const validation = validateNeo4jProviderSettings(settings);
    if (!validation.valid) throw new Error(validation.errors.join(" "));

    // The Neo4j client resolves its settings from localStorage when creating
    // a driver. Persist the candidate values before attempting the handshake.
    saveProviderSettings(settings);

    const client = await loadClient();
    await client.close();

    try {
        return await client.connect();
    }
    finally {
        // A successful test does not retain a second long-lived driver pool.
        // Normal application queries lazily create the shared driver later.
        await client.close();
    }
}


export async function testLlmConnection(settings, {
    fetchImpl = globalThis.fetch,
    timeoutMs = 10000
} = {}) {
    const validation = validateLlmProviderSettings(settings);
    if (!validation.valid) throw new Error(validation.errors.join(" "));
    if (typeof fetchImpl !== "function") {
        throw new Error("Fetch is not available in this browser.");
    }

    const url = buildOllamaTagsUrl(settings.providers.llm.url);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetchImpl(url, {
            method: "GET",
            headers: { Accept: "application/json" },
            signal: controller.signal
        });

        if (!response.ok) {
            const responseText = await response.text().catch(() => "");
            throw new Error(
                `Ollama returned HTTP ${response.status}${responseText ? `: ${responseText.slice(0, 180)}` : ""}.`
            );
        }

        let payload;
        try {
            payload = await response.json();
        }
        catch {
            throw new Error("The endpoint responded, but did not return a valid Ollama model-list response.");
        }

        if (!payload || !Array.isArray(payload.models)) {
            throw new Error("The endpoint responded, but did not return an Ollama models array.");
        }

        return {
            connected: true,
            url,
            modelCount: payload.models.length
        };
    }
    catch (error) {
        if (error?.name === "AbortError") {
            throw new Error(`Ollama connection test timed out after ${Math.round(timeoutMs / 1000)} seconds.`);
        }
        if (error instanceof TypeError) {
            throw new Error(
                `Could not reach Ollama. Check that it is running and permits browser access (CORS). ${error.message}`
            );
        }
        throw error;
    }
    finally {
        clearTimeout(timeout);
    }
}


export function installConnectionSetup({
    onContinue = () => {},
    onLock = () => {},
    canTestConnections = () => true,
    testNeo4j = testNeo4jConnection,
    testLlm = testLlmConnection
} = {}) {
    const panel = element("connection-setup");
    const neo4jTestButton = element("neo4j-test-button");
    const llmTestButton = element("llm-test-button");
    const continueButton = element("connection-continue");
    const overallStatus = element("connection-setup-status");
    const neo4jStatus = element("neo4j-test-status");
    const llmStatus = element("llm-test-status");

    if (!panel || !neo4jTestButton || !llmTestButton || !continueButton) {
        throw new Error("The provider connection setup UI is incomplete.");
    }

    let neo4jSuccessFingerprint = null;
    let llmSuccessFingerprint = null;
    let isUnlocked = false;
    let testingNeo4j = false;
    let testingLlm = false;

    const readSettings = readConnectionSettingsFromForm;

    function persistCurrentSettings() {
        const settings = readSettings();
        const structure = validateProviderSettingsStructure(settings);
        if (!structure.valid) throw new Error(structure.errors.join(" "));
        return saveProviderSettings(settings);
    }

    function updateContinueState() {
        const settings = readSettings();
        const isTesting = testingNeo4j || testingLlm;
        for (const id of [...Object.values(FIELD_IDS.neo4j), ...Object.values(FIELD_IDS.llm)]) {
            const field = element(id);
            if (field) field.disabled = isTesting;
        }

        const currentNeo4j = providerSettingsFingerprint(settings.providers.neo4j);
        const currentLlm = providerSettingsFingerprint(settings.providers.llm);
        const neo4jReady = neo4jSuccessFingerprint === currentNeo4j;
        const llmReady = llmSuccessFingerprint === currentLlm;

        continueButton.disabled = testingNeo4j || testingLlm || !neo4jReady || !llmReady;
        neo4jTestButton.disabled = testingNeo4j || testingLlm;
        llmTestButton.disabled = testingNeo4j || testingLlm;

        if (!testingNeo4j && !neo4jReady && neo4jStatus?.dataset.state === "success") {
            setStatus(neo4jStatus, "Settings changed · test connection again", "neutral");
        }
        if (!testingLlm && !llmReady && llmStatus?.dataset.state === "success") {
            setStatus(llmStatus, "Settings changed · test connection again", "neutral");
        }

        if (!neo4jReady || !llmReady) {
            setStatus(
                overallStatus,
                isUnlocked
                    ? "Connection settings need to be tested again before the workbench can resume."
                    : "Test both connections, then select Continue to unlock the workbench.",
                "neutral"
            );
        }
        else {
            setStatus(
                overallStatus,
                isUnlocked
                    ? "Both connections are verified. Workbench is available."
                    : "Both connections verified. Select Continue to unlock the workbench.",
                "success"
            );
        }
    }

    function handleSettingsChanged() {
        if (!canTestConnections()) {
            const stored = loadProviderSettings();
            populateConnectionSettingsForm(
                stored.valid ? stored.settings : createDefaultProviderSettings()
            );
            setStatus(
                overallStatus,
                "Connection settings cannot be changed while an execution or analysis operation is running.",
                "error"
            );
            return;
        }

        try {
            persistCurrentSettings();
        }
        catch (error) {
            setStatus(overallStatus, `Could not save settings: ${error.message}`, "error");
        }

        if (isUnlocked) {
            isUnlocked = false;
            onLock("Connection settings changed. Test both connections and select Continue to resume.");
        }
        updateContinueState();
    }

    async function runNeo4jTest() {
        if (testingNeo4j) return;
        if (!canTestConnections()) {
            setStatus(neo4jStatus, "Wait for the current execution or analysis operation to finish before testing connections.", "error");
            return;
        }
        if (isUnlocked) {
            isUnlocked = false;
            onLock("Connection test requested. The workbench will remain locked until both tests pass and Continue is pressed.");
        }

        const settings = readSettings();
        const validation = validateNeo4jProviderSettings(settings);
        if (!validation.valid) {
            neo4jSuccessFingerprint = null;
            setStatus(neo4jStatus, validation.errors.join(" "), "error");
            updateContinueState();
            return;
        }

        testingNeo4j = true;
        neo4jSuccessFingerprint = null;
        setButtonBusy(neo4jTestButton, true, "Testing…", "Test Graph Database Connection");
        setStatus(neo4jStatus, "Testing Neo4j connection and database access…", "testing");
        updateContinueState();

        try {
            const result = await testNeo4j(settings);
            neo4jSuccessFingerprint = providerSettingsFingerprint(settings.providers.neo4j);
            setStatus(
                neo4jStatus,
                `Connected · ${result.instanceName} / ${result.database}`,
                "success"
            );
        }
        catch (error) {
            setStatus(neo4jStatus, error.message, "error");
        }
        finally {
            testingNeo4j = false;
            setButtonBusy(neo4jTestButton, false, "Testing…", "Test Graph Database Connection");
            updateContinueState();
        }
    }

    async function runLlmTest() {
        if (testingLlm) return;
        if (!canTestConnections()) {
            setStatus(llmStatus, "Wait for the current execution or analysis operation to finish before testing connections.", "error");
            return;
        }
        if (isUnlocked) {
            isUnlocked = false;
            onLock("Connection test requested. The workbench will remain locked until both tests pass and Continue is pressed.");
        }

        const settings = readSettings();
        const validation = validateLlmProviderSettings(settings);
        if (!validation.valid) {
            llmSuccessFingerprint = null;
            setStatus(llmStatus, validation.errors.join(" "), "error");
            updateContinueState();
            return;
        }

        testingLlm = true;
        llmSuccessFingerprint = null;
        setButtonBusy(llmTestButton, true, "Testing…", "Test LLM Connection");
        setStatus(llmStatus, "Testing Ollama API…", "testing");
        updateContinueState();

        try {
            persistCurrentSettings();
            const result = await testLlm(settings);
            llmSuccessFingerprint = providerSettingsFingerprint(settings.providers.llm);
            setStatus(
                llmStatus,
                `Connected · ${result.modelCount} model${result.modelCount === 1 ? "" : "s"} available`,
                "success"
            );
        }
        catch (error) {
            setStatus(llmStatus, error.message, "error");
        }
        finally {
            testingLlm = false;
            setButtonBusy(llmTestButton, false, "Testing…", "Test LLM Connection");
            updateContinueState();
        }
    }

    for (const id of [...Object.values(FIELD_IDS.neo4j), ...Object.values(FIELD_IDS.llm)]) {
        element(id)?.addEventListener("input", handleSettingsChanged);
    }

    neo4jTestButton.addEventListener("click", runNeo4jTest);
    llmTestButton.addEventListener("click", runLlmTest);

    continueButton.addEventListener("click", () => {
        if (continueButton.disabled) return;

        try {
            persistCurrentSettings();
        }
        catch (error) {
            setStatus(overallStatus, `Could not save settings: ${error.message}`, "error");
            return;
        }

        isUnlocked = true;
        setStatus(overallStatus, "Connections verified. Workbench unlocked.", "success");
        onContinue();
    });

    let startupTestsPromise = Promise.resolve([]);
    const stored = loadProviderSettings();
    populateConnectionSettingsForm(stored.settings);

    if (!stored.exists) {
        try {
            saveProviderSettings(stored.settings);
            updateContinueState();
            setStatus(
                overallStatus,
                "Default local endpoints loaded. Enter your Neo4j password, test both connections, then Continue.",
                "neutral"
            );
        }
        catch (error) {
            setStatus(overallStatus, `Could not initialise browser settings: ${error.message}`, "error");
        }
    }
    else if (!stored.valid) {
        updateContinueState();
        setStatus(
            overallStatus,
            `Stored settings were not loaded because their structure is invalid: ${stored.error} Enter the connection details again.`,
            "error"
        );
    }
    else {
        updateContinueState();
        setStatus(overallStatus, "Stored connection settings loaded. Testing both connections…", "testing");
        // A structurally valid existing settings object triggers automatic tests.
        startupTestsPromise = Promise.allSettled([runNeo4jTest(), runLlmTest()]).then(results => {
            const failed = results.some(result => result.status === "rejected");
            if (failed) {
                setStatus(overallStatus, "One or more automatic connection tests could not be started. Test the connections manually.", "error");
            }
            updateContinueState();
            return results;
        });
    }

    return {
        ready: startupTestsPromise,
        getSettings: readSettings,
        lock: message => {
            isUnlocked = false;
            setStatus(overallStatus, message ?? "Workbench is locked until both connections are tested and Continue is pressed.", "neutral");
            updateContinueState();
        },
        updateContinueState
    };
}
