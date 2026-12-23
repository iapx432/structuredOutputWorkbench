/* =========================================
   Neo4j persistence for cross-execution synthesis.

   Keeps per-execution Assessment/Issue/Correction records
   intact and adds a separate, versioned synthesis graph:
   Schema -> IssueSynthesis -> UnderlyingIssue -> Intervention.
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

export function buildIssueInterventionSynthesisCypher(synthesis) {
    if (!synthesis || typeof synthesis !== "object") {
        throw new TypeError("An issue synthesis record is required.");
    }
    for (const field of ["synthesisId", "schemaId", "inputFingerprint"]) {
        if (typeof synthesis[field] !== "string" || !synthesis[field].trim()) {
            throw new Error(`Issue synthesis is missing ${field}.`);
        }
    }
    if (!Array.isArray(synthesis.issues) || !Array.isArray(synthesis.interventions)) {
        throw new TypeError("Issue synthesis must contain issue and intervention arrays.");
    }
    if (!Array.isArray(synthesis.patternOutcomes) || synthesis.patternOutcomes.length !== synthesis.inputPatternCount) {
        throw new Error("Issue synthesis must contain exactly one pattern outcome for every input pattern.");
    }
    const patternOutcomeIds = synthesis.patternOutcomes.map(item => item?.patternOutcomeId);
    const patternIds = synthesis.patternOutcomes.map(item => item?.patternId);
    if (patternOutcomeIds.some(id => typeof id !== "string" || !id.trim()) ||
        patternIds.some(id => typeof id !== "string" || !id.trim()) ||
        new Set(patternOutcomeIds).size !== patternOutcomeIds.length ||
        new Set(patternIds).size !== patternIds.length ||
        synthesis.patternOutcomes.some(item => !["assigned_to_issue", "no_issue_identified", "insufficient_evidence", "out_of_scope"].includes(item?.outcome) || typeof item?.rationale !== "string" || !item.rationale.trim())) {
        throw new Error("Issue synthesis contains invalid or duplicate pattern outcome records.");
    }
    const accountedFindingIds = synthesis.patternOutcomes.flatMap(item => {
        const ids = item?.sourceFindingIds;
        if (!Array.isArray(ids) || ids.length === 0 || ids.some(id => typeof id !== "string" || !id.trim()) || new Set(ids).size !== ids.length) {
            throw new Error(`Pattern outcome ${item?.patternId ?? "unknown"} has missing or duplicate source finding IDs.`);
        }
        if (Number(item.occurrenceCount) !== ids.length) {
            throw new Error(`Pattern outcome ${item.patternId} occurrenceCount does not match its source finding IDs.`);
        }
        return ids;
    });
    const expectedFindingIds = Array.isArray(synthesis.sourceFindingIds) ? [...synthesis.sourceFindingIds] : [];
    if (new Set(accountedFindingIds).size !== accountedFindingIds.length ||
        accountedFindingIds.length !== expectedFindingIds.length ||
        [...accountedFindingIds].sort().some((id, index) => id !== [...expectedFindingIds].sort()[index])) {
        throw new Error("Issue synthesis pattern outcomes must account for every source finding exactly once.");
    }
    if (Number.isFinite(synthesis.inputFindingCount) && synthesis.inputFindingCount !== expectedFindingIds.length) {
        throw new Error("Issue synthesis inputFindingCount does not match its source finding identities.");
    }

    const synthesisProperties = {
        synthesisId: synthesis.synthesisId,
        schemaId: synthesis.schemaId,
        schemaName: synthesis.schemaName,
        schemaVersion: synthesis.schemaVersion,
        synthesisVersion: synthesis.synthesisVersion,
        promptVersion: synthesis.promptVersion,
        createdAt: synthesis.createdAt,
        modelProvider: synthesis.modelProvider,
        modelTag: synthesis.modelTag,
        modelConfigId: synthesis.modelConfigId,
        modelConfigVersion: synthesis.modelConfigVersion,
        modelConfigJson: synthesis.modelConfigJson,
        thinkingMode: synthesis.thinkingMode,
        summary: synthesis.summary,
        inputExecutionCount: synthesis.inputExecutionCount,
        inputPatternCount: synthesis.inputPatternCount,
        inputFindingCount: synthesis.inputFindingCount,
        patternOutcomeCountsJson: JSON.stringify(synthesis.patternOutcomeCounts ?? {}),
        inputFingerprint: synthesis.inputFingerprint,
        sourceFindingIdsJson: JSON.stringify(synthesis.sourceFindingIds ?? []),
        requestText: synthesis.requestText,
        responseText: synthesis.responseText,
        metricsJson: synthesis.metricsJson,
        recoveryAttempt: synthesis.recoveryAttempt ?? 0,
        recoveryReason: synthesis.recoveryReason ?? null,
        inputBatchCount: synthesis.inputBatchCount ?? 1,
        synthesisCallCount: synthesis.synthesisCallCount ?? 1,
        reconciliationLevels: synthesis.reconciliationLevels ?? 0,
        totalInputCharacters: synthesis.totalInputCharacters ?? null,
        totalPromptTokens: synthesis.totalPromptTokens ?? null,
        totalOutputTokens: synthesis.totalOutputTokens ?? null,
        stageMetricsJson: synthesis.stageMetricsJson ?? null,
        stageEvidenceJson: synthesis.stageEvidenceJson ?? null
    };

    const lines = [
        `MATCH (schema:Schema { schemaId: ${literal(synthesis.schemaId)} })`,
        "OPTIONAL MATCH (schema)-[previousCurrent:HAS_CURRENT_ISSUE_SYNTHESIS]->(:IssueSynthesis)",
        "WITH schema, collect(previousCurrent) AS previousCurrentLinks",
        "FOREACH (previousLink IN previousCurrentLinks | DELETE previousLink)",
        `MERGE (synthesis:IssueSynthesis { synthesisId: ${literal(synthesis.synthesisId)} })`,
        `ON CREATE SET synthesis += ${properties(synthesisProperties)}`,
        "MERGE (schema)-[:HAS_ISSUE_SYNTHESIS]->(synthesis)",
        "MERGE (schema)-[:HAS_CURRENT_ISSUE_SYNTHESIS]->(synthesis)"
    ];

    const interventionsById = new Map(synthesis.interventions.map(item => [item.interventionId, item]));

    synthesis.patternOutcomes.forEach((outcome, index) => {
        const patternOutcomeVariable = `patternOutcome${index + 1}`;
        lines.push(
            `MERGE (${patternOutcomeVariable}:SynthesisPatternOutcome { patternOutcomeId: ${literal(outcome.patternOutcomeId)} })`,
            `ON CREATE SET ${patternOutcomeVariable} += ${properties({
                patternOutcomeId: outcome.patternOutcomeId,
                synthesisId: synthesis.synthesisId,
                patternId: outcome.patternId,
                patternTitle: outcome.patternTitle,
                category: outcome.category,
                outcome: outcome.outcome,
                rationale: outcome.rationale,
                occurrenceCount: outcome.occurrenceCount,
                executionCount: outcome.executionCount,
                sourceFindingIdsJson: JSON.stringify(outcome.sourceFindingIds ?? []),
                sourceExecutionIdsJson: JSON.stringify(outcome.sourceExecutionIds ?? [])
            })}`,
            `MERGE (synthesis)-[:CLASSIFIES_PATTERN]->(${patternOutcomeVariable})`
        );
        for (const [findingIndex, findingId] of (outcome.sourceFindingIds ?? []).entries()) {
            const sourceVariable = `patternOutcomeFinding${index + 1}_${findingIndex + 1}`;
            lines.push(
                `OPTIONAL MATCH (${sourceVariable}:Issue { issueId: ${literal(findingId)} })`,
                `FOREACH (_ IN CASE WHEN ${sourceVariable} IS NULL THEN [] ELSE [1] END | MERGE (${patternOutcomeVariable})-[:CLASSIFIES_FINDING]->(${sourceVariable}))`
            );
        }
    });

    synthesis.issues.forEach((issue, index) => {
        const number = index + 1;
        const issueVariable = `underlyingIssue${number}`;
        lines.push(
            `MERGE (${issueVariable}:UnderlyingIssue { underlyingIssueId: ${literal(issue.underlyingIssueId)} })`,
            `ON CREATE SET ${issueVariable} += ${properties({
                underlyingIssueId: issue.underlyingIssueId,
                synthesisId: synthesis.synthesisId,
                issueKey: issue.issueKey,
                title: issue.title,
                description: issue.description,
                categoriesJson: JSON.stringify(issue.categories ?? []),
                sourcePatternIdsJson: JSON.stringify(issue.sourcePatternIds ?? []),
                sourceFindingIdsJson: JSON.stringify(issue.sourceFindingIds ?? []),
                sourceFindingCount: issue.sourceFindingCount ?? issue.sourceFindingIds?.length ?? 0
            })}`,
            `MERGE (synthesis)-[:IDENTIFIES_ISSUE]->(${issueVariable})`
        );

        for (const findingId of issue.sourceFindingIds ?? []) {
            const sourceVariable = `sourceFinding${number}_${(lines.length + 1)}`;
            lines.push(
                `OPTIONAL MATCH (${sourceVariable}:Issue { issueId: ${literal(findingId)} })`,
                `FOREACH (_ IN CASE WHEN ${sourceVariable} IS NULL THEN [] ELSE [1] END | MERGE (${issueVariable})-[:SUPPORTED_BY]->(${sourceVariable}))`
            );
        }

        for (const [interventionIndex, reference] of (issue.interventions ?? []).entries()) {
            const intervention = interventionsById.get(reference.interventionId);
            if (!intervention) {
                throw new Error(`Underlying issue ${issue.issueKey} references unknown intervention ${reference.interventionId}.`);
            }
            // A shared Intervention node may be referenced by several underlying issues.
            // Cypher variable names are scoped to the whole query, so the variable alias
            // must identify this occurrence, not derive from the shared persistent ID.
            // MERGE still resolves every occurrence to the same Intervention node.
            const interventionVariable = `intervention_${number}_${interventionIndex + 1}`;
            lines.push(
                `MERGE (${interventionVariable}:Intervention { interventionId: ${literal(intervention.interventionId)} })`,
                `ON CREATE SET ${interventionVariable} += ${properties({
                    interventionId: intervention.interventionId,
                    synthesisId: synthesis.synthesisId,
                    title: intervention.title,
                    description: intervention.description,
                    targetAssetType: intervention.targetAssetType,
                    disposition: intervention.disposition,
                    priority: intervention.priority,
                    confidence: intervention.confidence
                })}`,
                `MERGE (${issueVariable})-[:HAS_INTERVENTION]->(${interventionVariable})`
            );
        }
    });

    lines.push("RETURN schema.schemaId AS schemaId, synthesis.synthesisId AS synthesisId");
    return lines.join("\n");
}

