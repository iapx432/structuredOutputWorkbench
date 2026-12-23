/* =========================================
   Shared Current Experiment Context

   One singleton is imported by application areas
   that need access to the active workspace context.
========================================= */

import { EXPERIMENT_CATALOGUE } from "../assets/experimentCatalogue.js";
import { loadAndResolveExperiment } from "../assets/assetResolver.js";
import { createExperimentContext } from "./experimentContext.js";

export const currentExperimentContext = createExperimentContext({
    availableExperiments: EXPERIMENT_CATALOGUE,
    resolveExperiment: loadAndResolveExperiment
});
