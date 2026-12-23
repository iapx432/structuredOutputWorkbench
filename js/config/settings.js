/* =========================================
   A3 local connection settings

   This settings namespace is deliberately independent of A2.
   A3 currently targets one dedicated database: structuredoutputworkbench.
========================================= */

export const A3_SETTINGS_STORAGE_KEY = "structuredOutputWorkbenchA3";
export const A3_SETTINGS_VERSION = 1;
export const A3_DATABASE_NAME = "structuredoutputworkbench";

export const DEFAULT_A3_SETTINGS = Object.freeze({
    version: A3_SETTINGS_VERSION,
    neo4j: Object.freeze({
        url: "neo4j://127.0.0.1:7687",
        instanceName: "assist",
        databaseName: A3_DATABASE_NAME,
        userName: "neo4j",
        password: ""
    })
});


export function createDefaultA3Settings() {
    return {
        version: A3_SETTINGS_VERSION,
        neo4j: { ...DEFAULT_A3_SETTINGS.neo4j }
    };
}


function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}


function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}


function isNeo4jUrl(value) {
    if (!isNonEmptyString(value)) return false;

    try {
        const parsed = new URL(value.trim());
        return ["neo4j:", "neo4j+s:", "neo4j+ssc:", "bolt:", "bolt+s:", "bolt+ssc:"]
            .includes(parsed.protocol);
    }
    catch {
        return false;
    }
}


export function validateA3SettingsStructure(value) {
    const errors = [];

    if (!isRecord(value)) {
        return { valid: false, errors: ["A3 settings must be a JSON object."] };
    }

    if (value.version !== A3_SETTINGS_VERSION) {
        errors.push(`Unsupported A3 settings version. Expected ${A3_SETTINGS_VERSION}.`);
    }

    if (!isRecord(value.neo4j)) {
        errors.push("The A3 Neo4j settings object is missing or invalid.");
        return { valid: false, errors };
    }

    for (const key of ["url", "instanceName", "databaseName", "userName", "password"]) {
        if (typeof value.neo4j[key] !== "string") {
            errors.push(`neo4j.${key} must be a string.`);
        }
    }

    return { valid: errors.length === 0, errors };
}


export function validateA3Settings(value) {
    const structure = validateA3SettingsStructure(value);
    if (!structure.valid) return structure;

    const errors = [];
    const neo4j = value.neo4j;

    if (!isNeo4jUrl(neo4j.url)) {
        errors.push("Enter a valid Neo4j URL, for example neo4j://127.0.0.1:7687.");
    }
    if (!isNonEmptyString(neo4j.instanceName)) {
        errors.push("Enter the Neo4j Desktop instance name.");
    }
    if (neo4j.databaseName !== A3_DATABASE_NAME) {
        errors.push(`A3 is isolated to the '${A3_DATABASE_NAME}' database. The database name cannot be changed here.`);
    }
    if (!isNonEmptyString(neo4j.userName)) {
        errors.push("Enter the Neo4j user name.");
    }
    if (!isNonEmptyString(neo4j.password)) {
        errors.push("Enter the Neo4j password.");
    }

    return { valid: errors.length === 0, errors };
}


export function normalizeA3Settings(value) {
    const validation = validateA3SettingsStructure(value);
    if (!validation.valid) throw new Error(validation.errors.join(" "));

    return {
        version: A3_SETTINGS_VERSION,
        neo4j: {
            url: value.neo4j.url.trim(),
            instanceName: value.neo4j.instanceName.trim(),
            databaseName: A3_DATABASE_NAME,
            userName: value.neo4j.userName.trim(),
            password: value.neo4j.password
        }
    };
}


export function loadA3Settings(storage = globalThis.localStorage) {
    if (!storage) {
        return {
            exists: false,
            valid: false,
            settings: createDefaultA3Settings(),
            error: "Browser localStorage is not available."
        };
    }

    let raw;
    try {
        raw = storage.getItem(A3_SETTINGS_STORAGE_KEY);
    }
    catch (error) {
        return {
            exists: false,
            valid: false,
            settings: createDefaultA3Settings(),
            error: `Could not read A3 browser storage: ${error.message}`
        };
    }

    if (raw === null) {
        return {
            exists: false,
            valid: false,
            settings: createDefaultA3Settings(),
            error: null
        };
    }

    try {
        const parsed = JSON.parse(raw);
        const validation = validateA3SettingsStructure(parsed);
        if (!validation.valid) {
            return {
                exists: true,
                valid: false,
                settings: createDefaultA3Settings(),
                error: validation.errors.join(" ")
            };
        }

        return {
            exists: true,
            valid: true,
            settings: normalizeA3Settings(parsed),
            error: null
        };
    }
    catch (error) {
        return {
            exists: true,
            valid: false,
            settings: createDefaultA3Settings(),
            error: `Stored A3 settings are not valid JSON: ${error.message}`
        };
    }
}


export function saveA3Settings(settings, storage = globalThis.localStorage) {
    if (!storage) throw new Error("Browser localStorage is not available.");

    const validation = validateA3Settings(settings);
    if (!validation.valid) throw new Error(validation.errors.join(" "));

    const normalized = normalizeA3Settings(settings);
    storage.setItem(A3_SETTINGS_STORAGE_KEY, JSON.stringify(normalized, null, 4));
    return normalized;
}
