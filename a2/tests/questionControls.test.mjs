import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const indexHtml = await readFile(new URL("../index.html", import.meta.url), "utf8");
const appSource = await readFile(new URL("../js/app.js", import.meta.url), "utf8");
const uiSource = await readFile(new URL("../js/ui/ui.js", import.meta.url), "utf8");

assert.ok(!indexHtml.includes("Execution: External assets"), "Obsolete external-assets label must be removed.");
assert.ok(!indexHtml.includes('name="mode"'), "Question analysis mode must no longer use radio buttons.");
assert.match(indexHtml, /id="question-analysis-mode"[^>]*required/);
assert.match(indexHtml, /<option value="" selected>Choose Question Analysis Mode\.\.\.<\/option>/);
assert.match(indexHtml, /id="corpus-class" required>\s*<option value="" selected>Select Class\.\.\.<\/option>/);
assert.match(indexHtml, /class="execution-select-control"[^>]*for="question-analysis-mode"/);
assert.match(indexHtml, /id="corpus-class-control" class="execution-select-control"/);
assert.match(indexHtml, /id="run-button"[\s\S]*?disabled[\s\S]*?>/);

assert.match(appSource, /Object\.entries\(MODES\)/, "Mode options should be populated from the central MODES registry.");
assert.match(appSource, /const modeRequired = selectionsRequired && !MODES\[getSelectedMode\(\)\]/);
assert.match(appSource, /const corpusClassRequired = selectionsRequired &&\s+!CORPUS_CLASSES\.includes\(corpusClassSelect\?\.value \?\? ""\)/);
assert.match(appSource, /const requiredSelectionMissing = modeRequired \|\| corpusClassRequired/);
assert.match(appSource, /updateBatchControlUI\(\);\s*\}\);/, "Changing Corpus must immediately refresh Run availability.");
assert.match(appSource, /Choose a Question Analysis Mode before running\./);
assert.match(appSource, /Select a Corpus class before running\./);
assert.match(uiSource, /return modeSelect\?\.value \?\? "";/, "An unselected mode must remain empty rather than silently defaulting.");

console.log("PASS: Question controls use dropdowns, require an explicit mode, and gate execution.");

const controlsMarkup = indexHtml.match(/<div id="execution-options-group"[\s\S]*?<\/div>\s*<div id="utility-actions"/);
assert.ok(controlsMarkup, "Question execution options should be grouped beside the mode selector.");
assert.ok(
    controlsMarkup[0].indexOf('id="question-analysis-mode"') < controlsMarkup[0].indexOf('id="corpus-class"') &&
    controlsMarkup[0].indexOf('id="corpus-class"') < controlsMarkup[0].indexOf('id="repeat-count"') &&
    controlsMarkup[0].indexOf('id="repeat-count"') < controlsMarkup[0].indexOf('id="save-execution-graph"'),
    "Mode, Corpus, Repeat and Save Execution Graph should appear in that order."
);
assert.match(indexHtml, /#execution-options-group\s*\{[\s\S]*?display:\s*flex/);
assert.match(indexHtml, /#utility-actions\s*\{[\s\S]*?margin-left:\s*auto/);

console.log("PASS: Corpus and mode are both mandatory, and next-execution controls are grouped after the mode selector.");

assert.match(
    indexHtml,
    /#execution-options\s*\{[^}]*align-items:\s*stretch/s,
    "Repeat and Save Execution Graph outer controls should stretch to the Corpus control height."
);
assert.match(
    indexHtml,
    /#repeat-count-control\s*\{[^}]*align-items:\s*center/s,
    "Repeat label and input should remain vertically centred in the stretched outer control."
);
assert.match(
    indexHtml,
    /#save-execution-graph-control\s*\{[^}]*align-items:\s*center/s,
    "Save Execution Graph checkbox and label should remain vertically centred in the stretched outer control."
);

console.log("PASS: Repeat and Save Execution Graph match the selector-card height while keeping their contents centred.");
