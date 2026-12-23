import { validateStructuredData } from "../interpretation/schemaValidator.js";

/* =========================================
   Schema Evidence Map

   Composes an independent LLM task that identifies
   exact source-text spans relevant to each Schema
   Property, validates and resolves those spans, and
   overlays deterministic taxonomy occurrence hits.

   Taxonomy is deliberately not included in the LLM
   request. The map shows the intersection between
   independently produced property spans and the
   application's taxonomy matches.
========================================= */

export const SCHEMA_EVIDENCE_MAP_DEFAULT_REPEAT_COUNT = 5;
export const SCHEMA_EVIDENCE_MAP_MAX_REPEAT_COUNT = 50;
export const TAXONOMY_HIT_MAP_STRATEGY = "lexical-occurrence";
export const TAXONOMY_HIT_MAP_STRATEGY_VERSION = 1;

const TOKEN_STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "by",
    "can", "could", "did", "do", "does", "for", "from", "had", "has",
    "have", "he", "her", "here", "him", "his", "how", "i", "if", "in",
    "into", "is", "it", "its", "may", "me", "my", "no", "not", "of",
    "on", "or", "our", "she", "so", "than", "that", "the", "their",
    "them", "then", "there", "these", "they", "this", "those", "to", "up",
    "us", "was", "we", "were", "what", "when", "where", "which", "who",
    "why", "will", "with", "would", "you", "your"
]);

const PROPERTY_COLOURS = Object.freeze([
    "102, 170, 204",
    "194, 156, 112",
    "151, 184, 139",
    "173, 151, 202",
    "202, 151, 165",
    "133, 177, 174"
]);

function getRootMembers(schemaAsset) {
    const root = schemaAsset?.objects?.[schemaAsset.rootObject];
    if (!root || root.type !== "object" || !root.members || typeof root.members !== "object") {
        throw new Error(`Schema root object '${schemaAsset?.rootObject ?? "<missing>"}' is not defined.`);
    }
    return root.members;
}

function getPropertyDescriptors(schemaAsset, semanticsAsset) {
    const meanings = new Map(
        (semanticsAsset?.propertyMeanings ?? []).map(item => [item.property, item.description])
    );

    return Object.entries(getRootMembers(schemaAsset)).map(([property, definition]) => ({
        property,
        definition,
        meaning: meanings.get(property) ?? definition?.description ?? "No semantic description supplied."
    }));
}

function buildEvidenceMapJsonSchema(propertyNames) {
    const properties = {};
    for (const propertyName of propertyNames) {
        properties[propertyName] = {
            type: "array",
            items: { type: "string" },
            description: "Zero or more exact, verbatim contiguous excerpts from the original Question. Empty when no supporting text is present."
        };
    }

    return {
        type: "object",
        properties,
        required: [...propertyNames],
        additionalProperties: false
    };
}

/**
 * Compose a repeatable combined interpretation/evidence request.
 *
 * The source Schema-mode request is retained from the original Question batch,
 * so its exact guidance, semantics, examples and frozen reference context are
 * reused. The output schema wraps the normal structured interpretation and
 * the independent source-span annotations in one constrained response.
 */
export function buildCombinedEvidenceMapJsonSchema({ structuredOutputSchema, propertyNames }) {
    if (!structuredOutputSchema || typeof structuredOutputSchema !== "object") {
        throw new Error("Schema Evidence Map requires the original structured-output JSON Schema.");
    }
    if (!Array.isArray(propertyNames) || propertyNames.length === 0) {
        throw new Error("Schema Evidence Map requires at least one Schema Property.");
    }

    return {
        type: "object",
        properties: {
            structuredOutput: structuredOutputSchema,
            evidenceSpans: buildEvidenceMapJsonSchema(propertyNames)
        },
        required: ["structuredOutput", "evidenceSpans"],
        additionalProperties: false
    };
}

export function composeSchemaEvidenceMapRequest({ resolvedExperiment, question, sourceComposedRequest }) {
    if (!resolvedExperiment?.experiment || !resolvedExperiment?.assets) {
        throw new Error("Schema Evidence Map requires a resolved Experiment.");
    }
    if (typeof question !== "string" || !question.trim()) {
        throw new Error("Schema Evidence Map requires the original Question text.");
    }

    const { schema, semantics, modelConfig } = resolvedExperiment.assets;
    if (!schema || !semantics || !modelConfig) {
        throw new Error("Schema Evidence Map requires Schema, Semantics and Model Configuration assets.");
    }
    if (
        !sourceComposedRequest ||
        sourceComposedRequest.mode !== "schema" ||
        !sourceComposedRequest.jsonSchema ||
        !Array.isArray(sourceComposedRequest.messages)
    ) {
        throw new Error(
            "Schema Evidence Map requires the original composed Schema-mode request, including its JSON Schema and reference context."
        );
    }

    const descriptors = getPropertyDescriptors(schema, semantics);
    const propertyNames = descriptors.map(item => item.property);
    const systemIndex = sourceComposedRequest.messages.findIndex(message => message.role === "system");
    if (systemIndex < 0) {
        throw new Error("The original Schema-mode request is missing its system instructions.");
    }
    const userMessage = sourceComposedRequest.messages.find(message =>
        message.role === "user" &&
        typeof message.content === "string" &&
        message.content.includes(question)
    );
    if (!userMessage) {
        throw new Error("The original Schema-mode request does not contain the captured Question text.");
    }

    const evidenceInstructions = [
        "ADDITIONAL TASK: SOURCE-TEXT EVIDENCE ANNOTATION",
        "You must return both outputs in the single response.",
        "1. structuredOutput: Interpret the original Question normally, following all preceding Experiment guidance, semantic definitions, examples, reference-context instructions and the supplied structured-output schema. This must have exactly the same property structure and interpretation-field structure as a normal Schema-mode answer.",
        "2. evidenceSpans: Independently identify zero or more exact, contiguous excerpts from the original Question that provide textual evidence relevant to each Schema Property.",
        "For evidenceSpans, return the smallest useful verbatim excerpt or excerpts. Preserve exact original spelling, capitalisation, punctuation and spacing. A single excerpt may support more than one property, and a property may have multiple excerpts. Use an empty array when no relevant text is present.",
        "Do not paraphrase, normalise, infer missing wording, invent text or return character offsets for evidenceSpans.",
        "Keep the two outputs conceptually separate: evidenceSpans contains source wording, while structuredOutput contains the interpretation produced under the original Experiment instructions. Do not insert excerpts into structuredOutput or let the span-annotation task replace the normal interpretation task.",
        "Return only the combined JSON object required by the response schema. It must contain exactly two top-level properties: structuredOutput and evidenceSpans. Put the normal nested interpretation object under structuredOutput, and the property-keyed arrays of exact excerpts under evidenceSpans."
    ].join("\n");

    const sourcePromptComponents = sourceComposedRequest.promptComponents ?? {};
    const sourceStaticGuidance = sourcePromptComponents.staticGuidanceContent ??
        sourceComposedRequest.messages[systemIndex].content;
    const referenceContextContent = sourcePromptComponents.referenceContextContent ?? null;
    const staticGuidanceContent = [sourceStaticGuidance, evidenceInstructions]
        .filter(Boolean)
        .join("\n\n");
    const effectiveSystemMessageContent = [staticGuidanceContent, referenceContextContent]
        .filter(Boolean)
        .join("\n\n");

    const messages = sourceComposedRequest.messages.map((message, index) =>
        index === systemIndex
            ? { ...message, content: effectiveSystemMessageContent }
            : { ...message }
    );

    const promptComponents = {
        ...sourcePromptComponents,
        staticGuidanceContent,
        referenceContextContent,
        effectiveSystemMessageContent
    };

    return {
        provider: sourceComposedRequest.provider ?? modelConfig.model?.provider,
        model: sourceComposedRequest.model ?? modelConfig.model?.tag,
        mode: "schema-evidence-map",
        modelConfig: sourceComposedRequest.modelConfig ?? modelConfig,
        messages,
        promptComponents,
        jsonSchema: buildCombinedEvidenceMapJsonSchema({
            structuredOutputSchema: sourceComposedRequest.jsonSchema,
            propertyNames
        }),
        propertyNames,
        sourceMode: "schema"
    };
}

function findExactOccurrences(question, excerpt) {
    const occurrences = [];
    if (typeof excerpt !== "string" || excerpt.length === 0) return occurrences;

    let fromIndex = 0;
    while (fromIndex <= question.length - excerpt.length) {
        const index = question.indexOf(excerpt, fromIndex);
        if (index < 0) break;
        occurrences.push({ start: index, end: index + excerpt.length });
        fromIndex = index + Math.max(1, excerpt.length);
    }
    return occurrences;
}

/**
 * Parse an LLM evidence-map response and resolve only exact excerpts to
 * deterministic UTF-16 source offsets. Repeated identical excerpts are
 * retained as ambiguous candidates rather than painted as certain spans.
 */
export function parseSchemaEvidenceMapResponse({ question, schemaAsset, responseText }) {
    const propertyNames = Object.keys(getRootMembers(schemaAsset));
    let parsed;

    try {
        parsed = JSON.parse(responseText);
    }
    catch (error) {
        return {
            usable: false,
            status: "invalid-json",
            errors: [`Response was not valid JSON: ${error.message}`],
            propertySpans: {},
            ambiguousSpans: {},
            invalidSpans: {}
        };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return {
            usable: false,
            status: "invalid-shape",
            errors: ["Response must be a JSON object keyed by Schema Property."],
            propertySpans: {},
            ambiguousSpans: {},
            invalidSpans: {}
        };
    }

    const errors = [];
    const propertySpans = {};
    const ambiguousSpans = {};
    const invalidSpans = {};

    for (const key of Object.keys(parsed)) {
        if (!propertyNames.includes(key)) {
            errors.push(`Unexpected Schema Property '${key}'.`);
        }
    }

    for (const propertyName of propertyNames) {
        propertySpans[propertyName] = [];
        ambiguousSpans[propertyName] = [];
        invalidSpans[propertyName] = [];

        const excerpts = parsed[propertyName];
        if (!Array.isArray(excerpts)) {
            errors.push(`Property '${propertyName}' must contain an array of exact excerpts.`);
            continue;
        }

        for (const excerpt of excerpts) {
            if (typeof excerpt !== "string" || excerpt.length === 0) {
                invalidSpans[propertyName].push({
                    value: excerpt,
                    reason: "Excerpt must be a non-empty string."
                });
                continue;
            }

            const occurrences = findExactOccurrences(question, excerpt);
            if (occurrences.length === 0) {
                invalidSpans[propertyName].push({
                    value: excerpt,
                    reason: "Excerpt is not an exact substring of the original Question."
                });
            }
            else if (occurrences.length > 1) {
                ambiguousSpans[propertyName].push({
                    text: excerpt,
                    candidates: occurrences
                });
            }
            else {
                const occurrence = occurrences[0];
                propertySpans[propertyName].push({
                    text: excerpt,
                    ...occurrence
                });
            }
        }
    }

    const missingProperties = propertyNames.filter(name => !Object.hasOwn(parsed, name));
    for (const name of missingProperties) {
        errors.push(`Response omitted required Schema Property '${name}'.`);
    }

    const hasPartialSpans = Object.values(ambiguousSpans).some(items => items.length > 0) ||
        Object.values(invalidSpans).some(items => items.length > 0);

    return {
        usable: errors.length === 0,
        status: errors.length > 0
            ? "invalid-shape"
            : hasPartialSpans
                ? "partial"
                : "completed",
        errors,
        propertySpans,
        ambiguousSpans,
        invalidSpans,
        returnedSpanCount: Object.values(propertySpans).reduce((sum, items) => sum + items.length, 0),
        ambiguousSpanCount: Object.values(ambiguousSpans).reduce((sum, items) => sum + items.length, 0),
        invalidSpanCount: Object.values(invalidSpans).reduce((sum, items) => sum + items.length, 0)
    };
}


/**
 * Parse the combined response, validate its normal structured interpretation
 * against the project schema, and resolve the exact excerpts independently.
 * `usable` continues to describe the evidence-span result; structured-output
 * validation is exposed separately so the two forms of evidence are not
 * conflated.
 */
export function parseCombinedSchemaEvidenceMapResponse({ question, schemaAsset, responseText }) {
    let parsed;
    try {
        parsed = JSON.parse(responseText);
    }
    catch (error) {
        return {
            usable: false,
            responseUsable: false,
            status: "invalid-json",
            errors: [`Response was not valid JSON: ${error.message}`],
            structuredOutput: null,
            evidenceSpans: null,
            structuredOutputValidation: {
                isValid: false,
                status: "not-run",
                errors: ["Structured output could not be validated because the combined response was not valid JSON."]
            },
            propertySpans: {},
            ambiguousSpans: {},
            invalidSpans: {}
        };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return {
            usable: false,
            responseUsable: false,
            status: "invalid-shape",
            errors: ["Combined response must be a JSON object."],
            structuredOutput: null,
            evidenceSpans: null,
            structuredOutputValidation: {
                isValid: false,
                status: "not-run",
                errors: ["Structured output was not present as an object."]
            },
            propertySpans: {},
            ambiguousSpans: {},
            invalidSpans: {}
        };
    }

    const envelopeErrors = [];
    const expectedKeys = ["structuredOutput", "evidenceSpans"];
    for (const key of Object.keys(parsed)) {
        if (!expectedKeys.includes(key)) {
            envelopeErrors.push(`Unexpected combined-response property '${key}'.`);
        }
    }
    for (const key of expectedKeys) {
        if (!Object.hasOwn(parsed, key)) {
            envelopeErrors.push(`Combined response omitted required property '${key}'.`);
        }
    }

    const structuredOutput = parsed.structuredOutput ?? null;
    const evidenceSpans = parsed.evidenceSpans ?? null;
    const structuredOutputErrors = [];

    if (
        !structuredOutput ||
        typeof structuredOutput !== "object" ||
        Array.isArray(structuredOutput)
    ) {
        structuredOutputErrors.push("structuredOutput must be a JSON object.");
    }
    else {
        try {
            structuredOutputErrors.push(
                ...validateStructuredData(structuredOutput, schemaAsset, "schema")
            );
        }
        catch (error) {
            structuredOutputErrors.push(`Schema validation could not be completed: ${error.message}`);
        }
    }

    const spanResult = parseSchemaEvidenceMapResponse({
        question,
        schemaAsset,
        responseText: JSON.stringify(evidenceSpans)
    });

    const responseUsable = envelopeErrors.length === 0 &&
        structuredOutput !== null &&
        typeof structuredOutput === "object" &&
        !Array.isArray(structuredOutput) &&
        evidenceSpans !== null &&
        typeof evidenceSpans === "object" &&
        !Array.isArray(evidenceSpans);

    return {
        ...spanResult,
        usable: responseUsable && spanResult.usable,
        status: responseUsable ? spanResult.status : "invalid-shape",
        spanStatus: spanResult.status,
        responseUsable,
        errors: [...envelopeErrors, ...spanResult.errors],
        structuredOutput,
        evidenceSpans,
        structuredOutputValidation: {
            isValid: structuredOutputErrors.length === 0,
            status: structuredOutputErrors.length === 0 ? "passed" : "failed",
            errors: structuredOutputErrors
        }
    };
}

function findPhraseOccurrences(question, phrase) {
    const occurrences = [];
    const words = String(phrase ?? "").trim().split(/\s+/u).filter(Boolean);
    if (words.length === 0) return occurrences;

    const pattern = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
    const expression = new RegExp(`(?<![\\p{L}\\p{N}_])${pattern}(?![\\p{L}\\p{N}_])`, "giu");

    for (const match of question.matchAll(expression)) {
        occurrences.push({
            start: match.index,
            end: match.index + match[0].length
        });
    }

    return occurrences;
}

function tokenizeDescription(description) {
    return [...new Set(
        (String(description ?? "").match(/[\p{L}\p{N}]+/gu) ?? [])
            .filter(token => token.length > 2 && !TOKEN_STOP_WORDS.has(token.toLowerCase()))
    )];
}

/**
 * Find all lexical taxonomy occurrences in the Question. Each HIT is one
 * source-text occurrence; its FINDS are the taxonomy terms/fields that match
 * that occurrence. Canonical names and synonyms are matched as phrases;
 * descriptions contribute exact word matches. Grammatical metadata is not
 * searched as vocabulary.
 */
export function buildTaxonomyHitMap({ question, taxonomy }) {
    if (typeof question !== "string") {
        throw new TypeError("Taxonomy hit mapping requires Question text.");
    }

    if (!taxonomy) {
        return {
            taxonomy: null,
            strategy: TAXONOMY_HIT_MAP_STRATEGY,
            strategyVersion: TAXONOMY_HIT_MAP_STRATEGY_VERSION,
            matchingRules: {
                canonicalName: "Case-insensitive whole-phrase matching.",
                synonyms: "Case-insensitive whole-phrase matching.",
                description: "Case-insensitive exact whole-word matching of unique non-stopword tokens of at least three characters.",
                form: "Not searched."
            },
            hitCount: 0,
            findCount: 0,
            hits: []
        };
    }

    const hitsByRange = new Map();

    const addFind = (occurrence, term, field, matchedValue) => {
        const key = `${occurrence.start}:${occurrence.end}`;
        if (!hitsByRange.has(key)) {
            hitsByRange.set(key, {
                start: occurrence.start,
                end: occurrence.end,
                text: question.slice(occurrence.start, occurrence.end),
                findsByTerm: new Map()
            });
        }

        const hit = hitsByRange.get(key);
        if (!hit.findsByTerm.has(term.id)) {
            hit.findsByTerm.set(term.id, {
                termId: term.id,
                canonicalName: term.canonicalName,
                matchedFields: [],
                matchedValues: []
            });
        }

        const find = hit.findsByTerm.get(term.id);
        if (!find.matchedFields.includes(field)) find.matchedFields.push(field);
        if (!find.matchedValues.includes(matchedValue)) find.matchedValues.push(matchedValue);
    };

    for (const term of taxonomy.terms ?? []) {
        const phraseValues = [
            { field: "canonicalName", values: [term.canonicalName] },
            { field: "synonyms", values: Array.isArray(term.synonyms) ? term.synonyms : [] }
        ];

        for (const { field, values } of phraseValues) {
            for (const value of values) {
                if (typeof value !== "string" || !value.trim()) continue;
                for (const occurrence of findPhraseOccurrences(question, value)) {
                    addFind(occurrence, term, field, value);
                }
            }
        }

        for (const token of tokenizeDescription(term.description)) {
            for (const occurrence of findPhraseOccurrences(question, token)) {
                addFind(occurrence, term, "description", token);
            }
        }
    }

    const hits = [...hitsByRange.values()]
        .sort((left, right) => left.start - right.start || left.end - right.end)
        .map((hit, index) => ({
            id: `hit-${index + 1}`,
            start: hit.start,
            end: hit.end,
            text: hit.text,
            finds: [...hit.findsByTerm.values()].map(find => ({
                ...find,
                matchedFields: find.matchedFields.sort(),
                matchedValues: find.matchedValues.sort()
            })).sort((left, right) => left.canonicalName.localeCompare(right.canonicalName))
        }));

    return {
        taxonomy: { id: taxonomy.id, version: taxonomy.version },
        strategy: TAXONOMY_HIT_MAP_STRATEGY,
        strategyVersion: TAXONOMY_HIT_MAP_STRATEGY_VERSION,
        matchingRules: {
            canonicalName: "Case-insensitive whole-phrase matching.",
            synonyms: "Case-insensitive whole-phrase matching.",
            description: "Case-insensitive exact whole-word matching of unique non-stopword tokens of at least three characters.",
            form: "Not searched."
        },
        hitCount: hits.length,
        findCount: hits.reduce((sum, hit) => sum + hit.finds.length, 0),
        hits
    };
}

function getRunSpans(run, propertyName) {
    if (!run?.usable) return [];
    return run.propertySpans?.[propertyName] ?? [];
}

function spanSetKey(spans) {
    return spans.map(span => `${span.start}:${span.end}`).sort().join("|");
}

/** Build repeatability and taxonomy-intersection measures for rendering. */
export function buildSchemaEvidenceMap({ question, schemaAsset, semanticsAsset = null, taxonomy = null, mapRuns = [] }) {
    const descriptors = getPropertyDescriptors(schemaAsset, semanticsAsset);
    const propertyNames = descriptors.map(item => item.property);
    const meanings = new Map(descriptors.map(item => [item.property, item.meaning]));
    const usableRuns = mapRuns.filter(run => run?.usable === true);

    const properties = propertyNames.map((propertyName, propertyIndex) => {
        const characterSupport = new Array(question.length).fill(0);
        const spanSetCounts = new Map();
        let runsWithEvidence = 0;
        let ambiguousSpanCount = 0;
        let invalidSpanCount = 0;

        for (const run of usableRuns) {
            const spans = getRunSpans(run, propertyName);
            if (spans.length > 0) runsWithEvidence++;

            const mask = new Uint8Array(question.length);
            for (const span of spans) {
                for (let index = span.start; index < span.end; index++) mask[index] = 1;
            }
            for (let index = 0; index < mask.length; index++) {
                if (mask[index]) characterSupport[index]++;
            }

            const key = spanSetKey(spans);
            spanSetCounts.set(key, (spanSetCounts.get(key) ?? 0) + 1);
            ambiguousSpanCount += run.ambiguousSpans?.[propertyName]?.length ?? 0;
            invalidSpanCount += run.invalidSpans?.[propertyName]?.length ?? 0;
        }

        const dominantSpanSet = [...spanSetCounts.entries()]
            .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))[0] ?? ["", 0];

        return {
            property: propertyName,
            meaning: meanings.get(propertyName) ?? "No semantic description supplied.",
            colour: PROPERTY_COLOURS[propertyIndex % PROPERTY_COLOURS.length],
            characterSupport,
            denominator: usableRuns.length,
            runsWithEvidence,
            dominantSpanSetFrequency: dominantSpanSet[1],
            dominantSpanSetKey: dominantSpanSet[0],
            ambiguousSpanCount,
            invalidSpanCount
        };
    });

    const taxonomyHitMap = buildTaxonomyHitMap({ question, taxonomy });
    const intersections = taxonomyHitMap.hits.map(hit => ({
        ...hit,
        propertyIntersections: properties.map(property => {
            let overlapRuns = 0;
            let containedRuns = 0;

            for (const run of usableRuns) {
                const spans = getRunSpans(run, property.property);
                const overlaps = spans.filter(span => span.start < hit.end && span.end > hit.start);
                if (overlaps.length > 0) overlapRuns++;
                if (overlaps.some(span => span.start <= hit.start && span.end >= hit.end)) {
                    containedRuns++;
                }
            }

            return {
                property: property.property,
                overlapRuns,
                containedRuns,
                denominator: usableRuns.length
            };
        })
    }));

    return {
        question,
        schema: {
            id: schemaAsset.id,
            version: schemaAsset.version,
            name: schemaAsset.name,
            rootObject: schemaAsset.rootObject
        },
        requestCount: mapRuns.length,
        usableRunCount: usableRuns.length,
        partialRunCount: mapRuns.filter(run => run?.status === "partial").length,
        failedRunCount: mapRuns.filter(run => run?.usable !== true).length,
        properties,
        taxonomyHitMap,
        intersections,
        mapRuns
    };
}

export function getSchemaEvidenceMapOpacity(supportCount, denominator) {
    if (!Number.isSafeInteger(supportCount) || supportCount <= 0 ||
        !Number.isSafeInteger(denominator) || denominator <= 0) {
        return 0;
    }
    return Math.max(0, Math.min(1, supportCount / denominator));
}
