/* =========================================
   Local provider settings

   Stores the browser-local connection details used by the workbench.
   These settings are deployment-specific and are deliberately not part
   of Domain packages or Experiment assets.
========================================= */

export const PROVIDER_SETTINGS_STORAGE_KEY = "structuredOutputWorkbench";
export const PROVIDER_SETTINGS_VERSION = 1;

export const DEFAULT_PROVIDER_SETTINGS = Object.freeze({
    version: PROVIDER_SETTINGS_VERSION,
    providers: Object.freeze({
        neo4j: Object.freeze({
            url: "neo4j://localhost:7687",
            instanceName: "assist",
            databaseName: "neo4j",
            userName: "neo4j",
            password: ""
        }),
        llm: Object.freeze({
            url: "http://localhost:11434/api/chat"
        })
    })
});


export function createDefaultProviderSettings() {
    return {
        version: PROVIDER_SETTINGS_VERSION,
        providers: {
            neo4j: { ...DEFAULT_PROVIDER_SETTINGS.providers.neo4j },
            llm: { ...DEFAULT_PROVIDER_SETTINGS.providers.llm }
        }
    };
}


function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}


function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}


function isValidUrl(value, protocols) {
    if (!isNonEmptyString(value)) return false;

    try {
        const parsed = new URL(value.trim());
        return protocols.includes(parsed.protocol);
    }
    catch {
        return false;
    }
}


export function validateProviderSettingsStructure(value) {
    const errors = [];

    if (!isRecord(value)) {
        return { valid: false, errors: ["Settings must be a JSON object."] };
    }

    if (value.version !== PROVIDER_SETTINGS_VERSION) {
        errors.push(`Unsupported settings version. Expected ${PROVIDER_SETTINGS_VERSION}.`);
    }

    if (!isRecord(value.providers)) {
        errors.push("The providers object is missing or invalid.");
        return { valid: errors.length === 0, errors };
    }

    const neo4j = value.providers.neo4j;
    const llm = value.providers.llm;

    if (!isRecord(neo4j)) {
        errors.push("The providers.neo4j object is missing or invalid.");
    }
    else {
        for (const key of ["url", "instanceName", "databaseName", "userName", "password"]) {
            if (typeof neo4j[key] !== "string") {
                errors.push(`providers.neo4j.${key} must be a string.`);
            }
        }
    }

    if (!isRecord(llm)) {
        errors.push("The providers.llm object is missing or invalid.");
    }
    else if (typeof llm.url !== "string") {
        errors.push("providers.llm.url must be a string.");
    }

    return { valid: errors.length === 0, errors };
}


export function validateNeo4jProviderSettings(settings) {
    const errors = [];
    const neo4j = settings?.providers?.neo4j;

    if (!isRecord(neo4j)) {
        return { valid: false, errors: ["Neo4j connection settings are missing."] };
    }

    if (!isValidUrl(neo4j.url, ["neo4j:", "neo4j+s:", "neo4j+ssc:", "bolt:", "bolt+s:", "bolt+ssc:"])) {
        errors.push("Enter a valid Neo4j URL (for example neo4j://localhost:7687).");
    }
    if (!isNonEmptyString(neo4j.instanceName)) errors.push("Enter the Neo4j instance name.");
    if (!isNonEmptyString(neo4j.databaseName)) errors.push("Enter the Neo4j database name.");
    if (!isNonEmptyString(neo4j.userName)) errors.push("Enter the Neo4j user name.");
    if (typeof neo4j.password !== "string" || neo4j.password.length === 0) errors.push("Enter the Neo4j password.");

    return { valid: errors.length === 0, errors };
}


export function validateLlmProviderSettings(settings) {
    const errors = [];
    const url = settings?.providers?.llm?.url;

    if (!isValidUrl(url, ["http:", "https:"])) {
        errors.push("Enter a valid HTTP or HTTPS local LLM URL.");
    }
    else if (!new URL(url.trim()).pathname.replace(/\/+$/, "").endsWith("/api/chat")) {
        errors.push("The local LLM URL must point to the Ollama /api/chat endpoint.");
    }

    return { valid: errors.length === 0, errors };
}


export function validateProviderSettings(settings) {
    const structure = validateProviderSettingsStructure(settings);
    if (!structure.valid) return structure;

    const neo4j = validateNeo4jProviderSettings(settings);
    const llm = validateLlmProviderSettings(settings);
    const errors = [...neo4j.errors, ...llm.errors];

    return { valid: errors.length === 0, errors };
}


export function normalizeProviderSettings(value) {
    const structure = validateProviderSettingsStructure(value);
    if (!structure.valid) {
        throw new Error(structure.errors.join(" "));
    }

    return {
        version: PROVIDER_SETTINGS_VERSION,
        providers: {
            neo4j: {
                url: value.providers.neo4j.url.trim(),
                instanceName: value.providers.neo4j.instanceName.trim(),
                databaseName: value.providers.neo4j.databaseName.trim(),
                userName: value.providers.neo4j.userName.trim(),
                password: value.providers.neo4j.password
            },
            llm: {
                url: value.providers.llm.url.trim()
            }
        }
    };
}


export function loadProviderSettings(storage = globalThis.localStorage) {
    if (!storage) {
        return {
            exists: false,
            valid: false,
            settings: createDefaultProviderSettings(),
            error: "Browser localStorage is not available."
        };
    }

    let raw;
    try {
        raw = storage.getItem(PROVIDER_SETTINGS_STORAGE_KEY);
    }
    catch (error) {
        return {
            exists: false,
            valid: false,
            settings: createDefaultProviderSettings(),
            error: `Could not read browser storage: ${error.message}`
        };
    }

    if (raw === null) {
        return {
            exists: false,
            valid: false,
            settings: createDefaultProviderSettings(),
            error: null
        };
    }

    try {
        const parsed = JSON.parse(raw);
        const validation = validateProviderSettingsStructure(parsed);
        if (!validation.valid) {
            return {
                exists: true,
                valid: false,
                settings: createDefaultProviderSettings(),
                error: validation.errors.join(" ")
            };
        }

        return {
            exists: true,
            valid: true,
            settings: normalizeProviderSettings(parsed),
            error: null
        };
    }
    catch (error) {
        return {
            exists: true,
            valid: false,
            settings: createDefaultProviderSettings(),
            error: `Stored settings are not valid JSON: ${error.message}`
        };
    }
}


export function saveProviderSettings(settings, storage = globalThis.localStorage) {
    if (!storage) throw new Error("Browser localStorage is not available.");

    const normalized = normalizeProviderSettings(settings);
    storage.setItem(
        PROVIDER_SETTINGS_STORAGE_KEY,
        JSON.stringify(normalized, null, 4)
    );

    return normalized;
}


export function buildOllamaTagsUrl(chatUrl) {
    if (!isValidUrl(chatUrl, ["http:", "https:"])) {
        throw new Error("A valid HTTP or HTTPS Ollama chat URL is required.");
    }

    const url = new URL(chatUrl.trim());
    const path = url.pathname.replace(/\/+$/, "");

    if (!path.endsWith("/api/chat")) {
        throw new Error("The configured Ollama URL must end in /api/chat.");
    }

    url.pathname = `${path.slice(0, -"/api/chat".length)}/api/tags`;
    url.search = "";
    url.hash = "";
    return url.toString();
}


export function providerSettingsFingerprint(providerSettings) {
    return JSON.stringify(providerSettings);
}
