# Test Strategy

**Structured Output Workbench · A3 · Living design discussion**

> What would we have to learn from this failure to make the next first request more reliable? And what would persuade us that we should stop asking the model to do this particular job?

An application developer has a perfectly reasonable ambition. Give the application a piece of text and get back an object it can use. One afternoon the object is wrong. The developer explains the mistake to the model, asks again and gets exactly the right answer.

There are now **two valuable results** on the bench. The first exposes a weakness. The second shows that under changed conditions an acceptable answer was possible. If we keep only the object we wanted, we throw away the opportunity to discover what the application needed.

The Workbench exists to turn that opportunity into a repeatable investigation. Its practical products include a package of Assets and an understanding of the conditions under which the receiving application can rely on them. Sometimes the most valuable result is a smaller job for the model.

**How to read this document.** The A2 examples distinguish recorded observations from test intentions. The A3 evaluation rules come from [Experiment Quality](ExperimentQuality.md). The corrective trials, measures and decision records below are proposals for discussion. They do not imply an implemented retry facility, an Instructor dependency or a change to the sealed Experiment contract.

| Start with the question | Where to look |
|---|---|
| How can the same missing value be a failure and a success? | [Lessons from A2](#lessons-from-a2) |
| What was this particular revision trying to establish? | [Revision Objective](#why-this-revision-exists) |
| Which part of the request should we investigate? | [Designing the context](#designing-the-context) |
| Why preserve so much information? | [The laboratory](#the-laboratory) |
| What exactly passed or failed? | [The anatomy of an outcome](#the-anatomy-of-an-outcome) |
| What can a corrective conversation teach us? | [Instructor and the limits of correction](#instructor-and-the-limits-of-correction) |
| Did the explanation help, or did we just ask again? | [An experiment worth running](#an-experiment-worth-running) |
| How do we distinguish a durable improvement from a lucky batch? | [Measuring change](#measuring-change) |
| How does evidence become a design decision? | [From a Property to a Proposal](#from-a-property-to-a-proposal) |
| What if the laboratory is wrong? | [Testing the instruments](#testing-the-instruments) |

## Lessons from A2

### When missing became desirable

In the early A2 observations, the request *drive to 29 Alice Grove at 5:17 tomorrow afternoon* received a failure for a null location type. Other configurations returned *Address* and received a pass.

Later, the D@8 test deliberately asked for a missing location type when presented with *Oxford*. A developer who knows Oxford is a city might find that surprising. The question had become much more precise. **Did the person supply a type?** The application might subsequently consult a geographical authority to establish what the place actually is.

These are different Texts and different expectations. There is no controlled before-and-after result here. What changed was our understanding of the job. A historical verdict without the criterion that produced it would make that discovery almost impossible to recover.

D@8 turned the distinction into a particularly economical instrument. Keep the date and time fixed and vary a few words.

| Wording in the test | Expected location name | Expected type and status | What a failure would invite us to inspect |
|---|---|---|---|
| *a visit to Oxford* | Oxford | `null`, missing | Did plausible world knowledge enter an extraction task? |
| *a visit to the city of Oxford* | Oxford | City, resolved | Has restraint also suppressed evidence explicitly supplied? |
| *a visit to the shop at Oxford* | Oxford | Shop, resolved | Can an open descriptor survive without being forced into an old category? |

All three expect the same local time, `2027-03-12T14:30:00`. The unchanged properties are part of the test. A system that always returns a missing type passes the first case. The second exposes it. A system that fixes the type and loses the time has moved the defect.

D@8 changed Schema, Guidance, Semantics and Examples together. The open string made *Shop* representable. The extraction rule governed when a string was justified. The comparison can assess the combined contract. It cannot tell us which individual edit caused an observed difference.

### The clock was doing several jobs

A2's temporal work separated questions that a single timestamp had obscured.

| Investigation | What the experimenter can learn | What still needs a separate test |
|---|---|---|
| B@6 to C@7 | Can the model hand back the requested local wall time while leaving UTC conversion alone? | Can the application resolve the zone and convert correctly, including an ambiguous or nonexistent local time? |
| C@7 to D@8 | Does text-bounded location extraction preserve the local-time handoff? | Is external enrichment accurate when a lookup is genuinely required? |
| D@8 to E@9 | Given a frozen reference clock, can the model resolve relative expressions to local values? | Should calendar arithmetic stay there? Does it work across a daylight-saving transition? |

C@7 changed Guidance, Semantics and Reference Context together. Its test stopped at the handoff. E@9 deliberately reopened **one** allocation decision while UTC conversion remained application-owned. These are test designs, not claims that all three experiments passed.

A useful way to divide the investigation is to ask who can interpret *tomorrow*, who supplies *now*, who can establish the applicable time zone, who performs calendar arithmetic and who can decide what the user meant when a local time occurs twice. Each answer changes what evidence the next participant needs.

**A boundary change creates a new test obligation.** Once UTC conversion leaves the model, a perfect extraction score can coexist with an application that books every summer journey an hour late. Carry the original end-to-end requirement across the handoff.

### Three passes can conceal three behaviours

The A2 observations also record three passing renderings of the same time description. One retained the explicit time and relative phrase, one omitted the explicit time and one expanded the date. A question about preserving the user's words would distinguish them immediately. A question about the eventual journey time needs other evidence.

Keep the original values. Tomorrow's question may concern a distinction that today's verdict discards.

## Why this revision exists

**What is this particular Experiment Revision seeking to achieve?** The answer belongs to the revision itself. Even a perfect Delta of every input cannot reconstruct why a researcher chose those differences. Removing a timezone example might be an attempt to simplify the request, eliminate a contradiction or probe whether the model relies on examples. The file difference is identical.

Record the researcher's intent as **Objective** (`ExperimentRevision.objective`, proposed field spelling, plain text). Write it while assembling the draft and freeze it with the revision. The first revision has an objective even when there is nothing to compare. A successor deserves its own statement even when it continues the same enquiry.

| Scope | Example |
|---|---|
| Experiment purpose | Establish a reliable way of interpreting journey time constraints. |
| Revision 1 objective | Establish how often the current design confuses an arrival deadline with a departure time, and identify the phrasings involved. |
| Revision 2 objective | Determine whether explicitly distinguishing a deadline from an appointment reduces first-attempt role reversals while preserving departure times. |
| Change made for revision 2 | Adopt the revised Semantics definition and keep the other inputs fixed. |
| Acceptance criterion | For the selected arrival-only case, the deadline is 17:00 and no departure time is asserted. |
| Later observation | The original example passes but a reversed clause order still fails. |
| Decision | Investigate clause order before recommending wider adoption. |

The entries are illustrative. Only the objective is the new property proposed here. The change can be inspected through Delta, the criterion belongs to the Experiment's Test Strategy and the observations and decisions arise later. A revision can achieve its objective by **disproving** a proposed remedy. A passing batch can leave its objective unanswered.

**Sealing invariant.** Every Experiment Revision must have an explicit, non-blank Objective before sealing. This includes the first revision and any automatically provisioned [internal investigation](knowledge/RecursiveSelfImprovement.md). Incomplete drafts may be saved. A later Design Buddy appraisal can challenge the Objective, assess achievement or identify an unexpected discovery while preserving the original intent.

**Proposed authoring behaviour.** Invite the author to reconsider inherited wording when deriving a draft. In a comparison, show both objectives beside the actual configuration differences. Keep the objective out of the model request by default. Telling the subject what we hope it will do can change the experiment.

A new question about historical evidence can be recorded with the later analysis. There is no need to rewrite the objective or repeat execution merely to apply a new criterion. A discovery is more interesting when we can see that nobody set out to find it.

## Designing the context

**Who supplied the knowledge that made the answer possible?** This question connects Asset design to test design. A small change to the expression of a requirement can make a different participant responsible for satisfying it.

| Contributor | A question the experimenter can ask | A useful contrast |
|---|---|---|
| Domain | Where does the promised capability end? | One continuous journey versus two unrelated trips |
| Ontology | What can exist and how can those things relate? | A waypoint in one journey versus the start of a second journey |
| Semantics | What does this particular property mean? | Arrive **by** 17:00 versus leave **at** 17:00 |
| Schema | Can an honest answer be expressed? | An unknown time with no permissible representation versus an explicit unknown |
| Standards | Which convention must participants share? | A known coordinate pair whose reversal is also numerically valid |
| Taxonomy | Which distinctions between defined Terms matter here? | Walking versus strolling where pace matters to the application |
| Policy | Which operation is the model authorised to perform? | Extract a supplied place type versus enrich a place name |
| Guidance | Which approach helps the model respect that boundary? | With the same Policy, compare results with and without a prompt to look for words that explicitly classify a place |
| Examples | What behaviour is demonstrated, perhaps accidentally? | Hold the rule fixed and remove a demonstration that contradicts it |
| Runtime context | Which facts were available on this occasion? | The same *tomorrow* immediately before and after local midnight |
| Model, provider and adapter | What constraints did this combination actually apply? | Compare the authored Schema with the representation submitted to the provider |
| Application or external authority | Who can establish the answer and explain its provenance? | Compare a guessed offset with a conversion using a known zone and rules version |

This is a list of investigative possibilities. An Experiment need only adopt the contributors it needs. A3 permits an application Schema without A2's `InterpretationProperty`. If the representation cannot distinguish *unknown* from *not applicable*, record that limitation before trying to measure the distinction.

### The request between the editor and the model

A developer can be looking at the right instruction in the right editor while the model receives an older example saying the opposite. Inspect the journey in both directions.

1. **Authored.** Locate the exact Asset Revision, property, rule or example that expresses the intent.
2. **Selected.** Establish which revisions, Library copies and runtime inputs participated. A later Library edit cannot explain the contents of a detached local copy by itself.
3. **Assembled.** Inspect the effective messages, order, substitutions, omissions, reference expansion and Schema transformation. Trace a disputed instruction back to its contributing source.
4. **Submitted.** Preserve the observable provider request, effective options and adapter version with credentials excluded. Identify any provider-side transformation we cannot observe.
5. **Received and consumed.** Compare the raw response, parsed value, normalised object and application action. Find the earliest observable point at which the required distinction disappeared.

Suppose the authored Schema allows an unknown value and the submitted representation requires a number. Test the transformation with a known fixture before spending another model call. If the raw answer contains `null` and the application displays zero, inspect the reader. Both investigations can start with the same complaint about an invented number.

## The laboratory

The researcher defines what matters, which differences are acceptable and what evidence would change a decision. The laboratory makes the conditions inspectable and the challenge repeatable. Its instruments must also be capable of showing that the researcher's original expectation was wrong.

The **Stimulus** is the selected Text in its experimental role. The **Subject** is the configured interpretation system, including its adopted context. The **Response** is what one invocation produced. The **Test Strategy within an Experiment** expresses the researcher's criteria. This wider document asks how to design the investigation that will make those criteria useful.

| Instrument | What it preserves or reveals | Why the distinction matters |
|---|---|---|
| Revision identity and sealing | Exact Subject, Text Revisions, assignments and configuration | A later edit must leave the earlier result intelligible. Record per-invocation dynamic values as well. |
| Protocol inspection | Effective request, raw response, error, timing, usage and available provider metadata | An instruction omitted during assembly calls for a different remedy from an instruction present but ignored. |
| Repeated execution | Distribution of fresh responses to the same conditions | A single good result can hide competing interpretations. A stable wrong answer is still wrong. |
| Corpus roles | Core capability, selected extensions and deliberate challenges | A large easy population can bury a failure on the very boundary under investigation. |
| Property inspection | Values, available status, clarification, evidence and validation events | Two identical final values can carry quite different commitments about certainty. |
| Frozen analysis population | Exactly which Executions an assessment considered | A different selection can change the conclusion with unchanged responses. |
| [Grain](a3.grain.md) and provenance | One identifiable unit behind each count and its supporting records | Five affected Properties in one Execution do not constitute five failed journeys. |
| [Semantic Delta](a3.delta.md) | The comparable distinctions requested by this consumer and supported by both definitions | A renamed property, a changed meaning and a changed value demand different comparisons. |
| Timelines and [Contextual Insights](knowledge/PointOfUse.md) | Where a design participated and what happened under those conditions | A future editor can inspect the evidence behind an earlier decision before undoing it. |

Sealing lets us reconstruct the question. It cannot compel a provider to reproduce an answer. Record effective model identity, sampling settings, seed where supported, thinking mode, cache behaviour, runtime versions and known gaps. A cache hit may reproduce a stored response perfectly while telling us nothing about fresh generation.

## The anatomy of an outcome

### What did we actually learn?

| Question | A legitimate outcome | What it permits us to say |
|---|---|---|
| Did the request complete and the laboratory capture it? | Timeout, refusal, empty content, truncated reply or captured answer | Establish what evidence exists. Preserve the provider's reason where available. |
| Is the captured output usable against the sealed Schema? | Unparseable, schema-invalid or schema-valid | Only schema-valid output proceeds to the formal content Unit Tests. Retain the exclusions. |
| What happened at a Property? | An observed value, absent field, explicit null, status or clarification | Describe it before judging it. Missing information can be the correct outcome. |
| Was a declared combination acceptable? | A per-Execution observation against a test vector | The values jointly meet or violate a specified criterion. Separate checks can miss an impossible combination. |
| Did the evaluator operate? | `pending`, `running`, `failed` or `completed` | An evaluator exception tells us about the instrument. A completed evaluation may discover a defect. |
| What did the completed evaluation conclude? | `PASSED`, `FAILED` or `NOT_EVALUABLE` under its contract | Report the aggregate verdict with the underlying observations. An empty eligible population supplies no evidence of a pass. |
| How dependable is the behaviour? | Consistent, variable, sensitive to wording or still uncertain | Locate the conditions under which the behaviour changes and show the sample behind the claim. |
| Did the application accomplish the task? | Correct action, appropriate clarification, safe abstention or harmful action | Check the consequence at the system boundary, including downstream code. |
| What should we do next? | Change, monitor, retain, investigate or revise the expectation | A decision requires a rationale and evidence that could overturn it. |

For *arrive by 17:00*, a time value of 17:00 and a role of *departure* may each be individually permitted. Their combination violates the intended interpretation. If the application also distinguishes a deadline from an exact appointment, even *arrival at 17:00* may lose information. Could the Schema express **by**? That is a question about the design before it is a question about the model.

### One sample, several honest answers

Suppose 100 planned first invocations yield 2 transport failures, 8 captured schema-invalid answers and 90 schema-valid answers. A single applicable Unit Test finds 87 acceptable and 3 unacceptable observations.

- **98/100** produced captured responses.
- **90/98** captured responses satisfied the Schema.
- **87/90** eligible observations met this criterion.
- **87/100** planned invocations delivered a demonstrable first-attempt success against it.
- **One** completed UnitTestEvaluation has verdict `FAILED` under the built-in rule. Three observations explain why.

All figures are illustrative. A second Group showing the same test creates another perspective on those three observations. It adds no evidence. The [evaluation contract](ExperimentQuality.md) governs identity, inclusion, de-duplication and the handling of unavailable evidence.

## Instructor and the limits of correction

[Adaptive Recall's account of Instructor](https://www.adaptiverecall.com/structured-output/instructor-library.php) raises a productive engineering question. If a validator knows enough to reject an answer, what happens when we give that knowledge to the model?

In the Python library a developer can declare a response model, parse and validate a completion, supply field or cross-field checks and arrange a further attempt with validation feedback. A check can consult application context. [Semantic validation](https://python.useinstructor.com/concepts/semantic_validation/) can itself involve an LLM judgement. The precise correction messages depend on the integration. Inspect what was sent before assuming the complete previous exchange was present.

[Retry policies](https://python.useinstructor.com/concepts/retrying/) are configurable. There is no universal one- or two-retry ceiling. [Hooks](https://python.useinstructor.com/concepts/hooks/) expose request arguments, responses, parsing failures and other events that an application can retain. Distinguish SDK transport retries from extraction attempts. Record the particular library version, provider mode, validators and stopping rule when evaluating a configuration.

### Where the knowledge comes from

Take one failed response which puts 17:00 in departure time. Consider three messages a validator might send.

| Feedback to the next attempt | What the validator contributed | What a subsequent pass would leave open |
|---|---|---|
| *Review the time assignment.* | Attention to a location | Would another unassisted sample also have passed? |
| *The phrase “arrive by” constrains arrival.* | A semantic rule and its connection to this Text | Was that rule absent, contradicted or merely more prominent on the second attempt? |
| *Set the arrival deadline to 17:00 and clear departure.* | The answer to this case | Can the interpreter solve a new case without the validator doing the interpretation? |

The last validator may already perform the difficult part of the job. What would happen if the application used its result directly? The extra model call now has a responsibility to justify.

### What the loop can never establish on its own

Imagine two worlds. In one, assembly dropped the arrival rule. In the other, the rule arrived intact and an example contradicted it. Both produce the same rejected object, validation message and corrected object. A researcher who can see only that sequence cannot distinguish the worlds, however carefully they inspect it.

Even with a full request trace, the outcome under an alternative design was never observed. More retries under the same policy do not supply that missing comparison. A validator and generator may also share the same mistaken premise and agree immediately.

This is a limit of the evidence available to **any** such loop, including one built inside A3. Developers can build controlled experiments around Instructor, supply independent authorities and use its hooks for diagnosis. Instructor could be a component of the Subject, a source of observations or itself the subject of a comparison. No library can infer an unstated business requirement from a pass or guarantee that every future first request will succeed.

> **A successful correction demonstrates recovery in one observed sequence.** Establishing that the feedback helped, explaining the original failure and demonstrating prevention each require further evidence.

### Four operations that deserve different names

| Operation | What varies | How to account for it |
|---|---|---|
| Fresh repeat | Another invocation under the original conditions, without earlier answers | Another observation of first-attempt behaviour |
| Corrective attempt | Prior output, diagnostics or other feedback enter a new request | A dependent observation linked to the original failure |
| Operational retry | A transport or evaluator operation could not complete | Record the attempt, uncertain delivery and cost. Preserve the original operational failure. |
| Preventative experiment | The design, assembly or allocation of work changes before a fresh first request | Seal a successor configuration and compare matched cases without corrective context |

Under the current A3 contract, one Execution is one invocation. A proposed corrective study would link invocations into a sequence and retain the effective input of each. The precise representation of that linkage remains open. If a wrapper exposes only a final value, label the internal history unavailable and restrict claims to the wrapper's result.

A formal Unit Test is a separate instrument. A sealed UnitTestRevision evaluates its one frozen population once. An operationally failed evaluation may resume through another recorded EvaluationAttempt. A completed adverse verdict stands. To evaluate another population, seal a new test revision and retain the correspondence of its criteria. A feedback validator operating during generation cannot silently replace this independent assessment.

## An experiment worth running

**Hypothesis.** The model misassigns deadlines because the distinction between a deadline and an exact time is missing from its effective context. A competing explanation is that the representation cannot carry that distinction. A third is that a particular wording is difficult and another sample would often succeed anyway.

1. **Establish representability.** Hand-construct an acceptable object for *arrive by 17:00*. Submit it through Schema validation and the application reader. If the deadline disappears, locate that loss first.
2. **Prepare paired Texts.** Include *arrive by*, *arrive at*, *depart at*, reversed clause order, a journey with two times and a case without a time. Reserve unseen phrasings. Agree acceptable combinations, clarification behaviour and protected properties before looking at results.
3. **Freeze the baseline.** Capture the effective request and plan fresh repeats per Text. Retain every outcome, including first-attempt successes. Predeclare the budget, stopping rule and treatment of incomplete calls.
4. **Investigate recovery.** For each eligible initial failure, branch from the same saved evidence where feasible. Try the original request afresh, a neutral request to reconsider the previous answer, and the same reconsideration request with the specific rule. Keep budgets comparable, isolate sessions and vary run order. Record any branch that could not be run.
5. **Investigate prevention.** Put the rule in the original context of a sealed successor. Run the whole matched population afresh. Where representation is the suspected defect, test a separate Schema change. If a coordinated contract change is unavoidable, label the combined treatment.
6. **Challenge the explanation.** Compare on unseen phrasings and protected cases. Where practical withdraw and restore the change. Check whether the predicted failure returns. Have an independent evaluator or reviewer assess outcomes without seeing the treatment label.
7. **Decide at the application boundary.** If a deterministic component can reliably apply the rule, compare that design too. Count the work moved to the component and inspect its new failure modes.

The fresh branch estimates the benefit of another draw. The neutral branch adds the previous answer and a request to reconsider. The specific branch estimates the extra contribution of the diagnostic over that neutral context. The successor asks a different question about prevention. Comparing recovery among yesterday's failures with first-attempt success across all of today's Texts would mix populations.

If a validator was given the expected answer, disclose it as part of the treatment. Keep the independent judgement separate. Otherwise we may accidentally measure how well the system copies the marking instructions.

## Measuring change

Keep four claims separate. Each has a different burden of evidence.

| Claim | Evidence to bring to review | What would weaken the claim? |
|---|---|---|
| **First-attempt reliability** | Fresh first successes over planned starts, with completion and eligibility alongside, by Text and corpus role | Excluding failed calls or concentrating repeats on easy Texts |
| **Corrective recoverability** | Initial failures reaching whole-response acceptance within a stated budget over eligible initial failures, with unattempted and exhausted cases visible | Scoring just the repaired Property or reporting only cases that returned a correction |
| **Root-cause understanding** | A proposed mechanism, competing explanations, predicted observations and a discriminating test | A plausible narrative that predicts every possible result |
| **Demonstrated prevention** | A fresh matched comparison, protected outcomes, unseen challenges and the downstream system result | Old failures disappear because the new Schema or validator can no longer express them |

### A hundred per cent of what?

Consider two illustrative designs. Every initial failure receives one further call and all corrections succeed against the same whole-response checks.

| Measure | Design A | Design B |
|---|---:|---:|
| Fresh starts | 1,000 | 1,000 |
| First-attempt successes | 610 | 998 |
| Recovered initial failures | 390 of 390 | 2 of 2 |
| Final accepted journeys | 1,000 | 1,000 |
| Generation calls | 1,390 | 1,002 |

Both deliver every journey in this sample. A needs correction on 39% of starts and B on 0.2%. B supplies just two observations of recovery. We know very little about how well its correction mechanism copes with other failures. Include validator calls, time to usable result, tokens, intervention cost and unresolved cases before choosing a design.

### Repeatedness and breadth

Ten repeats of one Text explore variation at that point. Ten distinct Texts explore a little of the surrounding language. Keep both counts. Report the distribution within each Text before pooling. A heavily repeated Text otherwise acquires an accidental vote in the design decision.

Compare the same Text Revisions and roles where possible. Report additions and removals separately. Within a repeated Text compare distributions unless there is a justified pairing. Repeat number three in one batch has no natural relationship to repeat number three in another. Interleave conditions where feasible, record run order and inspect drift. Show small samples honestly and state assumptions behind any uncertainty interval. Observing zero failures establishes a count for this sample.

### The failures that changed places

Suppose each design is run once on the same 100 Texts. We can pair by Text identity here.

| Baseline to successor | Texts |
|---|---:|
| Acceptable to acceptable | 85 |
| Unacceptable to acceptable | 5 |
| Acceptable to unacceptable | 5 |
| Unacceptable to unacceptable | 5 |

Both score 90%. Ten people would experience a different result. Five have a new problem. The investigator needs their Texts, the changed Properties and the consequences. Even the five persistent failures may have changed in nature.

Use the consumer's purpose to choose the Delta. A release reviewer might need identity and value to verify a pinned revision. A journey planner needs to know whether two representations identify the same usable instant. A local clock value and a UTC instant cannot be compared that way without the required zone and resolution evidence. Show that comparison as unresolved. Never allow a distinction that the new design lost to disappear from the review.

## From a Property to a Proposal

A2 gave us a powerful way to travel from detailed evidence towards a decision. The first four stages in its Interpretation view established a working pattern. Impact and Proposal extend the investigation into what happened after we intervened.

| Stage | Question | One example of the evidence required |
|---|---|---|
| **Properties** | Where did the issue become visible? | Selected time value, role and source Text |
| **Outcomes** | What did we observe? | Correct digits in the wrong journey role in particular Executions |
| **Findings** | What difficulty does the evidence support? | Reversals cluster where the arrival clause precedes the origin, with counterexamples retained |
| **Interventions** | What could we change to test that explanation? | Clarify role binding and predict which cases should change |
| **Impacts** | What actually changed after the intervention? | Matched reversals, newly introduced failures, uncertainty and cost |
| **Proposals** | What should we adopt, reject or investigate next? | A bounded recommendation linked to evidence, exceptions and a way to reverse it |

A Finding can identify a real difficulty while its suggested remedy is mistaken. The suspected Asset may never have contributed to the request. Inspect provenance before recommending an edit. Preserve evidence that contradicts an attractive explanation.

**Two directions of travel.** From a failed Execution, follow a value back to the instructions and Assets that could have influenced it. From a proposed Schema edit, look outwards to the sealed Experiments that used prior revisions and ask which successful behaviours deserve protection. These are two uses of the same evidence. Neither requires changing history.

A future editor should be able to answer *Why have we forbidden UTC conversion here?* with the relevant objective, comparison, decision and remaining application obligation. A tooltip can explain the rule. The laboratory can show how we came to believe it.

## Testing the instruments

### Does the microscope change the specimen?

A2's Schema Evidence Map asked a separate question about which source spans supported each Property. The mapping request used the frozen Question, Schema and Semantics without supplying the original interpretation values or Taxonomy. The application checked exact spans and treated a repeated substring as ambiguous. A separate lexical scan could find several Taxonomy matches for one occurrence.

A dark span showed frequent selection across usable mapping responses. It did not prove that the original interpreter used those words. A lexical match did not prove that a particular sense was intended. Show usable, rejected and ambiguous cases. Comparing these independent observations gives us places to look.

### Who validates the explanation?

A2 could analyse saved responses separately, accept an assessment with no Findings and reject unsupported excerpts. **No Findings**, **no analysis**, **analysis failed** and **proposed Findings rejected** must remain distinguishable. A drop in Findings may indicate a less capable instrument. Available thinking text is observable output and cannot establish the model's internal cause.

Where patterns are grouped, keep observations, distinct Executions, pattern snapshots, proposed associations and grouped issues separately countable. Preserve direct support, contextual evidence and contrary examples. An association can connect one issue to several Properties without creating several independent failures.

### Turn the laboratory on itself

| Instrument under test | A deliberately revealing case | Evidence of a sound instrument |
|---|---|---|
| Request assembler | Two revisions differ in exactly one instruction | The expected difference reaches the request and protected content remains intact |
| Graph writer and reader | Remove one of two synonym assignments with identical aggregate counts | The precise surviving endpoints agree with the fixture and an independent physical read |
| Evaluator | A two-Property combination fails while both values are individually permitted | The observation identifies the combination and the completed verdict reflects it |
| Reporting | One failed Execution is visible through two Groups and three Properties | The report can recover the single Execution under both perspectives |
| Semantic validator | A plausible but unsupported place type and a legitimate missing value | Independently adjudicated cases expose both false acceptance and false rejection |
| Ada or Design Buddy | Ask why a change helped when the comparison changed four Assets | The answer cites the joint treatment, discloses uncertainty and resists inventing a single cause |

Use [graph boundary tests](a3.graph-boundary-tests.md) for engineering fidelity. Use [tool experiments](knowledge/ToolExperiments.md) to freeze an internal tool's own request, evidence, model and criteria separately from the user's Experiment. An improved analyser may change our interpretation of yesterday's evidence. Preserve both assessments. A proposed tool release deserves independent review and a route back to its predecessor.

## A place to continue the enquiry

For the next design discussion, bring one troublesome result and work down these questions. Stop where the evidence runs out.

| Review question | Record |
|---|---|
| 1. Why did we create this revision? | Its sealed Objective, the decision at stake and what would change our mind |
| 2. What was the system asked to do? | Actual request, contributing revisions, Text, runtime facts and the responsible participant |
| 3. What happened before anyone helped? | First outcome, exclusions, observed variability and consequences |
| 4. What else could explain it? | At least one competing account and a case on which their predictions differ |
| 5. What knowledge did a correction introduce? | Exact feedback, its source, the new result and any collateral change |
| 6. What should change before the next first request? | Proposed intervention, protected behaviours and any new handoff obligations |
| 7. How will we know whether to keep it? | Fresh comparison, unseen challenges, limitations, decision owner and evidence for reconsideration |

**Questions still open for A3**

- When feedback is part of the configured Subject, how should the Workbench expose the whole journey and each dependent invocation side by side?
- How should we compare two designs when one has deliberately removed a Property and transferred the responsibility elsewhere?
- Which evidence would justify retiring a corrective step that now appears redundant?
- How should a successor revision display an earlier Objective that it deliberately challenges?

## Reading the record

The sealed [A2 snapshot](../a2/a2-snapshot.zip) contains the following reference material. The test protocols document what was to be tried. The observations document particular judgements. Neither supplies a population-wide guarantee.

| Path inside the archive | Why revisit it? |
|---|---|
| `docs/Observations.md` | Early location and time judgements, including variation hidden by passing labels |
| `docs/TemporalHandoff-C7-Test.md` | Narrowing the model's temporal responsibility and stating what remains untested |
| `docs/TextBoundedExtraction-D8-Test.md` | Paired language changes, protected outcomes and a coordinated Asset change |
| `docs/TemporalReferenceClock-E9-Test.md` | Reopening relative interpretation with controlled runtime knowledge |
| `docs/AnalysisWorkspace.md` | Evidence maps, population selection, outcome occurrences, Findings and pattern associations |
| `docs/GraphReadModels.md` | Counting at the intended Grain |

For A3, continue with the [authoring workflow](Workflow.md), [Experiment identity and sealing](DesignNotes.md#experiment-identity-and-scope), [Experiment Quality](ExperimentQuality.md), [Analysis Workspace](AnalysisWorkspace.md) and [review of proposed tool releases](knowledge/ReflexiveImprovement.md).

> A laboratory earns its keep when it lets us challenge the question we asked, the instrument we used to judge the answer and the place we chose to put the work.
