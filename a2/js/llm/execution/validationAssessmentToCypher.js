/*
 * Converts a post-execution validation assessment into an independent
 * Neo4j subgraph. It does not modify the Execution or Response nodes.
 */

function cypherString(value) {
    return JSON.stringify(String(value));
}

function cypherValue(value) {
    if (typeof value === "string") return cypherString(value);
    if (typeof value === "boolean") return String(value);
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    throw new TypeError(`Unsupported Cypher value: ${typeof value}`);
}

function cypherProperties(properties) {
    return `{ ${Object.entries(properties)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => `${key}: ${cypherValue(value)}`)
        .join(", ")} }`;
}

/**
 * Generate Cypher to append a ValidationAssessment and its findings to an
 * existing Execution. The existing execution evidence is never updated.
 *
 * @param {string} executionId
 * @param {object} assessment
 * @returns {string}
 */
export function validationAssessmentToCypher(executionId, assessment) {

    if (typeof executionId !== "string" || !executionId.trim()) {
        throw new Error("A non-empty executionId is required.");
    }
    if (!assessment || typeof assessment !== "object") {
        throw new Error("A validation assessment is required.");
    }
    if (typeof assessment.assessmentId !== "string" || !assessment.assessmentId.trim()) {
        throw new Error("Validation assessment identity is missing.");
    }

    const properties = {
        assessmentId: assessment.assessmentId,
        assessmentVersion: assessment.assessmentVersion ?? 1,
        validatorId: assessment.validatorId,
        validatorVersion: assessment.validatorVersion,
        mode: assessment.mode,
        schemaId: assessment.schema?.id,
        schemaVersion: assessment.schema?.version,
        assessedAt: assessment.assessedAt,
        parseStatus: assessment.parseStatus,
        validationStatus: assessment.validationStatus,
        outcome: assessment.outcome,
        isValid: assessment.isValid,
        findingCount: assessment.findingCount
    };

    const lines = [
        `MATCH (execution:Execution { executionId: ${cypherString(executionId)} })`,
        `MERGE (assessment:ValidationAssessment ${cypherProperties({
            assessmentId: assessment.assessmentId
        })})`,
        `ON CREATE SET assessment += ${cypherProperties(properties)}`,
        "MERGE (execution)-[:HAS_VALIDATION]->(assessment)"
    ];

    for (const finding of assessment.findings ?? []) {
        const findingId = `${assessment.assessmentId}:${finding.findingNumber}`;
        const findingProperties = {
            findingId,
            findingNumber: finding.findingNumber,
            propertyPath: finding.propertyPath,
            rule: finding.rule,
            message: finding.message,
            severity: "error"
        };

        lines.push(
            `MERGE (finding${finding.findingNumber}:ValidationFinding ` +
            `${cypherProperties({ findingId })})`
        );
        lines.push(
            `ON CREATE SET finding${finding.findingNumber} += ` +
            `${cypherProperties(findingProperties)}`
        );
        lines.push(
            `MERGE (assessment)-[:HAS_FINDING]->(finding${finding.findingNumber})`
        );
    }

    lines.push(
        "RETURN execution.executionId AS executionId, " +
        "assessment.assessmentId AS assessmentId"
    );

    return lines.join("\n");

}
