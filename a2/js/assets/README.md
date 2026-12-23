# External assets

## Status and relationship to the target Asset model

This guide documents the **current file-backed asset implementation** used by the existing Workbench code. Its filename conventions, loader, resolver and manifest references describe that implementation; they should not be read as the final Asset identity/editor architecture.

The agreed target model uses generic Domain-owned `Asset` identities and immutable `AssetRevision` records. The self-contained Workbench owns and ships an Asset Type Registry, with a schema-driven editor and versioned definition/compatibility contract. That target is documented in [Design Notes — Asset identity and revision model](../../docs/DesignNotes.md#asset-identity-and-revision-model) and [Asset Type Registry and schema-driven content editor](../../docs/DesignNotes.md#asset-type-registry-and-schema-driven-content-editor). It is a design direction, not a claim that the current file-backed implementation has already been replaced.

The application executes an exact, versioned experiment manifest. The manifest selects the model profile and interpretation assets used to construct each request.

There is no longer an in-code interpretation path or an execution-source selector. All modes use the external asset pipeline.

## Asset identity and filenames

Assets use the convention:

`<id>.v<version>.<asset-type>.<file-type>`

The directory and filename suffix for each logical asset type are defined in `assetRegistry.js`. The embedded `id` and `version` must agree with the requested identity and filename.

An experiment references exact asset IDs and versions. It does not request an implicit latest version.

## Question-set corpus classification

Each question entry in a versioned question-set asset must carry a mandatory `corpusClass` property with exactly one of these values:

- `core` — representative of the central supported application domain;
- `extended` — valid and supported, but part of a less common or more demanding extended domain;
- `outlier` — deliberately outside the current support envelope and reserved for resilience/boundary testing.

The classification belongs to each question entry, not to the question set as a whole. It is explicit authoring metadata: missing or invalid values must not silently default to `core`, and the model's response must never determine the class. Noisy, ambiguous and routine are question characteristics, not corpus classes.

The class must be carried into each execution and persisted as execution-time provenance. Interactive questions also require an explicit class before execution. The class is not normally added to the interpretation prompt; it governs population selection, analysis and reporting.

Asset-development populations use core questions and deliberately selected extended questions. They exclude outliers. Outliers are executed in separately identified resilience tests; their findings may expose application robustness defects or prompt a deliberate support-envelope review, but must not automatically drive changes to interpretation assets. Run population selection and the exact included question/execution set must be recorded for reproducibility.

The current `journey-baseline.v1.questions.json` asset remains an empty interactive question set. Runtime validation is active: experiment resolution rejects question-set entries without a valid class, and interactive execution requires an explicit class selection. The selected class and question-set identity/version are retained on each immutable execution record and written to the Neo4j `Execution` node. Predefined question selection and partition-aware analysis population controls are not implemented yet. See [Application Support Envelope and Corpus Classification](../../docs/ApplicationSupportEnvelope.md).


## Taxonomy asset and retrieval interface (initial)

Taxonomy is registered as an optional, exact-version asset type. Its initial term contract is deliberately small:

```json
{
  "id": "journey-interpreter",
  "version": 1,
  "name": "Journey Interpreter Taxonomy",
  "description": "A first minimal domain vocabulary.",
  "terms": [
    {
      "id": "t-1",
      "canonicalName": "Road",
      "description": "A transportation surface ..."
    }
  ]
}
```

Each term currently requires only `id`, `canonicalName` and `description`. The enclosing asset carries its own `id` and `version` for exact-version loading. Taxonomy is not automatically inserted into an LLM request. E@9 and the existing A2 experiment manifests do not reference it; E@10 adds diagnostic retrieval without changing request composition.

An Experiment may opt into an exact taxonomy version by adding a `taxonomy` reference to its `assets` object. The resolver validates that asset and returns it under `resolved.assets.taxonomy`; this is additive and optional, so existing Experiment manifests need no changes.

The first retrieval interface is `retrieveTaxonomyTerms({ question, taxonomy, strategy })` in `taxonomyRetrieval.js`:

- `none` returns all taxonomy terms. It is a meaningful baseline when the taxonomy is small enough to supply in full.
- `lexical` performs deterministic exact word-token overlap against each term's `canonicalName` and `description`. It is case-insensitive and ignores a small documented-in-code set of common stop words. It does not perform stemming, synonym expansion, fuzzy matching, embeddings or LLM calls.

The returned object includes the strategy and strategy version, exact taxonomy identity, candidate/selected counts, selected terms and per-term match evidence. This makes selection inspectable and provides a basis for recording retrieval provenance in later execution work. The interface does not compose prompts, change interpretation behaviour or invoke a model.

This is an initial retrieval baseline, not a final taxonomy contract. Further term properties should be introduced only when domain modelling or experimental evidence demonstrates their value. Additional term properties are preserved by loading and validation even when the current retrieval strategy does not consume them.

### Experiment-controlled retrieval diagnostics

An Experiment can declare a taxonomy retrieval strategy independently of the taxonomy asset itself:

```json
"assets": {
  "taxonomy": { "id": "journey-interpreter", "version": 1 }
},
"retrieval": {
  "taxonomy": { "strategy": "lexical" }
}
```

When the selected Experiment references a taxonomy, Question Analysis invokes the configured strategy once for the submitted Question before composing the StructuredOutput request. The retrieval snapshot is reused across repetitions in that batch. An Experiment with no taxonomy reference skips retrieval, preserving existing A2 behaviour. A taxonomy with no explicit strategy defaults to `none`.

The retrieval result is displayed in each execution's **Protocol → Request → Taxonomy Retrieval** disclosure and is also written to the browser developer console. The diagnostic includes the strategy/version, taxonomy identity, candidate and selected counts, complete selected term objects, and match evidence. Additional term properties are therefore visible even when the current strategy does not use them.

Retrieval is diagnostic-only at this stage: selected terms are not passed to `composeExternalRequest()` and are not included in the StructuredOutput messages. `guidance-isolation` v10 (E@10) is the first catalogue Experiment to pin taxonomy v1 and the `lexical` strategy for this purpose. E@9 and the existing startup default remain unchanged. Select E@10 in the Current Experiment selector to see retrieval diagnostics; select E@9 to retain the previous execution context.

The retrieval strategy is an Experiment-level experimental variable. The taxonomy asset identifies the vocabulary; the Experiment selects how that vocabulary is retrieved for a Question. Retrieval implementation and context composition remain separate responsibilities.

Run the focused deterministic tests with:

```bash
node --experimental-default-type=module tests/taxonomyRetrieval.test.mjs
node --experimental-default-type=module tests/experimentTaxonomyRetrieval.test.mjs
node --experimental-default-type=module tests/protocolTaxonomyRetrieval.test.mjs
```

## Loading and resolving assets

Load one asset:

```js
import { loadAsset } from "./assetLoader.js";

const schema = await loadAsset({
    assetType: "schema",
    id: "journey-interpreter",
    version: 1
});

console.log(schema.content);
```

Load an experiment and resolve its references:

```js
import { loadAndResolveExperiment } from "./assetResolver.js";

const resolved = await loadAndResolveExperiment({
    id: "journey-baseline",
    version: 1
});

console.log(resolved.experiment);
console.log(resolved.assets.schema);
console.log(resolved.references);
```

`resolved.assets` contains parsed JSON objects and Markdown text, keyed by the reference name in the experiment manifest. `resolved.references` records the exact asset type, ID, version, filename and URL loaded.

The loader constructs filenames from the registry, loads only the requested version, parses JSON assets, and checks embedded identity metadata. Markdown assets are checked using their `Asset ID:` and `Version:` metadata lines. Unknown asset types, invalid IDs or versions, missing files, invalid JSON and identity mismatches produce errors.

Internal `$ref` links in a schema resolve within that schema asset. The experiment resolver does not resolve cross-asset schema references.

## Temporal handoff experiment C@7

`guidance-isolation` v7 is a controlled experiment for a local-wall-time handoff. It references guidance v3, semantics v3 and reference context v2 while retaining model profile v4, schema v2, examples v1 and question set v1 from B@6. Reference context v2 supplies only the IANA timezone; it deliberately omits the current clock values supplied by reference-context v1. This removes the model-side instruction to calculate relative calendar dates.

C@7 expects `time.value` to be a timezone-naive local ISO 8601 datetime (`YYYY-MM-DDTHH:mm:ss`) for a complete explicitly stated absolute date/time. It is not UTC and must not carry `Z` or an offset. C@7 does not implement application-side UTC normalization; see `../../docs/DesignNotes.md` for the contract and test procedure.

## Text-bounded extraction experiment D@8

`guidance-isolation` v8 is a controlled successor to C@7. It retains model profile v4, schema v3, reference context v2 and question set v1, and introduces guidance v4, semantics v4 and examples v2 as one coordinated treatment. `locationType` is populated only when the category descriptor is explicitly present in the user's wording; bare names such as Oxford, London and Stonehenge remain untyped (`null` / `missing`). The examples no longer teach real-world entity-to-type inference. Schema v3 changes only `locationType` from a closed enum to an open string or null, allowing explicit descriptors such as `Shop` to be returned. The open text value is still governed by guidance/semantics: the descriptor must appear in the input wording.

D@8 also retains C@7's timezone-naive local wall-time format. It does not add map/taxonomy lookup or application-side UTC normalization. See `../../docs/TextBoundedExtraction-D8-Test.md` for the paired bare-name and explicit-type question procedure.

## Request composition and execution

`../interpretation/externalRequestComposer.js` builds provider-neutral interpretation messages from a resolved experiment. It:

- Uses the guidance asset for base and mode-specific instructions.
- Includes semantics and examples when enabled by the selected mode.
- Uses the schema asset to identify root properties and build the provider output constraint.
- Resolves declared reference-context sources and appends the asset's prompt instructions.
- Produces a user-only message for Reasoning mode.

The project-defined schema is the authoring format. `buildProviderJsonSchema()` converts it into the JSON Schema constraint currently sent to Ollama; it does not convert or replace the source asset.

## Interpretation mode labels

The UI uses the concise mode names `Reasoning`, `Instructions`, `Semantics` and `Schema`. Hovering the mode name displays its description, including what the mode produces and which constraints it does not apply. These are presentation labels only; the underlying mode IDs and execution behaviour are unchanged.

`referenceContext.js` currently supports the system-clock sources declared by the journey reference-context asset: UTC now, local IANA time zone and formatted local time. It accepts explicit runtime values for deterministic replay and parity tests.

`llm/providers/ollama/ollamaRequest.js` translates the composed request and versioned model profile into the Ollama `/api/chat` request shape. The local Ollama endpoint is supplied by the browser's `structuredOutputWorkbench` provider settings; model identity, inference parameters and provider request options come from the Experiment's model-configuration asset.

All modes use the same Ollama HTTP transport and response processor. This preserves response capture, tokenizer-derived measurements, protocol display and batch visualisation. Execution records retain the experiment identity, resolved asset references and runtime reference-context values. These are included in the generated execution graph properties.

## Prompt provenance: static guidance and runtime reference context

The external request composer exposes the non-provider prompt components separately without changing the message text sent to the model:

- **Static Guidance** is the composed static portion of the system prompt for the selected mode. It includes the applicable guidance instructions and, where enabled, semantic definitions and examples. Its graph identity is based on the exact composed content, mode and stable source asset identities/versions. Identical static guidance is shared across executions; a content or source-version change creates a new node.
- **Reference Context** is the formatted per-batch runtime context block and its resolved values. It is captured once per batch and is not stored as a property on `Execution`.
- **EffectiveSystemMessage** retains the exact system/developer message found in the provider request. It is the matter-of-record for the text actually sent.

The graph uses `Execution-[:USES_STATIC_GUIDANCE]->StaticGuidance` and `Execution-[:USES_EFFECTIVE_SYSTEM_MESSAGE]->EffectiveSystemMessage`. A batch uses its runtime snapshot through `TestBatch-[:USES_REFERENCE_CONTEXT]->ReferenceContext`. Both component nodes contribute to the effective message through `CONTRIBUTES_TO` relationships. The direct execution-to-static-guidance relationship supports straightforward attribution queries.

The LLM Interaction panel displays Static Guidance, Reference Context and the resolved context-values snapshot as separate collapsible sections. The existing `Message 1 · SYSTEM` section remains unchanged and shows the exact assembled message from the request payload.

These are provenance and inspection views only. The components are still assembled into one system message before the provider request is sent.

### Prompt provenance regression

Run:

```bash
node --experimental-default-type=module tests/promptProvenance.test.mjs
```

The test verifies that the panel exposes the two components and the resolved context snapshot while retaining the exact assembled system message. The execution test additionally verifies that StaticGuidance is reused across batches with the same content and asset versions, ReferenceContext remains one-per-batch, a static guidance change creates a new identity, and the graph writer rejects component snapshots that do not reproduce the exact system message.

## LLM Interaction panel scrolling

The LLM Interaction panel uses a sticky-bottom reading behaviour for its collapsible protocol and batch sections. If the user is at (or within 40 pixels of) the bottom when a disclosure is expanded or collapsed, the panel follows the updated content height so the latest batch results remain reachable. If the user has scrolled away from the bottom to inspect earlier content, expanding or collapsing a section preserves their current reading position. Mouse and keyboard disclosure activation use the same behaviour.

The implementation is in `../ui/protocolScrollBehavior.js` and is installed once per protocol panel by `../ui/protocolRenderer.js`.

Run its regression test with:

```bash
node --experimental-default-type=module tests/protocolScrollBehavior.test.mjs
```

## Batch execution controls

The question input is controlled by three buttons beneath it:

- **▶ Run** starts a new batch. Pressing Enter in the question field invokes the same action.
- **Ⅱ Pause** requests a pause at the next execution boundary. The current LLM execution is allowed to finish and its execution record and validation assessment are processed before the batch pauses.
- **▶ Resume** (the Run button while paused) resumes the same batch. Pressing Enter while paused also resumes it.
- **■ Stop** stops the batch at the next execution boundary. The current LLM execution is allowed to finish and its evidence is processed; no subsequent execution is started. If Stop is pressed while paused, the batch stops immediately.

Pause and Stop do not abort an in-flight HTTP request. This preserves the response and execution evidence for the current run. A stopped batch reports how many of its requested executions completed and leaves the question in the input field so it can be run again.

The Run button's colour indicates its state: blue when idle, green while running, and a distinct blue-violet when offering Resume. Pause and Stop receive amber and red emphasis when active.

The state transitions are implemented in `../execution/batchExecutionController.js`, independently of request composition, provider transport and persistence.

### Batch execution controller regression

```bash
node --experimental-default-type=module tests/batchExecutionController.test.mjs
```

The state-machine test verifies start, pause at the next execution boundary, resume, stop during execution, stop while paused, and Stop taking precedence over a pending Pause.

Expected result:

```text
PASS: controller starts once and returns to idle after finish.
PASS: pause waits at a boundary and Run resumes the same batch.
PASS: Stop prevents subsequent executions.
PASS: Stop releases a paused batch immediately.
PASS: Stop overrides a pending Pause request.
PASS: all batch execution control tests.
```

## Structured-result validation

`../interpretation/structuredResult.js` parses the model's JSON response and delegates validation to `../interpretation/schemaValidator.js`, using the resolved schema asset directly. There is no adapter to an in-code schema class.

The current validator supports the schema constructs used by `journey-interpreter.v1.schema.json`:

- Root and nested objects, required members and additional-member restrictions.
- Internal `$ref` resolution.
- Base data types, nullable types, numeric minimum/maximum and enumerated values.
- Property-scoped constraints, including non-empty clarification text and clarification/null consistency.
- Object-scoped cross-property constraints.

For nested interpretation properties, an out-of-enumeration `value` is permitted as a **provisional candidate** only when that same property has `clarificationRequired: true` and supplies non-empty clarification text. The candidate is retained in the result so the application can present the clarification, but it is not an accepted domain value for downstream processing. The exception does not bypass base-type validation, the other interpretation-member checks, or the clarification consistency constraint. Without a valid clarification request, the enumeration remains strictly enforced.

The validator deliberately fails on unsupported constraint scopes or operators rather than silently ignoring them. This is a focused implementation of the current project schema features, not yet a general-purpose interpreter for every possible future schema construct.

## Tests

Run the tests from the project root with Node.js.

### Request-composition regression

```bash
node --experimental-default-type=module tests/externalRequestComposerParity.mjs
```

The test compares the current external request composer against a frozen SHA-256 baseline captured from the former in-code implementation before its retirement. The fixture contains:

- Eight question strings: the four guidance-example inputs and four additional representative inputs.
- Eight runtime contexts: London winter and summer, both London clock-change boundaries, New York, Kathmandu, UTC, and an explicitly supplied captured-context override.
- All four interpretation modes.

For every combination, it compares the composed messages, complete Ollama request and output constraint against the captured baseline. It also checks that the experiment resolves the exact asset identities and versions it declares. The test no longer imports or executes the retired implementation.

Expected result:

```text
PASS: exact experiment asset identities resolved (8 references).
PASS: messages and complete Ollama requests match the captured pre-retirement baseline across 256 scenarios (8 questions x 8 runtime contexts x 4 modes).
PASS: generated JSON Schema matches the captured baseline in 64 schema-mode scenarios.
PASS: 776 deterministic comparisons completed without an LLM call.
```

This is a deterministic regression test. It does not call Ollama or compare generated model responses. The guidance examples are used as representative question strings; their expected outputs are not acceptance-test results.

### External execution and schema validation

```bash
node --experimental-default-type=module tests/externalExecution.test.mjs
```

This test loads the baseline experiment from disk and exercises all four interpretation modes through the Ollama client using mocked HTTP responses. It verifies request construction, request-ready callback ordering and response processing. It also tests direct validation against the external schema asset, including strict enumeration rejection, provisional out-of-enumeration values during clarification, base-type enforcement, clarification consistency, cross-property constraints and additional-property rejection. Finally, it checks execution-graph provenance. It does not contact an Ollama server.

Expected result:

```text
PASS: nested structured output validates against the external schema asset.
PASS: schema validator rejects invalid enumeration.
PASS: schema validator rejects clarification consistency.
PASS: schema validator rejects cross-property constraint.
PASS: schema validator rejects additional properties.
PASS: semantics mode accepts an out-of-enumeration provisional value when clarification is required.
PASS: schema mode accepts an out-of-enumeration provisional value when clarification is required.
PASS: an out-of-enumeration value remains invalid when clarification is not requested.
PASS: an out-of-enumeration value with missing clarification text remains invalid.
PASS: clarification does not bypass base value type validation.
PASS: Instructions mode validates flat property values.
PASS: Instructions validator rejects invalid location type enumeration.
PASS: Instructions validator rejects invalid flat property type.
PASS: Instructions validator rejects missing required flat property.
PASS: Instructions validator rejects unexpected flat property.
PASS: Semantics mode continues to require the nested interpretation structure.
PASS: external reasoning request executed through the Ollama response pipeline.
PASS: external instructions request executed through the Ollama response pipeline.
PASS: external semantics request executed through the Ollama response pipeline.
PASS: external schema request executed through the Ollama response pipeline.
PASS: 4 mocked experiment executions completed; no Ollama server was contacted.
PASS: graph provenance separates static guidance, batch reference context and exact effective system message.
PASS: StaticGuidance is reused across batches while ReferenceContext remains one-per-batch.
PASS: changing static guidance creates a distinct provenance identity.
PASS: graph persistence rejects prompt-component provenance that does not reproduce the exact system message.
```

## Refactor status

| Stage | Status | Notes |
|---|---|---|
| 1. External asset files | Complete | Current definitions represented in versioned files. |
| 2. Asset loading and resolution | Complete | Exact experiment references resolve to exact asset versions. |
| 3. External request composer | Complete | External messages, generated schema constraint and Ollama request match the former implementation. |
| 4. Parity testing | Complete | 776 frozen-baseline comparisons pass across the question, context and mode matrix. |
| 5. External execution mode | Complete | External execution has been exercised by the user against Ollama; automated mocked execution tests pass. |
| 6. Behaviour comparison | Complete | User comparative tests established acceptable externalised behaviour. Findings about semantics coverage and consistent output representation are retained for future refinement. |
| 7. Internal implementation retirement | Complete | External assets are authoritative; the old in-code interpreter and schema compatibility bridge have been removed. Automated regression and mocked execution tests pass, and the user has confirmed live application tests, including Neo4j graph output. |

The post-retirement live verification has now been completed by the user. Application tests, including execution graph output to Neo4j, worked as expected. Stage 7 is therefore complete; no live smoke-test item remains outstanding.

## Stage 7: retired implementation

The following files have been removed:

- `../interpretation/structuredInterpreter.js` — former in-code prompt composer.
- `../interpretation/schema/locationTimeSchema.js` — former in-code journey schema.
- `../interpretation/schema/SchemaDefinition.js` and `SchemaProperty.js` — former schema definition and validation classes.
- `../interpretation/externalSchemaAdapter.js` — migration bridge from the external schema asset to the retired classes.

The execution-source selector has also been removed. The application always resolves the configured experiment, composes the request from its assets and executes that request through the provider adapter.

The response validator now consumes the resolved schema asset directly. The request-composition regression test retains the pre-retirement behaviour as a frozen fixture, so future changes can still be checked without retaining the old implementation.

## Deferred future work

These items are outside the current seven-stage externalisation refactor:

- **Remote asset sources:** resolve the same asset identities from configured URLs or CDNs, with content integrity and reproducibility safeguards.
- **Domain definitions:** reusable base types, semantic types, taxonomies and declarative admissibility rules.
- **Representation definitions:** reusable, versioned conventions for consistent human-readable and spoken output.
- **Interpretation Analysis:** post-batch analysis of model thinking, property-level interpretation and guidance/example coverage.
- **Acceptance testing:** independent questions and expected results used to validate interpretation correctness.

This README is the working record of the asset system's behaviour, decisions, tests and refactor status. Keep it updated as these modules change; consolidate its architectural material into higher-level design documentation when the refactor is complete.
