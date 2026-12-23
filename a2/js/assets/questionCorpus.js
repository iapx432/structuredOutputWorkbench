/* =========================================
   Question Corpus Classification

   Defines and validates the classification
   carried by each question and execution.
========================================= */

export const CORPUS_CLASSES = Object.freeze([
    "core",
    "extended",
    "outlier"
]);

const CORPUS_CLASS_SET = new Set(CORPUS_CLASSES);

/**
 * Validate one explicit corpus class.
 *
 * @param {unknown} value
 * @param {string} [fieldName]
 * @returns {string}
 */
export function validateCorpusClass(value, fieldName = "corpusClass") {

    if (typeof value !== "string" || !CORPUS_CLASS_SET.has(value)) {
        throw new Error(
            `${fieldName} must be exactly one of: ${CORPUS_CLASSES.join(", ")}. ` +
            "No default classification is applied."
        );
    }

    return value;

}

/**
 * Validate corpus classification on every question-set entry.
 *
 * The question entry's other fields are deliberately not prescribed here;
 * this validator owns only the question-set container and corpusClass rule.
 *
 * @param {object} questionSet
 * @returns {object} The original asset, after validation.
 */
export function validateQuestionSetAsset(questionSet) {

    if (
        !questionSet ||
        typeof questionSet !== "object" ||
        Array.isArray(questionSet)
    ) {
        throw new Error("Question-set asset must contain a JSON object.");
    }

    if (!Array.isArray(questionSet.questions)) {
        throw new Error("Question-set asset 'questions' must be an array.");
    }

    questionSet.questions.forEach((question, index) => {

        const fieldName = `Question-set entry ${index + 1} corpusClass`;

        if (!question || typeof question !== "object" || Array.isArray(question)) {
            throw new Error(`Question-set entry ${index + 1} must be an object.`);
        }

        validateCorpusClass(question.corpusClass, fieldName);

    });

    return questionSet;

}
