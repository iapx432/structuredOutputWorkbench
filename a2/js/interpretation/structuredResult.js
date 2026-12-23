/* =========================================
   Structured Result

   Parses JSON content returned by an LLM and
   validates it directly against the resolved
   project-defined schema asset.

   It does not execute LLM requests or know
   anything about provider-specific formats.
========================================= */

import { validateStructuredData } from "./schemaValidator.js";


export class StructuredResult {

    constructor(rawContent, schemaAsset, mode) {

        this.rawContent = rawContent;
        this.schemaAsset = schemaAsset;
        this.mode = mode;

        this.data = null;
        this.errors = [];
        this.parseStatus = "not_attempted";
        this.assessedAt = new Date().toISOString();
        this.assessmentId = globalThis.crypto?.randomUUID?.()
            ?? `validation-${Date.now()}-${Math.random().toString(16).slice(2)}`;

        this.parse();
    }


    parse() {

        if (typeof this.rawContent !== "string") {
            this.parseStatus = "failed";
            this.errors.push("Response content must be a string.");
            return;
        }

        let jsonText = this.rawContent.trim();

        jsonText = jsonText
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/, "");

        try {
            this.data = JSON.parse(jsonText);
        }
        catch (error) {
            this.parseStatus = "failed";
            this.errors.push(`Invalid JSON: ${error.message}`);
            return;
        }

        this.parseStatus = "passed";

        try {
            this.errors.push(
                ...validateStructuredData(this.data, this.schemaAsset, this.mode)
            );
        }
        catch (error) {
            this.errors.push(`Schema validation could not be completed: ${error.message}`);
        }

    }


    isValid() {
        return this.errors.length === 0;
    }


    getData() {
        return this.data;
    }


    getErrors() {
        return this.errors;
    }


    getAssessment() {

        const findings = this.errors.map((message, index) => ({
            findingNumber: index + 1,
            propertyPath: extractPropertyPath(
                message,
                this.schemaAsset?.rootObject
            ),
            rule: classifyValidationMessage(message),
            message
        }));

        const validationStatus = this.parseStatus !== "passed"
            ? "not_run"
            : this.errors.length === 0
                ? "passed"
                : "failed";

        return {
            assessmentId: this.assessmentId,
            assessmentVersion: 1,
            validatorId: "project-schema-validator",
            validatorVersion: 1,
            mode: this.mode ?? null,
            schema: {
                id: this.schemaAsset?.id ?? null,
                version: this.schemaAsset?.version ?? null
            },
            assessedAt: this.assessedAt,
            parseStatus: this.parseStatus,
            validationStatus,
            outcome: this.isValid() ? "passed" : "failed",
            isValid: this.isValid(),
            findingCount: findings.length,
            findings
        };

    }

}


function extractPropertyPath(message, rootObjectName) {

    let candidate = message;

    for (const prefix of ["Missing required property: ", "Unexpected property: "]) {
        if (candidate.startsWith(prefix)) {
            candidate = candidate.slice(prefix.length);
            break;
        }
    }

    const match = candidate.match(
        /^([A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*)\s+(?:must|failed|is|cannot|should)\b/
    );

    if (!match) return null;

    let propertyPath = match[1];
    const rootPrefix = rootObjectName ? `${rootObjectName}.` : null;

    if (rootPrefix && propertyPath.startsWith(rootPrefix)) {
        propertyPath = propertyPath.slice(rootPrefix.length);
    }

    return propertyPath === rootObjectName ? null : propertyPath;

}


function classifyValidationMessage(message) {

    if (message.startsWith("Invalid JSON:") || message.includes("must be a string")) {
        return "json_parse";
    }
    if (message.startsWith("Schema validation could not be completed:")) {
        return "validator_error";
    }
    if (message.startsWith("Missing required property:")) {
        return "required_property";
    }
    if (message.startsWith("Unexpected property:")) {
        return "additional_property";
    }
    if (message.includes("must have type") || message.includes("must be an object")) {
        return "type";
    }
    if (message.includes("must be one of:")) {
        return "enumeration";
    }
    if (message.includes("clarification")) {
        return "clarification_consistency";
    }
    if (message.includes("when ") && message.includes("must equal")) {
        return "cross_property_constraint";
    }

    return "schema_constraint";

}
