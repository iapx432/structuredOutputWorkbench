/* =========================================
   Stable identity and canonical serialisation.

   Stable keys are used for logical analytical identities. Random IDs are
   reserved for entities whose identity is scoped to one concrete operation.
========================================= */

function canonicalise(value) {
    if (value === null || typeof value !== "object") {
        if (typeof value === "number" && !Number.isFinite(value)) {
            throw new TypeError("Canonical data cannot contain non-finite numbers.");
        }
        if (value === undefined) return null;
        return value;
    }

    if (Array.isArray(value)) {
        return value.map(item => canonicalise(item));
    }

    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
        throw new TypeError("Canonical data must contain only plain objects and arrays.");
    }

    return Object.fromEntries(
        Object.keys(value)
            .filter(key => value[key] !== undefined)
            .sort()
            .map(key => [key, canonicalise(value[key])])
    );
}

export function canonicalJson(value) {
    return JSON.stringify(canonicalise(value));
}

export async function sha256Hex(value) {
    if (typeof value !== "string") {
        throw new TypeError("SHA-256 input must be a string.");
    }
    if (!globalThis.crypto?.subtle) {
        throw new Error("Web Crypto SHA-256 is not available in this environment.");
    }

    const bytes = new TextEncoder().encode(value);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function stableKey(prefix, value) {
    if (typeof prefix !== "string" || !/^[a-z][a-z0-9_-]*$/i.test(prefix)) {
        throw new TypeError("A simple identity prefix is required.");
    }
    return `${prefix}:${await sha256Hex(canonicalJson(value))}`;
}

export function createId(prefix) {
    if (typeof prefix !== "string" || !/^[a-z][a-z0-9_-]*$/i.test(prefix)) {
        throw new TypeError("A simple entity ID prefix is required.");
    }
    if (typeof globalThis.crypto?.randomUUID !== "function") {
        throw new Error("crypto.randomUUID is not available in this environment.");
    }
    return `${prefix}_${globalThis.crypto.randomUUID()}`;
}

export function normaliseIdentityText(value) {
    if (typeof value !== "string") return "";
    return value.normalize("NFKC").toLocaleLowerCase("en-GB").replace(/\s+/g, " ").trim();
}

export function sortedUniqueStrings(values) {
    if (!Array.isArray(values)) return [];
    return [...new Set(values.filter(value => typeof value === "string" && value.trim()).map(value => value.trim()))].sort();
}
