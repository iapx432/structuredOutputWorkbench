/* =========================================
   Analysis view model

   Converts persisted schema and execution evidence
   into a presentation-neutral property/outcome model.

   No DOM, Neo4j or LLM dependencies. Keep this module
   independently regression-testable.
========================================= */

const VALIDATION_RULE_LABELS = Object.freeze({
    json_parse: "JSON parse",
    validator_error: "Validator error",
    required_property: "Required property",
    additional_property: "Additional property",
    type: "Type",
    enumeration: "Enumeration",
    clarification_consistency: "Clarification consistency",
    cross_property_constraint: "Cross-property constraint",
    schema_constraint: "Schema constraint"
});


function parseJsonValue(value, description) {

    if (value === null || value === undefined || value === "") {
        return null;
    }

    if (typeof value === "object") {
        return value;
    }

    if (typeof value !== "string") {
        throw new TypeError(`${description} must be a JSON string or object.`);
    }

    try {
        return JSON.parse(value);
    }
    catch (error) {
        throw new Error(`${description} is not valid JSON: ${error.message}`);
    }

}


function resolveSchemaReference(schema, reference) {

    if (typeof reference !== "string" || !reference.startsWith("#/")) {
        throw new Error(`Unsupported schema reference: ${reference}`);
    }

    return reference.slice(2)
        .split("/")
        .map(segment => segment.replace(/~1/g, "/").replace(/~0/g, "~"))
        .reduce((current, segment) => {
            if (
                current === null ||
                typeof current !== "object" ||
                !Object.prototype.hasOwnProperty.call(current, segment)
            ) {
                throw new Error(`Schema reference could not be resolved: ${reference}`);
            }
            return current[segment];
        }, schema);

}


function getTypeLabel(definition) {

    const types = definition?.valueType
        ?? definition?.dataType
        ?? definition?.type;

    if (types === undefined) return "";

    return (Array.isArray(types) ? types : [types]).join(" | ");

}


function describeField(definition) {

    const parts = [];
    const typeLabel = getTypeLabel(definition);

    if (typeLabel) parts.push(typeLabel);
    if (Array.isArray(definition?.allowedValues)) {
        parts.push(`Allowed: ${definition.allowedValues.map(value =>
            value === null ? "null" : String(value)
        ).join(", ")}`);
    }
    if (definition?.minimum !== undefined || definition?.maximum !== undefined) {
        parts.push(`Range: ${definition.minimum ?? "−∞"} to ${definition.maximum ?? "∞"}`);
    }

    return parts.join(" · ");

}


/**
 * Extract the schema's visible property hierarchy.
 * Internal $ref definitions are expanded for display without mutating the schema.
 *
 * @param {string|Object} schemaDefinition
 * @returns {{schema:Object, rootObjectName:string, groups:Array, leaves:Array}}
 */
export function extractSchemaPropertyTree(schemaDefinition, semanticDescriptions = {}) {

    const schema = parseJsonValue(schemaDefinition, "Schema definition");

    if (!schema || typeof schema !== "object") {
        throw new TypeError("A schema definition object is required.");
    }

    const rootObjectName = schema.rootObject;
    const rootObject = schema.objects?.[rootObjectName];

    if (!rootObject || rootObject.type !== "object") {
        throw new Error(`Schema root object '${rootObjectName ?? "<missing>"}' is invalid.`);
    }

    const groups = [];
    const leaves = [];

    for (const [propertyName, propertyDefinition] of Object.entries(rootObject.members ?? {})) {

        const referenceDefinition = propertyDefinition.$ref
            ? resolveSchemaReference(schema, propertyDefinition.$ref)
            : null;
        const fieldDefinitions = referenceDefinition?.members ?? null;
        const groupId = `group:${propertyName}`;

        const group = {
            id: groupId,
            propertyName,
            label: propertyName,
            description: propertyDefinition.description ?? referenceDefinition?.description ?? "",
            semanticDescription: semanticDescriptions instanceof Map
                ? semanticDescriptions.get(propertyName) ?? ""
                : semanticDescriptions?.[propertyName] ?? "",
            typeLabel: getTypeLabel(propertyDefinition) ||
                (referenceDefinition ? "Interpretation property" : getTypeLabel(propertyDefinition)),
            children: []
        };

        if (fieldDefinitions && Object.keys(fieldDefinitions).length > 0) {

            for (const [fieldName, fieldDefinition] of Object.entries(fieldDefinitions)) {
                const effectiveDefinition = {
                    ...fieldDefinition,
                    ...(fieldName === "value" && propertyDefinition.valueType !== undefined
                        ? { dataType: propertyDefinition.valueType }
                        : {})
                };

                const leaf = {
                    id: `property:${propertyName}.${fieldName}`,
                    groupId,
                    propertyName,
                    fieldName,
                    propertyPath: `${propertyName}.${fieldName}`,
                    label: fieldName,
                    typeLabel: describeField(effectiveDefinition),
                    description: fieldDefinition.description ?? ""
                };

                group.children.push(leaf.id);
                leaves.push(leaf);
            }

        }
        else {

            const leaf = {
                id: `property:${propertyName}`,
                groupId,
                propertyName,
                fieldName: null,
                propertyPath: propertyName,
                label: propertyName,
                typeLabel: describeField(propertyDefinition),
                description: propertyDefinition.description ?? ""
            };

            group.children.push(leaf.id);
            leaves.push(leaf);

        }

        groups.push(group);

    }

    return {
        schema,
        rootObjectName,
        groups,
        leaves
    };

}


function getOwnValue(object, propertyName) {
    if (
        object === null ||
        typeof object !== "object" ||
        !Object.prototype.hasOwnProperty.call(object, propertyName)
    ) {
        return { exists: false, value: undefined };
    }

    return { exists: true, value: object[propertyName] };
}


function getMiddleNodeId(group, label) {
    return `outcome:${group}:${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}



function mapPropertyPathToLeaf(propertyPath, tree) {

    if (typeof propertyPath !== "string" || propertyPath.trim() === "") {
        return null;
    }

    let candidate = propertyPath.trim();
    const rootPrefix = `${tree.rootObjectName}.`;

    if (candidate.startsWith(rootPrefix)) {
        candidate = candidate.slice(rootPrefix.length);
    }

    const exact = tree.leaves.find(leaf => leaf.propertyPath === candidate);
    if (exact) return exact;

    const group = tree.groups.find(item => item.propertyName === candidate);
    if (group) return { id: group.id, propertyName: group.propertyName };

    const firstSegment = candidate.split(".")[0];
    const parentGroup = tree.groups.find(item => item.propertyName === firstSegment);
    return parentGroup ? { id: parentGroup.id, propertyName: firstSegment } : null;

}


function classifyLeafValue(leaf, propertyResult, isPropertyPresent) {

    if (!isPropertyPresent) {
        return null;
    }

    if (!leaf.fieldName) {
        return propertyResult === null ? "Null value" : "Value supplied";
    }

    const field = getOwnValue(propertyResult, leaf.fieldName);

    if (!field.exists) {
        return leaf.fieldName === "status"
            ? "Status missing"
            : leaf.fieldName === "value"
                ? "Value omitted"
                : null;
    }

    switch (leaf.fieldName) {
        case "status":
            return typeof field.value === "string" && field.value.trim()
                ? field.value
                : "Status not supplied";

        case "value":
            return field.value === null ? "Null value" : "Value supplied";

        case "confidence":
            return typeof field.value === "number"
                ? "Confidence supplied"
                : "Confidence unavailable";

        case "clarificationRequired":
            return field.value === true
                ? "Clarification required"
                : field.value === false
                    ? "Clarification not required"
                    : "Clarification flag unavailable";

        case "clarification":
            return typeof field.value === "string" && field.value.trim()
                ? "Clarification text supplied"
                : field.value === null
                    ? "No clarification text"
                    : "Clarification text unavailable";

        default:
            return null;
    }

}


/**
 * Build a two-layer observation model from persisted schema and execution data.
 * Flow counts represent recorded occurrences, not unique executions.
 *
 * @param {string|Object} schemaDefinition
 * @param {Array<Object>} executionRows
 */
export function buildObservedOutcomeModel(schemaDefinition, executionRows = [], semanticDescriptions = {}) {

    if (!Array.isArray(executionRows)) {
        throw new TypeError("Execution rows must be an array.");
    }

    const tree = extractSchemaPropertyTree(schemaDefinition, semanticDescriptions);
    const middleNodeMap = new Map();
    const linkMap = new Map();
    const leafById = new Map(tree.leaves.map(leaf => [leaf.id, leaf]));
    const groupById = new Map(tree.groups.map(group => [group.id, group]));

    let structuredExecutionCount = 0;
    let validationFindingCount = 0;

    function addObservation(sourceId, group, label, detail = "") {

        const targetId = getMiddleNodeId(group, label);
        const middleNode = middleNodeMap.get(targetId) ?? {
            id: targetId,
            group,
            label,
            detail,
            count: 0
        };

        middleNode.count++;
        middleNodeMap.set(targetId, middleNode);

        const linkId = `${sourceId}->${targetId}`;
        const link = linkMap.get(linkId) ?? {
            id: linkId,
            sourceId,
            targetId,
            count: 0,
            group
        };

        link.count++;
        linkMap.set(linkId, link);

    }

    for (const row of executionRows) {

        const result = parseJsonValue(
            row.normalisedResultJson,
            `Normalised result for execution ${row.executionId ?? "<unknown>"}`
        );

        if (result && typeof result === "object" && !Array.isArray(result)) {
            structuredExecutionCount++;

            for (const group of tree.groups) {

                const property = getOwnValue(result, group.propertyName);
                const propertyResult = property.value;

                if (!property.exists) {
                    addObservation(group.id, "Data presence", "Property omitted");
                    continue;
                }

                // Instructions mode returns primitive values at the root
                // property. Semantics and Schema modes return the nested
                // interpretation-property object referenced by the schema.
                if (
                    propertyResult === null ||
                    typeof propertyResult !== "object" ||
                    Array.isArray(propertyResult)
                ) {
                    addObservation(
                        group.id,
                        "Value availability",
                        propertyResult === null ? "Null value" : "Value supplied"
                    );
                    continue;
                }

                const children = group.children
                    .map(childId => leafById.get(childId))
                    .filter(Boolean);

                for (const leaf of children) {
                    const outcome = classifyLeafValue(
                        leaf,
                        propertyResult,
                        true
                    );

                    if (outcome) {
                        const outcomeGroup = leaf.fieldName === "status"
                            ? "Interpretation status"
                            : leaf.fieldName === "confidence"
                                ? "Confidence"
                                : leaf.fieldName === "clarificationRequired"
                                    ? "Clarification"
                                    : leaf.fieldName === "clarification"
                                        ? "Clarification text"
                                        : "Value availability";

                        addObservation(leaf.id, outcomeGroup, outcome);
                    }
                }

            }

        }

        for (const finding of row.validationFindings ?? []) {
            if (!finding || typeof finding !== "object") continue;

            const mappedLeaf = mapPropertyPathToLeaf(finding.propertyPath, tree);
            const sourceId = mappedLeaf?.id
                ?? (finding.propertyPath ? "group:unmapped" : "group:unattributed");

            if (!mappedLeaf && !groupById.has(sourceId)) {
                const isUnmapped = sourceId === "group:unmapped";
                groupById.set(sourceId, {
                    id: sourceId,
                    propertyName: isUnmapped ? "unmapped" : "unattributed",
                    label: isUnmapped ? "Unmapped finding" : "Unattributed finding",
                    description: isUnmapped
                        ? `Validation property path was not found in schema '${tree.rootObjectName}'.`
                        : "Validation finding without a property path.",
                    typeLabel: "Validation evidence",
                    children: []
                });
            }

            const rule = typeof finding.rule === "string" && finding.rule.trim()
                ? finding.rule
                : "schema_constraint";
            const label = VALIDATION_RULE_LABELS[rule]
                ?? rule.replaceAll("_", " ").replace(/^\w/, char => char.toUpperCase());

            addObservation(sourceId, "Validation finding", label, finding.message ?? "");
            validationFindingCount++;

        }

    }

    const groups = [...groupById.values()];
    const middleNodes = [...middleNodeMap.values()].sort((a, b) =>
        a.group.localeCompare(b.group) || a.label.localeCompare(b.label)
    );
    const links = [...linkMap.values()].sort((a, b) =>
        a.sourceId.localeCompare(b.sourceId) || a.targetId.localeCompare(b.targetId)
    );

    return {
        schema: {
            id: tree.schema.id ?? null,
            name: tree.schema.name ?? tree.schema.id ?? "Schema",
            version: tree.schema.version ?? null,
            rootObjectName: tree.rootObjectName,
            description: tree.schema.description ?? ""
        },
        groups,
        leaves: tree.leaves,
        middleNodes,
        links,
        totals: {
            executionCount: executionRows.length,
            structuredExecutionCount,
            validationFindingCount,
            outcomeOccurrences: links.reduce((sum, link) => sum + link.count, 0)
        },
    };

}


export function formatAnalysisNumber(value) {
    return new Intl.NumberFormat("en-GB", {
        maximumFractionDigits: 0
    }).format(Number(value) || 0);
}
