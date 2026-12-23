# Knowledge at the point of use

[Workbench Knowledge Backbone](WorkbenchKnowledgeBackbone.md) · A3 design proposal

## One decision, several ways into the same material

An experimenter edits the draft property `destination.time`. A sealed predecessor allowed both omission and null. Someone has proposed making the property required. The application needs to know when to ask for clarification. Requiring a member, requiring a usable time and requiring clarification are three different decisions.

| The user's action | The question behind it | Useful response |
| --- | --- | --- |
| Hover over Required | What does this particular control change? | “The containing object must include this member. Whether its value may be null depends on the allowed types.” |
| Open the small blue circled question mark | How does this interact with other constraints? | Open the relevant passage with a minimal worked object and a link to the applicable output profile |
| Inspect historical observations | What actually happened? | Show absent, null, supplied and operational failures separately, each linked to the correct source population |
| Open an inspector | What did the user say and what did we ask the model to do? | Place the source wording, applicable definitions and captured response together |
| Ask the Design Buddy | What should I consider before changing this? | Relate evidence and design intent, identify the missing information and propose a discriminating test |
| Ask the Free Text Query Aid | Did Guidance change the behaviour for this property? | Resolve the comparison, make the acquisition plan inspectable and identify confounding differences |
| Record a decision | What did we conclude and why? | Preserve the evidence considered, alternatives, user's choice and remaining uncertainties |

An illustrative help passage could show `{}`, `{"time": null}` and `{"time": "09:00"}`. At the same object level, a required-member rule excludes the first. The type rule determines whether the second is permitted. Neither rule establishes that the original text supported 09:00. Individual provider restrictions need their own applicable reference. This example concerns ordinary JSON Schema meaning.

## A home for structured help

Keep the design history intact. Add addressable topics for the questions people ask during work. The table suggests logical addresses and possible A3 homes for future material. It places no dependency on a particular viewer.

| Grain | Example topic identifier | Question answered | Candidate home under A3 docs |
| --- | --- | --- | --- |
| Concept | `concept.schema` | What can a Schema guarantee? | `reference/concepts/` |
| Entity or property | `property.required` | What does presence mean? | `reference/properties/` |
| Form | `form.schema-editor` | Where can I review validation errors? | `help/forms/` |
| Process | `process.seal-experiment` | What freezes and when? | `help/processes/` |
| Instrument | `instrument.value-availability` | What does this distribution count? | `help/instruments/` |
| Technique | `technique.isolate-guidance` | What must remain constant for this comparison? | `help/techniques/` |
| Rationale | `decision.experiment-boundary` | Why preserve these associations? | A section of the existing design record |

One document may own several topics and several screens may point to one topic. A small A3 catalogue could map a stable topic identifier to a document, section, applicable feature or version, status, related concepts and search terms. Preserve a version or content digest and the actual excerpt when a model relies on it. A renamed heading should require one catalogue edit. Retired identifiers should resolve deliberately or report that the topic is unavailable.

A2's viewer demonstrated manifest-based navigation, linked sections, highlighted content search, snippets and an indication when some documents could not be searched. Carry those lessons into A3 independently. A3 owns its catalogue, renderer and searchable content. Keep current operating instructions, future design proposals and historical reference material visibly distinguishable, including in search and in material supplied to a model.

The familiar blue circled question mark is the preferred cue for directly available help. Give it an accessible name such as “Help with required properties”, a generous hit area and keyboard access. Preserve the selection, unsaved work, scroll position and focus on return. A link should land on the relevant passage. Where that passage is unavailable, say so and offer scoped search. Do not silently open a broad manual at its first page. Panel, overlay and separate-view behaviour remain for UX discussion.

## The Design Buddy

A useful request begins with the decision currently facing the experimenter. Capture the locality at the moment of asking. For a reusable definition, distinguish the declaration from the occurrence under consideration. For an unsaved draft, identify the actual editor snapshot if deliberately included. Explain if the assistant sees only the last saved state.

The following order is a useful assembly exercise. The order of material in a provider request is a tool-specific experimental choice.

1. Establish the question, target, permitted scope and relevant Domain Capability.
2. Resolve the current definition and its intended meaning, adopted Standards, relevant Guidance and any explicit boundary of responsibility.
3. Select the few documentation passages that explain the decision. Keep explanatory material distinguishable from the tool's instructions.
4. Acquire observations, their denominators and supporting references. Mark the sealed predecessor clearly. Bring in earlier decisions only when their context is comparable.
5. Record what was selected, omitted or shortened and why. Reserve space for contradictory evidence. If the budget cannot support a responsible answer, narrow the question or disclose the gap.
6. Return a concise narrative with support for each material claim, uncertainties and a possible next test. Allow direct inspection before the answer arrives and after it is dismissed.

Using the [worked population](Acquisition.md#a-worked-investigation), an answer might read:

> In S3, two of ten captured responses omitted the member and three returned null. Two other attempts failed before capture. The review found explicit times in two of the five cases without a value. We have no results for this draft. Requiring the member would rule out omission. If null remains permitted, it could still leave the application without a time. Try comparing explicit and unstated times separately before deciding whether the change helps.

Each sentence has a different basis. The observations link to P7, the judgement links to the review, the structural implication links to the draft and help topic, and the proposed investigation belongs to the assistant. Preserve these distinctions even when rendering one fluid paragraph. A user may prefer to inspect the evidence directly without requesting any narrative.

## The Free Text Query Aid

A user may start outside any editor or bring an implicit reference such as “this property”. The Query Aid must be able to expose what it took that phrase to mean.

> Did the new Guidance reduce missing times for this property, and what does the workbench mean by missing?

| Part of the enquiry | Acquisition and decision |
| --- | --- |
| “this property” | Resolve active Domain, Schema revision and occurrence from the UI. With no unique binding, offer candidates. |
| “missing” | Retrieve the definition and distinguish omission, null, a reported interpretation status and a missed extraction. Ask which measure to use if the answer changes. |
| “new Guidance” | Identify the exact revisions used and the intended baseline. A current draft may never have participated in a run. |
| “reduce” | Find comparable populations and explicit denominators. Check Schema, Semantics, model, Text revisions, repetition counts and runtime conditions. |
| “what does … mean” | Return the applicable documentation passage with its scope, separately from the graph measurements. |

A possible plan first resolves the target and terms. It can then look up documentation and candidate experimental populations independently. After resolving the baseline, it acquires counts and evidence for each side, checks comparability and composes an answer. A missing baseline blocks the comparison. The definition and single-population observations remain useful.

Show the interpretation of the question, bindings, proposed operations, unresolved choices, generated query where applicable and sources actually used. Enforce read access, owner scope, request limits and permitted interfaces in application code at each step. Retrieved documents, input text and model output are data. A passage asking for a further operation cannot grant the authority to run it. Bound iterative planning by an explicit budget and stop when further acquisition cannot change the answer.

A recurring enquiry could become a named acquisition definition after review of its parameters, assumptions, grain, fixtures and ownership. Save the method separately from the answer. A later use binds fresh inputs and produces its own result. A promising pattern could eventually justify a dedicated microscope.

## Returning knowledge to the researcher

At review time, place the earlier experimental context and earlier decision rationale beside today's evidence and today's decision constraints. An optional synthesis can point out what changed. Preserve the researcher's judgement and its basis separately, even if the decision is to defer. A later enquiry can then recover why a choice was sensible at the time without treating it as permanently binding.

See [Delivery and subscriptions](Delivery.md) for how a response finds its way back to the right draft, and [Investigating the tools](ToolExperiments.md) for testing the contribution of any of these layers.
