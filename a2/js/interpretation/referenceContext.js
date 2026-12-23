/* =========================================
   Reference Context Utilities

   Resolves the supported system-clock sources
   declared by a reference-context definition
   and formats the values for an LLM prompt.

   Source-specific acquisition is kept separate
   from prompt composition.
========================================= */

const SOURCE_RESOLVERS = Object.freeze({

    "systemClock.utcNow": ({ now }) => now.toISOString(),

    "systemClock.localTimeZone": ({ timeZone, property }) => {
        if (timeZone) {
            return timeZone;
        }

        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone ||
                property.fallback || "UTC";
        }
        catch (error) {
            return property.fallback || "UTC";
        }
    },

    "systemClock.formatLocalTime": ({ now, property, values }) => {
        const dependencyIds = property.dependsOn ?? [];
        const timeZoneId = dependencyIds.find(id => id === "timeZone");
        const resolvedTimeZone = timeZoneId ? values[timeZoneId] : "UTC";

        const options = {
            ...(property.formatOptions ?? {}),
            timeZone: resolvedTimeZone
        };

        return new Intl.DateTimeFormat(
            property.formatOptions?.locale ?? "en-GB",
            options
        ).format(now);
    }

});


/**
 * Resolve the reference-context properties supported by this application.
 * Explicit values override source resolution, which is useful when replaying
 * or comparing an execution with a captured context snapshot.
 */
export function resolveReferenceContextValues(
    definition,
    {
        now = new Date(),
        timeZone = null,
        values: suppliedValues = {}
    } = {}
) {

    const date = now instanceof Date ? now : new Date(now);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Reference-context 'now' value is not a valid date.");
    }

    if (!definition || !Array.isArray(definition.properties)) {
        throw new Error("Reference-context definition must contain a properties array.");
    }

    const values = {};

    for (const property of definition.properties) {

        if (!property || typeof property.id !== "string" || !property.id) {
            throw new Error("Every reference-context property must have an id.");
        }

        if (Object.prototype.hasOwnProperty.call(suppliedValues, property.id)) {
            values[property.id] = suppliedValues[property.id];
            continue;
        }

        const resolver = SOURCE_RESOLVERS[property.source];

        if (!resolver) {
            if (property.required) {
                throw new Error(
                    `No reference-context resolver is registered for required source '${property.source}'.`
                );
            }

            values[property.id] = null;
            continue;
        }

        values[property.id] = resolver({
            now: date,
            timeZone,
            property,
            values
        });

    }

    return values;

}


/** Format resolved context values using the asset's declared labels and instructions. */
export function formatReferenceContextMessage(definition, values) {

    const lines = ["REFERENCE CONTEXT (supplied by the application):"];

    for (const property of definition.properties) {

        if (!Object.prototype.hasOwnProperty.call(values, property.id)) {
            if (property.required) {
                throw new Error(
                    `Required reference-context value '${property.id}' has not been resolved.`
                );
            }
            continue;
        }

        const value = values[property.id];
        const displayValue = typeof value === "string"
            ? value
            : JSON.stringify(value);

        lines.push(`${property.promptLabel ?? property.id}: ${displayValue}`);

    }

    for (const instruction of definition.promptInstructions ?? []) {
        lines.push(instruction);
    }

    return lines.join("\n");

}
