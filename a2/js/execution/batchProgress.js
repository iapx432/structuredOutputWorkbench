/**
 * Batch progress calculations shared by the execution controller and UI.
 * Progress represents completed request attempts; failed requests count as
 * completed because they consume an execution slot.
 */

export function calculateProgressPercent(completedExecutions, totalExecutions) {
    if (!Number.isFinite(totalExecutions) || totalExecutions <= 0) {
        return 0;
    }

    const completed = Number.isFinite(completedExecutions)
        ? completedExecutions
        : 0;

    return Math.max(0, Math.min(100, (completed / totalExecutions) * 100));
}


export function createBatchProgressSnapshot({
    currentExecutionNumber,
    totalExecutions,
    completedExecutions,
    batchNumber = 1,
    batchCount = 1,
    questionNumber = 1,
    questionCount = 1,
    repeatNumber = currentExecutionNumber,
    repeatCount = totalExecutions,
    state = "running"
}) {
    const total = Number.isInteger(totalExecutions) && totalExecutions > 0
        ? totalExecutions
        : 0;
    const completed = Math.min(
        total,
        Math.max(0, Number.isFinite(completedExecutions) ? completedExecutions : 0)
    );
    const current = total > 0
        ? Math.max(1, Math.min(total, Number.isFinite(currentExecutionNumber) ? currentExecutionNumber : 1))
        : 0;

    return {
        executionNumber: current,
        totalExecutions: total,
        completedExecutions: completed,
        remainingExecutions: Math.max(0, total - completed),
        progressPercent: calculateProgressPercent(completed, total),
        batchNumber,
        batchCount,
        questionNumber,
        questionCount,
        repeatNumber,
        repeatCount,
        state
    };
}
