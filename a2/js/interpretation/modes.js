
/* =========================================
   Interpretation Modes

   This module defines the available interpretation modes.
   Each mode specifies whether structured interpretation,
   semantic instructions and formal schema constraints
   are enabled.
========================================= */

export const MODES = {

    reasoning: {
        label: "Reasoning",
        tooltip: "Free-form natural-language response. No structured output or structured validation.",
        structured: false,
        outputShape: "text"
    },

    instructions: {
        label: "Instructions",
        tooltip: "Applies interpretation instructions. Returns flat structured properties with type and permitted-value validation. No nested interpretation structure or semantic definitions.",
        structured: true,
        semantics: false,
        schema: false,
        outputShape: "flat-object"
    },

    semantics: {
        label: "Semantics",
        tooltip: "Applies instructions and semantic definitions. Returns nested interpretation properties, including value, confidence, status and clarification information. No provider-level schema constraint.",
        structured: true,
        semantics: true,
        schema: false,
        outputShape: "interpretation-object"
    },

    schema: {
        label: "Schema",
        tooltip: "Applies instructions, semantics and schema constraints. Returns nested interpretation properties and additionally constrains the model's output using the provider's structured-output capability. Schema compliance does not guarantee semantic correctness.",
        structured: true,
        semantics: true,
        schema: true,
        outputShape: "interpretation-object"
    }

};
