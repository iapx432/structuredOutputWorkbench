/* =========================================
   Experiment Catalogue

   Explicit list of experiment manifests available
   to the workspace selector.

   Add a reference here when a new immutable
   experiment manifest is added to the project.
========================================= */

export const EXPERIMENT_CATALOGUE = Object.freeze([
    Object.freeze({
        id: "journey-baseline",
        version: 1,
        label: "Journey interpreter baseline · v1"
    }),
    Object.freeze({
        id: "journey-baseline",
        version: 2,
        label: "Journey interpreter baseline · v2"
    }),
    Object.freeze({
        id: "journey-baseline",
        version: 3,
        label: "Journey interpreter baseline · v3 — Qwen 3.5 4B comparison"
    }),
    Object.freeze({
        id: "journey-baseline",
        version: 4,
        label: "Journey interpreter baseline · v4 — Qwen 3.5 4B extended output"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 1,
        label: "Guidance isolation · A — baseline guidance"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 2,
        label: "Guidance isolation · B — revised time-description guidance (original profile)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 3,
        label: "Guidance isolation · A — baseline guidance (thinking disabled)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 4,
        label: "Guidance isolation · B — revised guidance (thinking disabled)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 5,
        label: "Guidance isolation · A — baseline guidance (thinking enabled, 12,288-token allowance)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 6,
        label: "Guidance isolation · B — revised guidance (thinking enabled, 12,288-token allowance)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 7,
        label: "Guidance isolation · C — local wall-time handoff (no LLM UTC conversion)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 8,
        label: "Guidance isolation · D — text-bounded extraction (explicit location type only)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 9,
        label: "Guidance isolation · E — reference-clock-assisted relative temporal interpretation"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 10,
        label: "Guidance isolation · F — lexical taxonomy retrieval diagnostics (not sent to LLM)"
    }),
    Object.freeze({
        id: "guidance-isolation",
        version: 11,
        label: "Guidance isolation · G — Qwen 3.8 27B (low thinking enabled)"
    })
]);

export function getExperimentReferenceKey({ id, version }) {
    return `${id}@${version}`;
}
