/* =========================================
   Explicit corpus population selection.

   Corpus class is execution provenance. This module
   resolves the investigator's selected analysis purpose
   into an exact, validated execution population.
========================================= */

export const ANALYSIS_PURPOSES = Object.freeze({
    ASSET_DEVELOPMENT: "asset_development",
    RESILIENCE_TEST: "resilience_test"
});

export const ANALYSIS_PURPOSE_OPTIONS = Object.freeze([
    ANALYSIS_PURPOSES.ASSET_DEVELOPMENT,
    ANALYSIS_PURPOSES.RESILIENCE_TEST
]);

function requireExecutionRows(executionRows) {
    if (!Array.isArray(executionRows)) {
        throw new TypeError("Corpus population source rows must be an array.");
    }
}

function toNativeQuestionSetVersion(value) {
    if (value === null || value === undefined) return null;

    let version;
    if (typeof value === "number") {
        version = value;
    }
    else if (typeof value === "string" && value.trim()) {
        version = Number(value);
    }
    else if (typeof value?.toNumber === "function") {
        // Neo4j's JavaScript driver returns Integer wrapper objects for
        // integer properties unless the application explicitly converts them.
        // Those wrappers are not plain JSON data and cannot enter canonical
        // identity/scope payloads directly.
        version = value.toNumber();
    }
    else if (typeof value === "bigint") {
        version = Number(value);
    }
    else {
        throw new TypeError("Question-set version must be a safe integer or null.");
    }

    if (!Number.isSafeInteger(version) || version < 0) {
        throw new TypeError("Question-set version must be a non-negative safe integer or null.");
    }
    return version;
}

function questionKeyFor(row) {
    if (typeof row?.questionId === "string" && row.questionId.trim()) {
        const questionSet = row.questionSetId
            ? `${row.questionSetId}@v${toNativeQuestionSetVersion(row.questionSetVersion) ?? "?"}`
            : "question-set";
        return `${questionSet}:${row.questionId}`;
    }
    if (typeof row?.testCaseId === "string" && row.testCaseId.trim()) {
        return `test-case:${row.testCaseId}`;
    }
    if (typeof row?.question === "string" && row.question.trim()) {
        return `question:${row.question.trim()}`;
    }
    return `execution:${row?.executionId ?? "unknown"}`;
}

/**
 * Group Extended executions by logical question. Selecting a question
 * includes all saved executions/repetitions belonging to that question.
 */
export function buildExtendedQuestionOptions(executionRows) {
    requireExecutionRows(executionRows);
    const groups = new Map();

    for (const row of executionRows) {
        if (row?.corpusClass !== "extended") continue;
        const key = questionKeyFor(row);
        const group = groups.get(key) ?? {
            questionKey: key,
            question: typeof row.question === "string" && row.question.trim()
                ? row.question.trim()
                : "(Question text unavailable)",
            questionId: row.questionId ?? null,
            questionSetId: row.questionSetId ?? null,
            questionSetVersion: toNativeQuestionSetVersion(row.questionSetVersion),
            testCaseId: row.testCaseId ?? null,
            executionIds: []
        };
        if (typeof row.executionId === "string" && row.executionId.trim()) {
            group.executionIds.push(row.executionId);
        }
        groups.set(key, group);
    }

    return [...groups.values()]
        .map(group => ({ ...group, executionIds: [...new Set(group.executionIds)].sort() }))
        .sort((a, b) => a.question.localeCompare(b.question) || a.questionKey.localeCompare(b.questionKey));
}

/**
 * Resolve a purpose and selected Extended question keys into a frozen
 * population. Core is always included for asset development; Extended is
 * opt-in by logical question; Outlier is isolated to resilience testing.
 */
export function resolveCorpusPopulation(executionRows, selection = {}) {
    requireExecutionRows(executionRows);
    const purpose = selection.purpose;
    if (!ANALYSIS_PURPOSE_OPTIONS.includes(purpose)) {
        return {
            purpose: null,
            executionRows: [],
            canRun: false,
            blockingReason: "Select an analysis purpose.",
            includedClassCounts: { core: 0, extended: 0, outlier: 0, unclassified: 0 },
            includedCorpusClasses: [],
            selectedExtendedQuestionKeys: [],
            extendedQuestionOptions: buildExtendedQuestionOptions(executionRows),
            classCounts: countClasses(executionRows),
            excludedCount: executionRows.length,
            scopeCriteria: null
        };
    }

    const extendedQuestionOptions = buildExtendedQuestionOptions(executionRows);
    const selectedExtendedQuestionKeys = purpose === ANALYSIS_PURPOSES.ASSET_DEVELOPMENT
        ? [...new Set(selection.selectedExtendedQuestionKeys ?? [])].sort()
        : [];

    if (!Array.isArray(selection.selectedExtendedQuestionKeys ?? [])) {
        throw new TypeError("Selected Extended question keys must be an array.");
    }

    const knownExtendedKeys = new Set(extendedQuestionOptions.map(item => item.questionKey));
    const unknownKeys = selectedExtendedQuestionKeys.filter(key => !knownExtendedKeys.has(key));
    if (unknownKeys.length) {
        throw new Error(`Selected Extended question(s) are no longer available: ${unknownKeys.join(", ")}`);
    }

    const selectedExtendedSet = new Set(selectedExtendedQuestionKeys);
    const selectedRows = executionRows.filter(row => {
        if (purpose === ANALYSIS_PURPOSES.RESILIENCE_TEST) {
            return row?.corpusClass === "outlier";
        }
        if (row?.corpusClass === "core") return true;
        if (row?.corpusClass === "extended") return selectedExtendedSet.has(questionKeyFor(row));
        return false;
    });
    const classCounts = countClasses(executionRows);
    const hasRequiredBasePopulation = purpose !== ANALYSIS_PURPOSES.ASSET_DEVELOPMENT || classCounts.core > 0;
    const effectiveRows = hasRequiredBasePopulation ? selectedRows : [];

    const executionIds = effectiveRows.map(row => row.executionId);
    if (executionIds.some(id => typeof id !== "string" || !id.trim())) {
        throw new Error("The selected corpus population contains an execution without a valid executionId.");
    }
    if (new Set(executionIds).size !== executionIds.length) {
        throw new Error("The selected corpus population contains duplicate execution IDs.");
    }

    const includedCorpusClasses = !hasRequiredBasePopulation
        ? []
        : purpose === ANALYSIS_PURPOSES.RESILIENCE_TEST
            ? ["outlier"]
            : selectedExtendedQuestionKeys.length > 0
                ? ["core", "extended"]
                : ["core"];
    const includedClassCounts = countClasses(effectiveRows);
    const excludedCount = executionRows.length - effectiveRows.length;
    const questionSetReferences = [...new Map(effectiveRows
        .filter(row => row.questionSetId)
        .map(row => [`${row.questionSetId}@${row.questionSetVersion ?? "?"}`, {
            id: row.questionSetId,
            version: toNativeQuestionSetVersion(row.questionSetVersion)
        }])).values()].sort((a, b) => a.id.localeCompare(b.id) || Number(a.version ?? 0) - Number(b.version ?? 0));

    const selectionRule = purpose === ANALYSIS_PURPOSES.RESILIENCE_TEST
        ? "ALL_OUTLIER_EXECUTIONS_IN_SELECTED_SCHEMA"
        : "ALL_CORE_EXECUTIONS_PLUS_SELECTED_EXTENDED_QUESTIONS";

    const scopeCriteria = {
        type: "CORPUS_CLASS_POPULATION",
        analysisPurpose: purpose,
        includedCorpusClasses,
        selectionRule,
        selectedExtendedQuestionKeys,
        selectedExecutionIds: [...executionIds].sort(),
        classCounts,
        includedClassCounts,
        excludedExecutionCount: excludedCount,
        questionSetReferences
    };

    const blockingReason = hasRequiredBasePopulation
        ? null
        : "Asset development requires at least one Core execution. Extended questions are optional and cannot replace the Core baseline.";

    return {
        purpose,
        executionRows: effectiveRows,
        canRun: effectiveRows.length > 0 && hasRequiredBasePopulation,
        blockingReason,
        includedCorpusClasses,
        selectedExtendedQuestionKeys,
        extendedQuestionOptions,
        classCounts,
        includedClassCounts,
        excludedCount,
        scopeCriteria
    };
}

export function countClasses(executionRows) {
    requireExecutionRows(executionRows);
    const counts = { core: 0, extended: 0, outlier: 0, unclassified: 0 };
    for (const row of executionRows) {
        if (Object.hasOwn(counts, row?.corpusClass)) counts[row.corpusClass]++;
        else counts.unclassified++;
    }
    return counts;
}
