/* =========================================
   External Request Composer

   Composes provider-neutral interpretation
   messages from a resolved experiment's assets.

   It does not execute requests. The application
   uses this composer for all interpretation modes.
========================================= */

import { MODES } from "./modes.js";
import {
    resolveReferenceContextValues,
    formatReferenceContextMessage
} from "./referenceContext.js";


function getMarkdownSection(markdown, heading, level) {

    const lines = markdown.split(/\r?\n/);
    const headingPrefix = "#".repeat(level);
    const startIndex = lines.findIndex(
        line => line.trim() === `${headingPrefix} ${heading}`
    );

    if (startIndex < 0) {
        throw new Error(`Guidance is missing the '${heading}' section.`);
    }

    let endIndex = lines.length;

    for (let index = startIndex + 1; index < lines.length; index++) {
        const match = lines[index].match(/^(#+)\s+/);
        if (match && match[1].length <= level) {
            endIndex = index;
            break;
        }
    }

    return lines.slice(startIndex + 1, endIndex).join("\n").trim();

}


function markdownParagraphsToInstructions(markdown) {

    return markdown
        .split(/\r?\n\s*\r?\n/)
        .map(paragraph => paragraph
            .split(/\r?\n/)
            .map(line => line.trim())
            .join(" ")
            .replace(/^`([^`]*)`$/, "$1")
            .trim()
        )
        .filter(Boolean)
        .join("\n");

}


function getRootObject(schemaAsset) {

    const rootObject = schemaAsset?.objects?.[schemaAsset.rootObject];

    if (!rootObject || rootObject.type !== "object" || !rootObject.members) {
        throw new Error(
            `Schema root object '${schemaAsset?.rootObject ?? "<missing>"}' is not defined.`
        );
    }

    return rootObject;

}


function getPropertyNames(schemaAsset) {

    return Object.keys(getRootObject(schemaAsset).members);

}


function getModeSpecificInstruction(guidance, heading) {

    const modeSection = getMarkdownSection(
        guidance,
        "Mode-specific instructions",
        2
    );

    const section = getMarkdownSection(modeSection, heading, 3);
    return markdownParagraphsToInstructions(section);

}


function formatSemanticInstructions(semantics, examples) {

    const propertyDescriptions = semantics.propertyMeanings
        .map(property => `- ${property.property}: ${property.description}`)
        .join("\n");

    const exampleDescriptions = examples.examples
        .map((example, index) => {
            return `Example ${index + 1}:\nInput: ${example.input}\nExpected interpretation:\n${JSON.stringify(example.output, null, 2)}`;
        })
        .join("\n\n");

    const fieldMeaning = field => {
        const entry = semantics.interpretationFields.find(
            item => item.field === field
        );
        if (!entry) {
            throw new Error(`Semantics asset is missing interpretation field '${field}'.`);
        }
        return entry.meaning;
    };

    const statusDescriptions = semantics.statuses
        .map(status => `  ${status.value}\n  ${status.meaning}`)
        .join("\n\n");

    return `
SCHEMA SEMANTICS

Schema name:
${semantics.name}

Description:
${semantics.description}


PROPERTY MEANINGS

${propertyDescriptions}


COMMON INTERPRETATION STRUCTURE

Every property must contain the following fields:

- value
  ${fieldMeaning("value")}

- confidence
  ${fieldMeaning("confidence")}

- status
  ${fieldMeaning("status")}

${statusDescriptions}

- clarificationRequired
  ${fieldMeaning("clarificationRequired")}

- clarification
  ${fieldMeaning("clarification")}


INTERPRETATION GUIDANCE

${semantics.interpretationGuidance.map((item, index) => `${index + 1}. ${item}`).join("\n\n")}


EXAMPLES

${exampleDescriptions}
`;

}


function resolveLocalReference(root, reference) {

    if (typeof reference !== "string" || !reference.startsWith("#/")) {
        throw new Error(`Schema reference must be an internal JSON pointer: ${reference}`);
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


function convertMemberDefinition(memberDefinition, propertyDefinition, semanticsDescription) {

    if (propertyDefinition?.valueType !== undefined) {
        const result = {
            type: propertyDefinition.valueType,
            description: semanticsDescription ?? memberDefinition.description
        };

        if (propertyDefinition.allowedValues !== undefined) {
            result.enum = propertyDefinition.allowedValues;
        }

        return result;
    }

    const result = {};

    if (memberDefinition.dataType !== undefined) {
        result.type = memberDefinition.dataType;
    }

    if (memberDefinition.minimum !== undefined) {
        result.minimum = memberDefinition.minimum;
    }

    if (memberDefinition.maximum !== undefined) {
        result.maximum = memberDefinition.maximum;
    }

    if (memberDefinition.allowedValues !== undefined) {
        result.enum = memberDefinition.allowedValues;
    }

    if (memberDefinition.description !== undefined) {
        result.description = memberDefinition.description;
    }

    return result;

}


/**
 * Convert the project's declarative schema into the JSON Schema constraint
 * currently sent to Ollama. This is a provider-output adapter, not the
 * definition format used to author the schema asset.
 */
export function buildProviderJsonSchema(schemaAsset, semanticsAsset) {

    const rootObject = getRootObject(schemaAsset);
    const propertyDescriptions = new Map(
        (semanticsAsset?.propertyMeanings ?? []).map(item => [
            item.property,
            item.description
        ])
    );

    const properties = {};

    for (const [propertyName, propertyDefinition] of Object.entries(rootObject.members)) {

        const commonDefinition = resolveLocalReference(
            schemaAsset,
            propertyDefinition.$ref
        );

        const commonMembers = commonDefinition.members;
        const interpretationProperties = {};

        for (const [memberName, memberDefinition] of Object.entries(commonMembers)) {

            const description = memberName === "value"
                ? propertyDescriptions.get(propertyName)
                : undefined;

            interpretationProperties[memberName] = convertMemberDefinition(
                memberDefinition,
                memberName === "value" ? propertyDefinition : null,
                description
            );

        }

        properties[propertyName] = {
            type: "object",
            properties: interpretationProperties,
            required: commonDefinition.requiredMembers,
            additionalProperties: commonDefinition.allowAdditionalMembers === true
        };

    }

    return {
        type: "object",
        properties,
        required: rootObject.requiredMembers,
        additionalProperties: rootObject.allowAdditionalMembers === true
    };

}


function buildBaseInstructions(guidance, schemaAsset) {

    const baseSection = getMarkdownSection(guidance, "Base instructions", 2);
    const propertyNames = getPropertyNames(schemaAsset).join(", ");

    return markdownParagraphsToInstructions(baseSection)
        .replaceAll("{{propertyNames}}", propertyNames);

}


function composePromptComponents({
    assets,
    mode,
    runtimeContext = {}
}) {

    if (!Object.prototype.hasOwnProperty.call(MODES, mode)) {
        throw new Error(`Unknown interpretation mode: ${mode}`);
    }

    if (mode === "reasoning") {
        return {
            staticGuidanceContent: null,
            referenceContextContent: null,
            referenceContextValues: null,
            effectiveSystemMessageContent: null
        };
    }

    const guidance = assets.guidance;
    const schemaAsset = assets.schema;
    const instructions = buildBaseInstructions(guidance, schemaAsset);

    let staticGuidanceContent = instructions;

    if (MODES[mode].semantics) {
        staticGuidanceContent += "\n\n" + formatSemanticInstructions(
            assets.semantics,
            assets.examples
        );

        const semanticsInstruction = getModeSpecificInstruction(
            guidance,
            "When semantics are enabled"
        );

        staticGuidanceContent += "\n\n" + semanticsInstruction;
    }

    if (MODES[mode].schema) {
        const schemaInstruction = getModeSpecificInstruction(
            guidance,
            "When schema-constrained output is enabled"
        );

        staticGuidanceContent += "\n\n" + schemaInstruction;
    }

    const referenceContextValues = resolveReferenceContextValues(
        assets.referenceContext,
        runtimeContext
    );

    const referenceContextContent = formatReferenceContextMessage(
        assets.referenceContext,
        referenceContextValues
    );

    // Keep the exact separator and assembly order used by the original
    // composer. The component snapshots are observational metadata only.
    const effectiveSystemMessageContent =
        staticGuidanceContent + "\n\n" + referenceContextContent;

    return {
        staticGuidanceContent,
        referenceContextContent,
        referenceContextValues,
        effectiveSystemMessageContent
    };

}


export function composeExternalMessages({
    assets,
    userQuestion,
    mode,
    runtimeContext = {}
}) {

    if (typeof userQuestion !== "string") {
        throw new Error("User question must be a string.");
    }

    const promptComponents = composePromptComponents({
        assets,
        mode,
        runtimeContext
    });

    if (mode === "reasoning") {
        return [{ role: "user", content: userQuestion }];
    }

    return [
        {
            role: "system",
            content: promptComponents.effectiveSystemMessageContent
        },
        { role: "user", content: userQuestion }
    ];

}



/**
 * Compose the provider-neutral request ingredients for one interpretation.
 * The provider adapter converts these into its native HTTP request format.
 */
export function composeExternalRequest({
    resolvedExperiment,
    userQuestion,
    mode,
    runtimeContext = {}
}) {

    if (!resolvedExperiment?.assets) {
        throw new Error("A resolved experiment with assets is required.");
    }

    const assets = resolvedExperiment.assets;
    const modelConfig = assets.modelConfig;

    if (typeof userQuestion !== "string") {
        throw new Error("User question must be a string.");
    }

    const promptComponents = composePromptComponents({
        assets,
        mode,
        runtimeContext
    });

    const messages = mode === "reasoning"
        ? [{ role: "user", content: userQuestion }]
        : [
            {
                role: "system",
                content: promptComponents.effectiveSystemMessageContent
            },
            { role: "user", content: userQuestion }
        ];

    return {
        provider: modelConfig.model.provider,
        model: modelConfig.model.tag,
        mode,
        modelConfig,
        messages,
        promptComponents,
        jsonSchema: MODES[mode].schema
            ? buildProviderJsonSchema(assets.schema, assets.semantics)
            : null
    };

}
