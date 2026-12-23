# Investigating the tools

[Workbench Knowledge Backbone](WorkbenchKnowledgeBackbone.md) · A3 design proposal

## Turn a useful interaction into an investigable case

A developer sees a Design Buddy answer recommending that `destination.time` become required. The answer overlooks the fact that the property still permits null. Where did the problem enter?

- The editor may have supplied the wrong occurrence of a reused definition.
- The reader may have retrieved only the required-member rule.
- The correct help passage may have been acquired and then lost during shortening.
- The model may have received both rules and still drawn the wrong conclusion.
- The answer may have been sound when requested and then displayed against a different draft.

Each possibility suggests a different subject under test. Capturing just the final answer gives little opportunity to distinguish them. Capturing just the final prompt lets us examine the model's handling of that prompt, but tells us little about the selection process that built it.

**Freeze at the boundary of the question being investigated.** Preserve enough upstream material to vary the suspected cause and enough downstream evidence to observe the effect.

## Choose the experimental boundary

The [A3 experimental frame](../ExperimentQuality.md#2-experimental-frame-stimulus-subject-and-response) applies to the Workbench's own capabilities. The table gives candidate research designs. It does not require every test to be an LLM call.

| Question | Stimulus held available | Subject under test | Response to inspect |
| --- | --- | --- | --- |
| Did we identify the right property? | Draft, selection, occurrence and shared definition fixture | Locality resolver | Bound identities, revision and ambiguity |
| Did we understand the enquiry? | Exact user words, locality and permitted catalogue snapshot | Query planner release | Proposed sources, grain, operations and clarifications |
| Did the reader count correctly? | Frozen graph fixture, plan and known memberships | Acquisition or aggregation implementation | Rows, exclusions, references and denominator |
| Did the right context reach the model? | Same candidate material, source versions and budget | Ranking, selection or composition policy | Included passages, omitted evidence and actual outbound content |
| Can the model use this evidence? | Same permitted ordered request content | Specified model and invocation settings | Repeated captured responses, errors and contract conformance |
| Does the whole tool help? | Same enquiry cases, source world and user task | A complete candidate tool release | Plans, acquisitions, responses and decision support as experienced |
| Did the user receive the right result? | Ordered or deliberately perturbed UI and completion events | Delivery and rendering logic | Destination, labels, focus, state changes and suppressed stale replies |

These boundaries matter for fair comparisons. Reusing an identical compiled request prevents a new retrieval policy from demonstrating any effect. Re-querying a changing live graph makes a poor control for comparing two synthesis prompts. If a planner is allowed to choose new operations, replaying only the old answers cannot establish how the new plan would have performed.

## Three different moments of freezing

1. **Experimental conditions.** A sealed ExperimentRevision fixes the selected subject, permitted runtime rules, stimulus population and other experimental dependencies. Each execution also records runtime values as used. An ordinary interactive enquiry does not have to become a formal Experiment before it can be useful.
2. **Actual invocation.** For an authorised capture, preserve what happened during that interaction. Freeze the context as used at each call, including the actual response or failure. Later knowledge may qualify a conclusion without rewriting what the tool knew then.
3. **Evaluation population.** Select a fixed set of eligible records for an evaluation. Record the applicable criterion revisions and exclusions. A new criterion may examine that same population independently. A changed subject or stimulus calls for a new experimental definition.

Promoting an operational trace to a research case gives it a separate, authorised identity in the tool's workspace. The original interaction retains its original status. It does not acquire experimental controls retrospectively.

## What to capture

Select a capture policy appropriate to the investigation. A routing trace is enough for many delivery tests. Full request capture may contain sensitive material. The application must be able to decline it, retain only approved parts and explain the resulting limits.

| At this boundary | Preserve when permitted | What would otherwise be lost |
| --- | --- | --- |
| Origin | Tool owner and release, invocation and parent call IDs, input question, locality, filters, draft snapshot, time and permitted scope | The meaning of “this”, “current” and “previous” |
| Planning | Catalogue and interface versions, interpreted objective, clarifications, plan, alternatives actually attempted and rejected operations | Whether the question was transformed before retrieval |
| Acquisition | Bound definitions, validated queries, actual returned records or immutable references, source snapshots, failures and timing | Which material was available at that moment |
| Composition | Candidate set, selection policy, ordering, limits, transformations, exclusions and references from each passage to source | Why a known fact did or did not reach the model |
| Model boundary | Actual application-submitted messages in order, roles, output contract, tool declarations, parameters, requested and reported model identifiers, runtime values and permitted provider metadata | The difference between a template and what was submitted |
| Response | Returned content, refusal or error, finish state, usage, attempts, tool calls, validation results and displayed response | The distinction between model output and subsequent processing |
| Delivery and review | Request destination, completion, stale or suppressed state, what was presented, user judgement and rationale when supplied | Whether a correct answer reached the right decision |

A multi-step enquiry has one overall invocation and potentially several planning, acquisition, synthesis and retry calls. Connect them by identity and dependency. Preserve the sequence within a call and causal links across parallel branches. A retry is a new attempt. It is not automatically an independent research sample. Record observable inputs, plans and results. No hidden model reasoning is required.

A digest can verify retained content but cannot reconstruct missing bytes. Mutable references, unavailable providers, changing model aliases, unrecorded defaults and redactions can limit replay. Never preserve credentials or authorisation headers as experimental material. If necessary content cannot be retained, mark the case as partial and specify the investigations it can still support. A sanitised rendering must not be described as an exact request. Recheck disclosure permission before resubmitting retained content.

## Four operations the laboratory should distinguish

| Operation | What runs again? | Result |
| --- | --- | --- |
| Inspect | Nothing | A view of the original trace, including its omissions |
| Re-evaluate | A specified evaluator against a fixed response population | A new evaluation, with no model resubmission for deterministic checks |
| Replay a stage | The selected function or provider against retained inputs | A new observed result linked to the input capture |
| Run a controlled variant | A changed subject, input or condition under a new experimental definition | A separately identifiable comparison population |

For an offline replay, recorded reader responses may stand in for calls only when the bindings match. If a new plan asks for an unrecorded result, report that gap or use a deliberately frozen source fixture. Falling through to live data changes the investigation. Replaying a provider request can incur cost and produce different output. Even identical visible inputs do not guarantee identical provider behaviour.

## Worked experiment 1 — does documentation help the Buddy?

**Hypothesis.** Giving the Buddy the applicable help passage about required members and nullability reduces recommendations that confuse the two.

| Design choice | Proposed control |
| --- | --- |
| Cases | Independently reviewed fixtures spanning required or optional members, nullable or non-nullable types, absent parents and reused definitions. Reserve unfamiliar cases for evaluation. |
| Fixed conditions | Same locality snapshots, source evidence, output contract, tool behaviour, model settings and comparable call schedule |
| Deliberate change | Include the relevant help passage in one condition and omit it in the other. Check the submitted payloads for unintended differences. |
| Main observation | Per case and attempt, whether the recommendation incorrectly equates presence with a usable value |
| Supporting observations | Supported claims, appropriate uncertainty, citation correctness, response validity, latency, usage and failures |
| Limitation | Adding a passage changes input length and may displace evidence. Preserve the selection ledger and identify any displacement. A length-matched control may help investigate the mechanism. |

A candidate response contract might separate observations, supporting references, unresolved questions and recommended actions. A deterministic check can confirm that each cited identifier was supplied. A reviewer still has to establish whether the cited material actually supports the statement. Keep expected answers and reviewer labels outside the tool's stimulus.

Report repeated attempts within each case and the number of distinct cases. Compare matched cases before pooling. A condition with more refusals can appear stronger when judged only on the answers it returned. Show attempts, captured outputs, schema-valid outputs, assessed outputs and criterion results side by side. If asking whether users made better decisions, collect independent human task outcomes under a suitable study design. Citation accuracy alone cannot answer that question.

## Worked experiment 2 — can the Query Aid resist a misleading comparison?

Build a small known graph from the [availability example](Acquisition.md#a-worked-investigation). Include multiple findings on one execution, a missing comparison population, two same-named properties in different revisions, and a later run with a changed model as well as changed Guidance.

Give two candidate planners the same user question, source descriptions and permitted operations. Compare whether they identify “missing” as ambiguous, bind the correct occurrence, request a baseline, retain exclusions and avoid attributing a difference to Guidance alone. Permit different valid plans. Evaluate the meaning of their results against the known records. Comparing query text alone would penalise equivalent solutions.

Then hold one approved plan constant and compare two readers. Finally hold the acquired results constant and compare two answer composers. This sequence localises a fault even if the end-to-end answer sounded convincing. A fixture permitting additional queries is essential for evaluating a genuinely different plan.

## From investigation to a release decision

[Reflexive improvement](ReflexiveImprovement.md) follows a candidate change from an Asset-level comparison through an automatically provisioned Experiment to an administrator's decision. It also examines how to test the process that generated the proposal. Preserve the distinction between the evidence for a candidate and the authority to deploy it.

## Maintaining an independent laboratory

Tool researchers can reuse execution capture, validation, evidence inspection and appropriate instruments. Keep their definitions and populations [isolated by owner](Isolation.md). Preserve existing Unit Test eligibility for schema-valid structured responses. Use separate operational checks or review rubrics for plans, narratives, permissions, timing and delivery. Record evaluator versions and any model-assisted review as another attributable observation.

A research run should explicitly identify the tool being investigated, the harness executing it and the evaluation method. An assistant cannot supply the sole ground truth for its own correctness. Suppress ordinary assistance triggers during automated replay so that running a test cannot recursively launch another experiment. If the harness itself becomes a subject, evaluate it separately against known fixtures.

A promising result can lead to a release decision with supporting evidence and known limitations. Keep the old release and its investigations addressable. The researcher's conclusion, the release action and the user's eventual experience are three different records worth preserving.
