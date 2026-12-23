/* =========================================
   Experiment Context

   Maintains the single selected workspace
   experiment and its fully resolved, immutable
   manifest/assets snapshot.

   Selection is kept in memory. Question execution
   and Analysis consume the same resolved snapshot;
   persistent selection management remains separate.
========================================= */

function validateExperimentCatalogue(availableExperiments) {

    if (!Array.isArray(availableExperiments) || availableExperiments.length === 0) {
        throw new TypeError("Experiment context requires a non-empty experiment catalogue.");
    }

    const keys = new Set();

    for (const reference of availableExperiments) {
        if (!reference || typeof reference !== "object" || Array.isArray(reference)) {
            throw new TypeError("Experiment catalogue entries must be objects.");
        }

        if (typeof reference.id !== "string" || !reference.id.trim()) {
            throw new TypeError("Experiment catalogue entry is missing its id.");
        }

        if (!Number.isSafeInteger(reference.version) || reference.version < 1) {
            throw new TypeError(`Experiment '${reference.id}' has an invalid version.`);
        }

        if (typeof reference.label !== "string" || !reference.label.trim()) {
            throw new TypeError(`Experiment '${reference.id}' v${reference.version} is missing its display label.`);
        }

        const key = `${reference.id}@${reference.version}`;
        if (keys.has(key)) {
            throw new Error(`Duplicate experiment catalogue reference: ${key}`);
        }
        keys.add(key);
    }

}

function deepFreeze(value, visited = new WeakSet()) {

    if (!value || typeof value !== "object" || visited.has(value)) {
        return value;
    }

    visited.add(value);

    for (const child of Object.values(value)) {
        deepFreeze(child, visited);
    }

    return Object.freeze(value);

}

function createContextSnapshot(resolved) {

    if (!resolved?.experiment || !resolved?.assets || !resolved?.references) {
        throw new Error("Resolved experiment is missing its manifest, assets or references.");
    }

    const { id, version, name, description } = resolved.experiment;

    if (typeof id !== "string" || !id || !Number.isSafeInteger(version) || version < 1) {
        throw new Error("Resolved experiment has an invalid identity.");
    }

    return deepFreeze({
        id,
        version,
        name: typeof name === "string" && name.trim()
            ? name.trim()
            : `${id} v${version}`,
        description: typeof description === "string" ? description : "",
        manifest: resolved.experiment,
        assets: resolved.assets,
        references: resolved.references
    });

}

/**
 * Adapt the selected workspace context to the resolved-experiment contract
 * consumed by the interpretation request composer and execution record.
 *
 * The manifest, assets and references are already deeply frozen by the
 * context service. This creates a stable execution-facing view without
 * reloading assets or consulting the startup configuration.
 *
 * @param {object} context Current Experiment context snapshot.
 * @returns {{experiment:object,assets:object,references:object}}
 */
export function toResolvedExperimentSnapshot(context) {

    if (!context?.manifest || !context?.assets || !context?.references) {
        throw new Error("A valid Current Experiment context is required for execution.");
    }

    if (
        context.manifest.id !== context.id ||
        context.manifest.version !== context.version
    ) {
        throw new Error("Current Experiment identity does not match its resolved manifest.");
    }

    return Object.freeze({
        experiment: context.manifest,
        assets: context.assets,
        references: context.references
    });

}

/**
 * Create an in-memory Current Experiment context.
 *
 * A failed selection never replaces an already valid current context.
 * Concurrent selections are guarded so that only the most recent request
 * can become current.
 *
 * @param {object} options
 * @param {Array<{id:string,version:number,label:string}>} options.availableExperiments
 * @param {Function} options.resolveExperiment Resolves one exact experiment reference.
 */
export function createExperimentContext({ availableExperiments, resolveExperiment }) {

    validateExperimentCatalogue(availableExperiments);

    if (typeof resolveExperiment !== "function") {
        throw new TypeError("Experiment context requires a resolveExperiment function.");
    }

    const catalogue = availableExperiments.map(reference => Object.freeze({
        id: reference.id,
        version: reference.version,
        label: reference.label
    }));

    let current = null;
    let pending = null;
    let lastError = null;
    let selectionSequence = 0;
    const listeners = new Set();

    function publish(event) {
        for (const listener of listeners) {
            try {
                listener(event);
            }
            catch (error) {
                // A UI observer must not be able to corrupt context selection.
                console.error("Experiment context observer failed:", error);
            }
        }
    }

    function findAvailable(reference) {
        if (!reference || typeof reference !== "object") {
            return null;
        }

        return catalogue.find(item =>
            item.id === reference.id && item.version === reference.version
        ) ?? null;
    }

    async function select(reference) {

        const available = findAvailable(reference);

        if (!available) {
            throw new RangeError(
                `Experiment ${reference?.id ?? "<missing>"} v${reference?.version ?? "<missing>"} is not in the workspace catalogue.`
            );
        }

        const sequence = ++selectionSequence;
        pending = available;
        lastError = null;

        publish({
            type: "loading",
            requested: available,
            current,
            isLoading: true
        });

        try {
            const resolved = await resolveExperiment({
                id: available.id,
                version: available.version
            });

            const snapshot = createContextSnapshot(resolved);

            if (snapshot.id !== available.id || snapshot.version !== available.version) {
                throw new Error(
                    `Experiment resolver returned ${snapshot.id} v${snapshot.version} ` +
                    `for requested ${available.id} v${available.version}.`
                );
            }

            if (sequence !== selectionSequence) {
                return {
                    status: "superseded",
                    current
                };
            }

            current = snapshot;
            pending = null;
            lastError = null;

            publish({
                type: "selected",
                requested: available,
                current,
                isLoading: false
            });

            return current;
        }
        catch (error) {
            if (sequence === selectionSequence) {
                pending = null;
                lastError = error;

                publish({
                    type: "selection-failed",
                    requested: available,
                    current,
                    error,
                    isLoading: false
                });
            }

            throw error;
        }

    }

    function subscribe(listener) {
        if (typeof listener !== "function") {
            throw new TypeError("Experiment context subscriber must be a function.");
        }

        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    return Object.freeze({
        select,
        subscribe,
        getCurrent: () => current,
        getPending: () => pending,
        getLastError: () => lastError,
        isLoading: () => pending !== null,
        getAvailableExperiments: () => catalogue.slice()
    });

}
