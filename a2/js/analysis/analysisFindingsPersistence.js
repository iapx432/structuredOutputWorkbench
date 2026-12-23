/* =========================================
   Neo4j persistence for execution-level findings.

   Graph contract v1.0.0:
   Execution -[:HAS_ASSESSMENT]-> FindingAnalysisAssessment
   FindingAnalysisAssessment -[:IDENTIFIES]-> Finding

   A Finding contains its recommendation fields directly. There is no
   separate mutable Correction node. Source Execution and Response nodes
   are never modified.
========================================= */

function literal(value) {
    return JSON.stringify(value);
}

function properties(values) {
    const entries = Object.entries(values)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => `${key}: ${literal(value)}`);
    return `{ ${entries.join(", ")} }`;
}

/**
 * Build an append-only Cypher write for one execution-level findings assessment.
 * All data values are serialized as Cypher literals; identifiers are generated
 * by the application and validated before they are interpolated.
 */
export function buildAnalysisAssessmentCypher(assessment) {
    if (!assessment || typeof assessment !== "object") {
        throw new TypeError("An analysis assessment is required.");
    }
    if (typeof assessment.assessmentId !== "string" || !assessment.assessmentId.trim()) {
        throw new Error("The analysis assessment is missing assessmentId.");
    }
    if (typeof assessment.executionId !== "string" || !assessment.executionId.trim()) {
        throw new Error("The analysis assessment is missing executionId.");
    }
    if (!Array.isArray(assessment.findings)) {
        throw new TypeError("Analysis findings must be an array.");
    }
    if (assessment.findingsAnalysisRunId !== undefined &&
        (typeof assessment.findingsAnalysisRunId !== "string" || !assessment.findingsAnalysisRunId.trim())) {
        throw new Error("Findings Analysis run identity must be a non-empty string when supplied.");
    }

    const assessmentProperties = {
        assessmentId: assessment.assessmentId,
        assessmentVersion: assessment.assessmentVersion ?? 1,
        analysisVersion: assessment.analysisVersion,
        promptVersion: assessment.promptVersion,
        assessedAt: assessment.assessedAt,
        analysisModelProvider: assessment.analysisModelProvider,
        analysisModelTag: assessment.analysisModelTag,
        analysisModelConfigId: assessment.analysisModelConfigId,
        analysisModelConfigVersion: assessment.analysisModelConfigVersion,
        analysisModelConfigJson: assessment.analysisModelConfigJson,
        analysisThinkingMode: assessment.analysisThinkingMode ?? "provider_default",
        overallJudgement: assessment.overallJudgement,
        rationale: assessment.rationale,
        findingCount: assessment.findingCount,
        analysisRequestText: assessment.analysisRequestText,
        analysisResponseText: assessment.analysisResponseText,
        analysisThinkingContent: assessment.analysisThinkingContent,
        analysisMetricsJson: assessment.analysisMetricsJson,
        thinkingTruncated: assessment.thinkingTruncated,
        systemMessageTruncated: assessment.systemMessageTruncated,
        responseRecoveryAttempt: assessment.responseRecoveryAttempt ?? 0,
        responseRecoveryReason: assessment.responseRecoveryReason ?? null
    };

    const lines = [
        `MATCH (execution:Execution { executionId: ${literal(assessment.executionId)} })`
    ];
    if (assessment.findingsAnalysisRunId) {
        lines.push(`MATCH (findingsRun:AnalysisRun { analysisRunId: ${literal(assessment.findingsAnalysisRunId)} })`);
    }
    lines.push(
        `MERGE (assessment:FindingAnalysisAssessment { assessmentId: ${literal(assessment.assessmentId)} })`,
        `ON CREATE SET assessment += ${properties(assessmentProperties)}`,
        "MERGE (execution)-[:HAS_ASSESSMENT]->(assessment)"
    );
    if (assessment.findingsAnalysisRunId) {
        lines.push("MERGE (findingsRun)-[:HAS_FINDINGS_ASSESSMENT]->(assessment)");
    }

    assessment.findings.forEach((finding, index) => {
        if (typeof finding?.findingId !== "string" || !finding.findingId.trim()) {
            throw new Error(`Finding ${index + 1} is missing findingId.`);
        }

        const number = index + 1;
        const findingVariable = `finding${number}`;
        const relationshipVariable = `identifies${number}`;

        lines.push(
            `MERGE (${findingVariable}:Finding { findingId: ${literal(finding.findingId)} })`,
            `ON CREATE SET ${findingVariable} += ${properties({
                findingId: finding.findingId,
                assessmentId: assessment.assessmentId,
                category: finding.category,
                subcategory: finding.subcategory,
                targetAssetType: finding.targetAssetType,
                title: finding.title,
                description: finding.description,
                evidenceText: finding.evidenceText,
                recommendationTitle: finding.recommendationTitle,
                recommendationText: finding.recommendationText,
                affectedPropertyPathsJson: JSON.stringify(finding.affectedPropertyPaths ?? []),
                relatedOutcomeIdsJson: JSON.stringify(finding.relatedOutcomeIds ?? []),
                disposition: finding.disposition,
                priority: finding.priority
            })}`,
            `MERGE (assessment)-[${relationshipVariable}:IDENTIFIES]->(${findingVariable})`,
            `ON CREATE SET ${relationshipVariable}.confidence = ${literal(finding.confidence ?? null)}`
        );
    });

    lines.push(
        "RETURN execution.executionId AS executionId, assessment.assessmentId AS assessmentId"
    );

    return lines.join("\n");
}
