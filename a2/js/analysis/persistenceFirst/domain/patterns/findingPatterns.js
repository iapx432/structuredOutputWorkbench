/* =========================================
   Logical finding patterns and immutable run snapshots.

   A FindingPattern is the stable logical identity. A FindingPatternSnapshot
   records its exact source membership/content for one AnalysisRun. Snapshots
   are never updated when later runs observe additional occurrences.
========================================= */

import {
    canonicalJson,
    normaliseIdentityText,
    sha256Hex,
    sortedUniqueStrings
} from "../identity.js";

export const FINDING_PATTERN_MATCHING_RULE_VERSION = "finding-pattern-exact-v1";

function parseJsonArray(value, description) {
    if (Array.isArray(value)) return value;
    if (value === null || value === undefined || value === "") return [];
    if (typeof value !== "string") throw new TypeError(`${description} must be an array or JSON string.`);
    let parsed;
    try {
        parsed = JSON.parse(value);
    }
    catch (error) {
        throw new Error(`${description} is not valid JSON: ${error.message}`);
    }
    if (!Array.isArray(parsed)) throw new TypeError(`${description} must decode to an array.`);
    return parsed;
}

function resolveFindingRecord(record) {
    const finding = record?.finding;
    if (!finding || typeof finding !== "object" || typeof finding.findingId !== "string" || !finding.findingId.trim()) {
        return null;
    }
    return finding;
}

function createIdentityContent(schemaId, finding) {
    return {
        schemaId,
        category: finding.category ?? "other",
        targetAssetType: finding.targetAssetType ?? "unknown",
        disposition: finding.disposition ?? "monitor",
        priority: finding.priority ?? "medium",
        title: normaliseIdentityText(finding.title),
        description: normaliseIdentityText(finding.description),
        recommendationTitle: normaliseIdentityText(finding.recommendationTitle),
        recommendationText: normaliseIdentityText(finding.recommendationText),
        affectedPropertyPaths: sortedUniqueStrings(parseJsonArray(
            finding.affectedPropertyPathsJson ?? finding.affectedPropertyPaths,
            "Affected property paths"
        )),
        relatedOutcomeIds: sortedUniqueStrings(parseJsonArray(
            finding.relatedOutcomeIdsJson ?? finding.relatedOutcomeIds,
            "Related outcome IDs"
        ))
    };
}

/**
 * Build the logical pattern population and immutable per-run snapshots.
 * Matching is intentionally conservative: normalisation only changes Unicode
 * form, letter case and whitespace. A substantive text/path change yields a
 * different logical identity rather than silently evolving a previous one.
 */
export async function buildFindingPatternSet({
    analysisRunId,
    schemaId,
    executionRows,
    matchingRuleVersion = FINDING_PATTERN_MATCHING_RULE_VERSION,
    createdAt = new Date().toISOString()
}) {
    for (const [name, value] of Object.entries({ analysisRunId, schemaId })) {
        if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} is required.`);
    }
    if (!Array.isArray(executionRows) || executionRows.length === 0) {
        throw new TypeError("At least one frozen execution row is required.");
    }
    if (typeof matchingRuleVersion !== "string" || !matchingRuleVersion.trim()) {
        throw new TypeError("A finding-pattern matching rule version is required.");
    }

    const groups = new Map();
    for (const row of executionRows) {
        if (typeof row?.executionId !== "string" || !row.executionId.trim()) {
            throw new Error("Every execution row in a pattern set requires executionId.");
        }
        for (const record of row.analysisRecords ?? []) {
            const finding = resolveFindingRecord(record);
            if (!finding) continue;
            const identityContent = createIdentityContent(schemaId, finding);
            const identityJson = canonicalJson(identityContent);
            const identityHash = await sha256Hex(`${matchingRuleVersion}\n${identityJson}`);
            const patternIdentityKey = `fpm:${matchingRuleVersion}:${identityHash}`;
            const group = groups.get(patternIdentityKey) ?? {
                identityContent,
                identityJson,
                patternIdentityKey,
                sourceFindingIds: new Set(),
                sourceExecutionIds: new Set(),
                sourceOccurrences: new Map(),
                confidenceValues: []
            };
            group.sourceFindingIds.add(finding.findingId);
            group.sourceExecutionIds.add(row.executionId);
            const existingOccurrence = group.sourceOccurrences.get(finding.findingId);
            if (existingOccurrence && existingOccurrence.executionId !== row.executionId) {
                throw new Error(`Finding ${finding.findingId} is associated with more than one source execution.`);
            }
            if (!existingOccurrence) {
                group.sourceOccurrences.set(finding.findingId, {
                    findingId: finding.findingId,
                    executionId: row.executionId,
                    confidence: Number.isFinite(finding.confidence) ? finding.confidence : null
                });
                if (Number.isFinite(finding.confidence)) group.confidenceValues.push(finding.confidence);
            }
            groups.set(patternIdentityKey, group);
        }
    }

    const patterns = [];
    const snapshots = [];
    for (const group of [...groups.values()].sort((a, b) => a.patternIdentityKey.localeCompare(b.patternIdentityKey))) {
        const identityHash = group.patternIdentityKey.split(":").at(-1);
        const findingPatternId = `pattern_${identityHash}`;
        const sourceFindingIds = [...group.sourceFindingIds].sort();
        const sourceExecutionIds = [...group.sourceExecutionIds].sort();
        const sourceOccurrences = [...group.sourceOccurrences.values()]
            .sort((a, b) => a.findingId.localeCompare(b.findingId));
        const averageConfidence = group.confidenceValues.length
            ? Number((group.confidenceValues.reduce((sum, value) => sum + value, 0) / group.confidenceValues.length).toFixed(4))
            : null;
        const patternSnapshotContent = {
            analysisRunId,
            findingPatternId,
            sourceFindingIds,
            sourceExecutionIds,
            sourceOccurrences,
            occurrenceCount: sourceOccurrences.length,
            executionCount: sourceExecutionIds.length,
            averageConfidence,
            identityContent: group.identityContent
        };
        const snapshotHash = await sha256Hex(canonicalJson(patternSnapshotContent));
        const findingPatternSnapshotId = `pattern_snapshot_${snapshotHash}`;
        const snapshotKey = `fps:${snapshotHash}`;

        patterns.push({
            findingPatternId,
            patternIdentityKey: group.patternIdentityKey,
            matchingRuleVersion,
            schemaId,
            identityContentJson: group.identityJson,
            category: group.identityContent.category,
            targetAssetType: group.identityContent.targetAssetType,
            disposition: group.identityContent.disposition,
            title: group.identityContent.recommendationTitle || group.identityContent.title || "Unlabelled finding pattern",
            createdAt
        });

        snapshots.push({
            findingPatternSnapshotId,
            snapshotKey,
            findingPatternId,
            analysisRunId,
            sourceFindingIds,
            sourceExecutionIds,
            sourceFindingIdsJson: JSON.stringify(sourceFindingIds),
            sourceExecutionIdsJson: JSON.stringify(sourceExecutionIds),
            sourceOccurrencesJson: JSON.stringify(sourceOccurrences),
            sourceOccurrences,
            occurrenceCount: sourceOccurrences.length,
            executionCount: sourceExecutionIds.length,
            averageConfidence,
            category: group.identityContent.category,
            targetAssetType: group.identityContent.targetAssetType,
            disposition: group.identityContent.disposition,
            priority: group.identityContent.priority,
            title: group.identityContent.recommendationTitle || group.identityContent.title || "Unlabelled finding pattern",
            identityContentJson: group.identityJson,
            capturedAt: createdAt
        });
    }

    const patternSetContent = {
        analysisRunId,
        matchingRuleVersion,
        snapshotIds: snapshots.map(item => item.findingPatternSnapshotId).sort()
    };
    const patternSetHash = await sha256Hex(canonicalJson(patternSetContent));

    return {
        patternSet: {
            findingPatternSetId: `pattern_set_${patternSetHash}`,
            patternSetKey: `fpset:${patternSetHash}`,
            analysisRunId,
            matchingRuleVersion,
            patternCount: snapshots.length,
            createdAt
        },
        matchingRule: {
            patternMatchingRuleVersionId: matchingRuleVersion,
            version: matchingRuleVersion,
            description: "Conservative exact-content matching over normalised finding fields; substantive changes create a new logical pattern identity."
        },
        patterns,
        snapshots,
        totals: {
            patternCount: patterns.length,
            findingOccurrenceCount: snapshots.reduce((sum, item) => sum + item.occurrenceCount, 0),
            executionCount: new Set(snapshots.flatMap(item => item.sourceExecutionIds)).size
        }
    };
}
