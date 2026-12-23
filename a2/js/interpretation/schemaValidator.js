/* =========================================
   Declarative Schema Validator

   Validates structured output directly against
   the project's external schema asset.

   Selects validation according to the mode's output shape.
   Supports flat Instructions output and the nested
   interpretation structure used by Semantics and Schema modes.

   Supports the schema constructs used by the
   current journey-interpreter asset:
   - Internal JSON Pointer references
   - Object members and required members
   - Base data types and nullable types
   - Numeric bounds and enumerations
   - Property-level and object-level constraints

   This is intentionally an implementation of the
   project's schema format, not JSON Schema.
========================================= */

import { MODES } from "./modes.js";


function resolveInternalReference(root, reference) {

    if (typeof reference !== "string" || !reference.startsWith("#/")) {
        throw new Error(
            `Schema reference must be an internal JSON pointer: ${reference}`
        );
    }

    const path = reference.slice(2).split("/").map(segment =>
        segment.replace(/~1/g, "/").replace(/~0/g, "~")
    );

    let current = root;

    for (const segment of path) {
        if (
            current === null ||
            typeof current !== "object" ||
            !Object.prototype.hasOwnProperty.call(current, segment)
        ) {
            throw new Error(`Schema reference could not be resolved: ${reference}`);
        }
        current = current[segment];
    }

    return current;

}


function getActualType(value) {

    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    if (Number.isInteger(value)) return "integer";
    return typeof value;

}


function getAllowedTypes(definition) {

    const declared = definition.valueType ?? definition.dataType ?? definition.type;
    if (declared === undefined) return null;
    return Array.isArray(declared) ? declared : [declared];

}


function validateValue(value, definition, path, errors) {

    const allowedTypes = getAllowedTypes(definition);

    if (allowedTypes) {
        const actualType = getActualType(value);
        const compatible = allowedTypes.some(type =>
            type === actualType ||
            (type === "number" && actualType === "integer")
        );

        if (!compatible) {
            errors.push(
                `${path} must have type ${allowedTypes.join(" or ")}.`
            );
            return;
        }
    }

    if (value === null) return;

    if (
        typeof value === "number" &&
        !Number.isFinite(value)
    ) {
        errors.push(`${path} must be a finite number.`);
        return;
    }

    if (
        typeof value === "number" &&
        definition.minimum !== undefined &&
        value < definition.minimum
    ) {
        errors.push(`${path} must be greater than or equal to ${definition.minimum}.`);
    }

    if (
        typeof value === "number" &&
        definition.maximum !== undefined &&
        value > definition.maximum
    ) {
        errors.push(`${path} must be less than or equal to ${definition.maximum}.`);
    }

    if (
        definition.allowedValues &&
        !definition.allowedValues.includes(value)
    ) {
        errors.push(
            `${path} must be one of: ${definition.allowedValues.join(", ")}.`
        );
    }

    if (
        definition.minLength !== undefined &&
        typeof value === "string" &&
        value.length < definition.minLength
    ) {
        errors.push(`${path} must contain at least ${definition.minLength} characters.`);
    }

    if (
        definition.maxLength !== undefined &&
        typeof value === "string" &&
        value.length > definition.maxLength
    ) {
        errors.push(`${path} must contain no more than ${definition.maxLength} characters.`);
    }

}


function validateObject(value, definition, schemaAsset, path, errors, memberOverrides = {}) {

    if (
        value === null ||
        typeof value !== "object" ||
        Array.isArray(value)
    ) {
        errors.push(`${path} must be an object.`);
        return;
    }

    const members = definition.members ?? {};
    const requiredMembers = definition.requiredMembers ?? [];

    for (const memberName of requiredMembers) {
        if (!Object.prototype.hasOwnProperty.call(value, memberName)) {
            errors.push(`Missing required property: ${path}.${memberName}`);
        }
    }

    if (definition.allowAdditionalMembers !== true) {
        for (const memberName of Object.keys(value)) {
            if (!Object.prototype.hasOwnProperty.call(members, memberName)) {
                errors.push(`Unexpected property: ${path}.${memberName}`);
            }
        }
    }

    for (const [memberName, memberDefinition] of Object.entries(members)) {
        if (!Object.prototype.hasOwnProperty.call(value, memberName)) {
            continue;
        }

        const memberPath = `${path}.${memberName}`;
        const override = memberOverrides[memberName] ?? {};
        const effectiveDefinition = {
            ...memberDefinition,
            ...override
        };

        if (memberDefinition.$ref) {
            const referencedDefinition = resolveInternalReference(
                schemaAsset,
                memberDefinition.$ref
            );

            validateObject(
                value[memberName],
                referencedDefinition,
                schemaAsset,
                memberPath,
                errors,
                effectiveDefinition.memberOverrides ?? {}
            );

            continue;
        }

        validateValue(
            value[memberName],
            effectiveDefinition,
            memberPath,
            errors
        );
    }

}


function hasValidClarificationRequest(propertyValue) {

    return (
        propertyValue !== null &&
        typeof propertyValue === "object" &&
        propertyValue.clarificationRequired === true &&
        typeof propertyValue.clarification === "string" &&
        propertyValue.clarification.trim().length > 0
    );

}


function getPathValue(root, dottedPath) {

    return dottedPath.split(".").reduce((current, key) =>
        current !== null && current !== undefined ? current[key] : undefined,
    root);

}


function validatePropertyConstraint(constraint, data, schemaAsset, errors) {

    const rootObject = schemaAsset.objects[schemaAsset.rootObject];

    for (const propertyName of Object.keys(rootObject.members ?? {})) {
        const propertyValue = data[propertyName];
        if (!propertyValue || typeof propertyValue !== "object") continue;

        const when = constraint.when;
        if (!when || propertyValue[when.member] !== when.equals) continue;

        const requirement = constraint.require;
        if (!requirement) continue;

        const actual = propertyValue[requirement.member];

        if (requirement.rule === "nonEmptyString") {
            if (typeof actual !== "string" || actual.trim() === "") {
                errors.push(
                    `${propertyName}.${requirement.member} must be a non-empty string.`
                );
            }
        }
        else if (Object.prototype.hasOwnProperty.call(requirement, "equals")) {
            if (actual !== requirement.equals) {
                errors.push(
                    `${propertyName}.${requirement.member} must equal ${JSON.stringify(requirement.equals)}.`
                );
            }
        }
        else {
            throw new Error(
                `Unsupported property constraint rule in '${constraint.id ?? "unnamed"}'.`
            );
        }
    }

}


function validateObjectConstraint(constraint, data, errors) {

    const condition = constraint.condition;
    const requirement = constraint.require;

    if (!condition || !requirement) {
        throw new Error(
            `Object constraint '${constraint.id ?? "unnamed"}' is incomplete.`
        );
    }

    if (getPathValue(data, condition.property) !== condition.equals) {
        return;
    }

    const actual = getPathValue(data, requirement.property);
    if (actual !== requirement.equals) {
        errors.push(
            `${requirement.property} must equal ${JSON.stringify(requirement.equals)} when ${condition.property} equals ${JSON.stringify(condition.equals)}.`
        );
    }

}


function validateConstraints(schemaAsset, data, errors) {

    for (const constraint of schemaAsset.constraints ?? []) {
        switch (constraint.scope) {
            case "property":
                validatePropertyConstraint(constraint, data, schemaAsset, errors);
                break;

            case "object":
                validateObjectConstraint(constraint, data, errors);
                break;

            default:
                throw new Error(
                    `Unsupported constraint scope '${constraint.scope}' in '${constraint.id ?? "unnamed"}'.`
                );
        }
    }

}


function validateFlatObject(data, rootObject, schemaAsset) {

    const errors = [];
    const path = schemaAsset.rootObject;
    const members = rootObject.members ?? {};

    if (
        data === null ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        return [`${path} must be an object.`];
    }

    for (const memberName of rootObject.requiredMembers ?? []) {
        if (!Object.prototype.hasOwnProperty.call(data, memberName)) {
            errors.push(`Missing required property: ${path}.${memberName}`);
        }
    }

    if (rootObject.allowAdditionalMembers !== true) {
        for (const memberName of Object.keys(data)) {
            if (!Object.prototype.hasOwnProperty.call(members, memberName)) {
                errors.push(`Unexpected property: ${path}.${memberName}`);
            }
        }
    }

    for (const [memberName, memberDefinition] of Object.entries(members)) {
        if (!Object.prototype.hasOwnProperty.call(data, memberName)) {
            continue;
        }

        // Instructions mode returns the property's value directly. It does
        // not return the nested InterpretationProperty object used by the
        // Semantics and Schema modes. The root property's valueType and
        // allowedValues therefore define its flat output contract.
        validateValue(
            data[memberName],
            memberDefinition,
            `${path}.${memberName}`,
            errors
        );
    }

    return errors;

}


/**
 * Validate parsed structured data against the project-defined schema asset
 * using the output shape declared by the selected interpretation mode.
 * Returns an array of validation errors; an empty array means valid.
 */
export function validateStructuredData(data, schemaAsset, mode) {

    if (!schemaAsset || typeof schemaAsset !== "object") {
        throw new Error("A resolved schema asset is required for structured validation.");
    }

    const modeDefinition = MODES[mode];
    if (!modeDefinition) {
        throw new Error(`Unknown interpretation mode '${mode}'.`);
    }

    if (modeDefinition.outputShape === "text") {
        throw new Error(`Interpretation mode '${mode}' does not produce structured output.`);
    }

    const rootObject = schemaAsset.objects?.[schemaAsset.rootObject];
    if (!rootObject || rootObject.type !== "object") {
        throw new Error(
            `Schema root object '${schemaAsset.rootObject ?? "<missing>"}' is invalid.`
        );
    }

    if (modeDefinition.outputShape === "flat-object") {
        return validateFlatObject(data, rootObject, schemaAsset);
    }

    if (modeDefinition.outputShape !== "interpretation-object") {
        throw new Error(
            `Unsupported output shape '${modeDefinition.outputShape}' for mode '${mode}'.`
        );
    }

    const errors = [];
    const rootOverrides = {};

    // A property-level valueType/allowedValues declaration overrides the
    // corresponding value member in the referenced interpretation structure.
    for (const [propertyName, propertyDefinition] of Object.entries(rootObject.members ?? {})) {
        if (propertyDefinition.$ref) {

            const valueOverride = {
                dataType: propertyDefinition.valueType
            };

            // An out-of-enumeration value may be retained as a provisional
            // candidate when the property explicitly requests clarification
            // and supplies a non-empty explanation. The clarification
            // consistency constraint below still validates that request.
            // Type validation and all other property constraints remain active.
            if (!hasValidClarificationRequest(data[propertyName])) {
                valueOverride.allowedValues = propertyDefinition.allowedValues;
            }

            rootOverrides[propertyName] = {
                memberOverrides: {
                    value: valueOverride
                }
            };
        }
    }

    validateObject(
        data,
        rootObject,
        schemaAsset,
        schemaAsset.rootObject,
        errors,
        rootOverrides
    );

    if (
        data !== null &&
        typeof data === "object" &&
        !Array.isArray(data)
    ) {
        validateConstraints(schemaAsset, data, errors);
    }

    return errors;

}
