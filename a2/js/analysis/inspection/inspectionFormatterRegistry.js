import { formatSchemaProperty } from "./formatters/schemaProperty.formatter.js";
import { formatGenericEntity } from "./formatters/genericEntity.formatter.js";
import { formatIssueGroup } from "./formatters/issueGroup.formatter.js";
import { formatValidationFailureEvent } from "./formatters/validationFailureEvent.formatter.js";

const FORMATTERS = new Map([
    ["schemaProperty", formatSchemaProperty],
    ["schemaPropertyGroup", formatSchemaProperty],
    ["issueGroup", formatIssueGroup],
    ["validationFailureEvent", formatValidationFailureEvent]
]);

export function getInspectionFormatter(entityType) {
    return FORMATTERS.get(entityType) ?? formatGenericEntity;
}

export function registerInspectionFormatter(entityType, formatter) {
    if (typeof entityType !== "string" || !entityType.trim()) {
        throw new TypeError("A non-empty entity type is required.");
    }
    if (typeof formatter !== "function") {
        throw new TypeError("An inspection formatter must be a function.");
    }
    FORMATTERS.set(entityType, formatter);
}

export function listInspectionFormatterTypes() {
    return [...FORMATTERS.keys()];
}
