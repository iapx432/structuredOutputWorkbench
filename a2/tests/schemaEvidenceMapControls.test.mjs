import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

// The Schema Evidence Map Run control follows the same idle/active palette as
// the other analysis Run controls.
assert.match(indexHtml, /#schema-evidence-map-run\s*\{[^}]*background:\s*#354e68/s);
assert.match(indexHtml, /#schema-evidence-map-run\[data-state="running"\]\s*\{[^}]*background:\s*#355c49/s);
assert.match(indexHtml, /#schema-evidence-map-run\[data-state="running"\]\s*\{[^}]*border-color:\s*#6b9e80/s);

// Active mapping retains full visibility while disabled, and uses the common
// analysis-run attention animation (with a reduced-motion alternative).
assert.match(indexHtml, /#schema-evidence-map-run:disabled\[data-state="running"\]\s*\{[^}]*opacity:\s*1/s);
assert.match(indexHtml, /#analysis-synthesize-issues\[data-state="stopping"\],\s*#schema-evidence-map-run\[data-state="running"\]\s*\{\s*animation:\s*analysis-run-attention 1\.8s ease-in-out infinite;/s);
assert.match(indexHtml, /#schema-evidence-map-run:disabled\s*\{[^}]*opacity:\s*0\.55/s);
assert.match(indexHtml, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?#schema-evidence-map-run\[data-state="running"\]/);

// The UI state is explicitly driven from the map operation's lifecycle.
assert.match(appSource, /schemaEvidenceMapRunButton\.dataset\.state\s*=\s*schemaEvidenceMapRunning\s*\?\s*"running"\s*:\s*"idle"/);

// Evidence-map repeats must reuse the exact Schema-mode request from the
// completed source batch, including the original frozen reference context.
assert.match(appSource, /sourceComposedRequest:\s*composedRequest/);
assert.match(appSource, /sourceReferenceContextValues:\s*referenceContextValues/);
assert.match(appSource, /sourceComposedRequest:\s*context\.sourceComposedRequest/);
assert.match(appSource, /const analysisWorkspace = installAnalysisWorkspace\(/);
assert.match(appSource, /parseCombinedSchemaEvidenceMapResponse/);
assert.match(appSource, /eventDetails\.structuredOutput\s*=\s*parsedCombinedResponse\.structuredOutput/);
assert.match(appSource, /eventDetails\.evidenceSpans\s*=\s*parsedCombinedResponse\.evidenceSpans/);

console.log("PASS: Schema Evidence Map Run control uses shared idle and active colourisation and reuses the exact source Schema-mode request.");
