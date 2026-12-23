# Reflexive improvement

[Workbench Knowledge Backbone](WorkbenchKnowledgeBackbone.md) · A3 design study · 19 December 2026

**Design status.** This study carries forward the six-stage objective recalled from A2 and the idea of an administrator choosing whether to try, adopt or revert an internal release. The detailed Proposal structure, automation limits, review controls and release mechanics below are A3 proposals for discussion. No automation or release infrastructure is implemented by this document.

## Returning to the productive workflow

~~~text
PROPERTIES → OUTCOMES → FINDINGS → INTERVENTIONS → IMPACTS → PROPOSALS
~~~

A2's stabilisation work gave us a reliable place to resume the enquiry. Its documented rack reaches Interventions. The discussion on 9 December 2026 looked further ahead to the changes an experimenter could examine on each affected Asset. That distinction matters when reading the historical material. A2 already uses “proposal” for suggested candidate problems and interventions. The final **Proposals** in this journey have a separate job.

Imagine reading several convincing Findings. Three Interventions recommend changes to Guidance. Another recommends a change to Semantics. Two recommendations overlap, one contradicts the other and the fourth may become unnecessary once the ambiguity is resolved. The experimenter has enough information to take an interest. They still need to see what would actually change and decide which combination deserves a trial.

**Impacts let us inspect the design consequences. Proposals give us a specific choice to investigate or adopt.** Once a trial has run, its observed consequences become evidence in their own right. Keeping those three things separate lets us discover that a convincing idea made matters worse.

| Stage | What one item represents | Question for the researcher |
| --- | --- | --- |
| Properties | A specific output property occurrence in the relevant definition | What information did we ask for? |
| Outcomes | An observation from a particular execution | What actually came back? |
| Findings | An interpretation of evidence with its supporting references and limitations | What might warrant investigation? |
| Interventions | A possible response to an issue, including monitoring or leaving it alone | What could we do about it? |
| Impacts | A proposed change viewed against the precise Asset revision it would affect | What would be different here, and what else could that disturb? |
| Proposals | A coherent selection of changes, its rationale and a decision being requested | Which option should we test, trial or adopt, on what evidence? |

Read the sequence forward to develop an option and backward to challenge it. It describes an investigative journey. The [independent instrument model](../AnalysisWorkspace.md#evidence-instruments-and-visualisations) still applies. No stage automatically launches another instrument. A general Guidance finding may have no unique property. An IssueGroup may have strong evidence without a direct link from each finding to each intervention. Preserve the actual associations and leave unsupported links absent.

## Impacts bring the enquiry back to the Asset

The view pivots from problems to the things we might change. Group first by owning scope, Asset identity and exact base revision. A different revision of the same named Asset deserves its own comparison.

- Show the target Asset and its contributing Interventions. Retain the natural-language suggestion, rationale, sources and any dissenting evidence.
- Carry forward the highest associated Intervention priority as the red, amber or green marker on the Asset. Show a text equivalent and let the user inspect which Intervention determined it. Leave missing priority unassessed. This marker conveys priority only. It predicts neither benefit nor release readiness.
- Expand a suggested change in context. Show the original passage, the proposed replacement and enough surrounding material to judge the difference. Identify untouched material, additions and removals. If the suggestion is still too vague to render a reliable change, show the unresolved question.
- Surface related definitions, uses and potential effects. Distinguish a known dependency from a suspected consequence. Two Interventions can justify one edit, and one Intervention can affect several Assets. Keep both directions navigable.
- Preserve competing alternatives independently. A tempting merged edit may introduce a contradiction or make the original hypothesis impossible to test. Recheck the base revision before creating a candidate.

A monitor or leave-unchanged disposition may lead directly to a recorded judgement, a future review condition or a request for more evidence. There is no reason to manufacture an edit to complete the picture.

### A small example

Suppose a Buddy frequently advises making a member required when the user's real concern is whether the value is usable. The developer opens the Impact on the Buddy's Guidance revision 12.

| Inspect | Illustrative content |
| --- | --- |
| Before | “When a value is missing, check whether the member is required.” |
| Candidate A | “Distinguish an absent member, a supplied null and an unusable value. Explain which of these a required-member rule can prevent.” |
| Candidate B | Keep Guidance 12 and supply the applicable documentation passage during context assembly. |
| Potential benefit | Fewer recommendations that confuse the presence of a member with the usefulness of its value |
| Potential regression | Excessive explanation on straightforward requests, or additional context displacing relevant evidence |
| Evidence still needed | Cases with each value state, cases where a structural change really is appropriate, and cases where the source wording supplies no value |

Candidate B belongs under the tool's composition policy if that is where the selection rule lives. The Guidance view should link to that alternative without inventing a Guidance edit. If both changes are tested together, the evidence initially applies to the combination.

## What a Proposal asks someone to decide

A proposal for an Experiment asks whether a change is worth testing. A proposal for a release asks whether the tested candidate merits operational use. These can belong to one history, but the second question needs evidence that did not exist when the first was asked.

A useful Proposal should let the reader recover the following information without reconstructing it across screens.

| Review area | Information to expose |
| --- | --- |
| Decision | Purpose, intended beneficiary, owner, requested action and alternatives including retaining the baseline |
| Exact change | Base and candidate identities, selected Impacts, excluded alternatives, conditions and a reproducible delta |
| Basis | Hypothesis, expected benefit, risks, supporting and contrary observations, gaps and earlier judgements |
| Investigation | Bound subject, stimulus, controlled differences, independent evaluation criteria, populations, exclusions and stopping conditions |
| Results when available | Baseline and candidate outcomes, regressions, uncertainty, per-case evidence, failures, cost and latency |
| Operational choice | Eligible trial scope, compatibility, current release, return path and what a switch cannot undo |
| History | Author or generating tool and version, prior proposal, reviewer, decision, reason and subsequent observations |

Keep the reviewed candidate immutable. A substantive edit yields a successor with an explicit difference and a new assessment of which evidence still applies. A proposal can be declined, deferred or superseded without losing the earlier experimenter's reasoning. Record a useful negative result so the next automatic investigation can recognise a previously unsuccessful idea and explain what has changed.

## One laboratory, two productive uses

| Concern | User's primary work | Internal tool improvement |
| --- | --- | --- |
| Example subject | Journey interpretation | Design Buddy's advice about journey interpretation |
| Candidate material | A Domain's selected Guidance, Schema or other Asset revisions | The Buddy's own Guidance, output definition or approved composition settings |
| Cases | Selected Texts and permitted runtime context | Authorised enquiry snapshots or independently prepared fixtures |
| Decision-maker | Researcher responsible for the application design | Tool reviewer and administrator responsible for operational use |
| Deliverable | A deliberate revision or package for the wider platform | An independently selectable tooling release |

The same analysis and comparison facilities can serve both. Apply [owner isolation](Isolation.md) to candidates, cases, budgets, evaluations, search, notifications and packages. The Buddy can read a user's Schema as evidence while changing only its own Guidance. A tool researcher needs separate permission to retain that interaction as a case. The Free Text Query Aid has its own assets and release history even when both tools employ the same reader.

Keep automatically provisioned investigations distinguishable from manually designed Experiments. Show their origin, initiating policy, parent enquiry and owner. Provide explicit access for inspection without filling the user's normal Experiment collection with background tool research.

## Key enablers for an explainable intervention

A Proposal asks what we might change. An automatically provisioned Experiment should also be able to answer **“Show me exactly how you made that change.”**

| Enabler | What we have | What remains |
|---|---|---|
| Improvement cycle | The conceptual journey from Properties through Impacts to Proposals, developed through A2 and carried forward here. | Decide which steps may run under which authority. |
| Addressing | The A3 footer resolves forms and fields and offers valid continuations. | Bind durable data targets and distinguish their permitted operations. |
| Workbench scripting | A scoped design using `CREATE … FROM … AS`, `WITH` and relative addresses. | Agree the command dialect and behavioural contracts before implementing execution. |

Read [Workbench scripting](WorkbenchScripting.md) for the local-time example, A2 evidence and proposed verbs. Keep the proposal, the resolved plan and the record of confirmed effects separately inspectable. A useful first demonstration would let the reviewer follow each proposed assignment to its owner and see what would remain untouched.

## How an automatically provisioned Experiment could work

1. **Identify a reason to investigate.** An authorised review, repeated failure pattern or new evidence suggests a problem. Record the eligible population and how the signal arose. A complaint-driven sample can motivate a hypothesis but cannot estimate overall prevalence.
2. **Check prior work.** Look for equivalent open or completed investigations. Compare the tool release, target, hypothesis, proposed delta and evidence cut. Coalesce duplicate triggers. Reopen the question only when the new basis can be explained.
3. **Produce an isolated candidate.** Use a permitted draft area belonging to the tool. Generate a bounded change, validate its shape, inspect dependencies and retain its parent. Route changes requiring code, permissions, migrations or new external services to engineering review.
4. **Declare the comparison before running.** Pin baseline and candidate, case membership, model and runtime rules, allowed variation, repetitions, evaluation definitions, minimum coverage, budget and stopping conditions. Keep held-out material unavailable to the candidate generator. Use a separate confirmation set if exploratory results informed selection.
5. **Provision and seal.** Create distinct experimental conditions for each arm through the normal lifecycle. Verify the intended difference against the assembled inputs. A mismatch blocks the comparison until resolved. Record exact request and response boundaries as described in [Investigating the tools](ToolExperiments.md).
6. **Execute within delegated authority.** Enforce limits outside the tool under test. Retain attempts, refusals, validation failures, cancellations and partial populations. A retry belongs to its initiating attempt history. Resume interrupted work without counting a case twice.
7. **Assess independently.** Compare paired cases, show uncertainty and inspect regressions. Keep criteria fixed for the qualification decision. Later questions can be evaluated against the same frozen responses and reported separately. A changed research objective requires explicit review.
8. **Return a disposition.** Present the evidence-backed release candidate, request further investigation, record insufficient evidence or dismiss the hypothesis. A completed investigation need not generate a release.

This is a possible controller for deliberate bounded investigations. A result-available event may invite the controller to check eligibility. It carries no authority to start work by itself. An authorised policy would need an owner, allowed operations, per-run and cumulative limits, a pause control and an audit trail. Stop on exhausted budgets, unavailable controls, changed authority or repeated equivalent work. Account for queued and concurrent work when reserving capacity. Do not let replay, evaluation or a notification recursively provision more Experiments.

## A release review that can reveal a regression

Consider an invented comparison on 40 matched cases, one attempt per arm per case. For this example all attempts returned assessable answers. Independent reviewers judged whether each recommendation targeted an appropriate intervention. The cases were deliberately selected for this test.

| Matched outcome | Cases |
| --- | ---: |
| Both appropriate | 28 |
| Only candidate appropriate | 7 |
| Only baseline appropriate | 2 |
| Neither appropriate | 3 |
| Total | 40 |

The baseline achieved 30/40 and the candidate 35/40. The net gain of five conceals **two regressions**. Suppose both involve safety-critical application responsibilities. An administrator should be able to open those two cases from the summary, examine the original request and supporting evidence, and defer the release even though its overall score improved.

The seven gains and two losses deserve separate inspection. The comparison alone cannot establish general benefit beyond the selected cases. Show distinct cases and repetitions separately. If one arm has missing or invalid responses, publish coverage over all attempts alongside matched eligible comparisons. Preserve the [Unit Test eligibility boundary](../ExperimentQuality.md#execution-and-evaluation-responsibility-boundaries). A trial should have declared limits for unacceptable regressions, resource use and coverage, chosen by the responsible reviewer.

## Trying, adopting and reverting a release

A release identifies the exact tool definition and compatible dependencies. A deployment decision selects which release serves a given authorised scope. Keeping them separate gives the administrator a reversible choice.

| Administrator action | Proposed effect |
| --- | --- |
| Inspect | Open the exact candidate, changes, comparison, limitations and current operational baseline |
| Decline or defer | Keep the current selection and record the reason or evidence needed |
| Trial | Explicitly assign the candidate to a bounded scope and period, recording the prior selection, review conditions and expiry behaviour |
| Adopt | Make the reviewed release active for the agreed scope after rechecking the baseline and dependencies |
| Revert | Restore a compatible earlier selection for subsequent requests, recording the reason and preserving trial evidence |

For example, a reviewer trials Buddy 1.8 while 1.7 remains the default. A request started under 1.8 retains that release identity even if the reviewer reverts before the reply arrives. The [delivery rules](Delivery.md#the-reply-arrives-in-the-wrong-moment) keep the late response attached to its originating request. The Query Aid continues under its own release. No user Asset, historical answer or sealed Experiment changes.

Before a switch, verify that the reviewed baseline is still current, that the candidate matches the assessed material and that the selected fallback can run. If another administrator has changed the selection, require reconciliation. Preserve the previous selection when activation fails. If an earlier provider, contract or dependency has become unavailable, explain the limitation and offer a compatible reviewed option. A rollback cannot retract prior advice, undo a user's subsequent edits, recover spent resources or guarantee identical model output.

## Who investigates the improvement process?

[Recursive self-improvement](RecursiveSelfImprovement.md) follows one proposed testing rule into the next generation of investigations and asks how to compare the resulting instruments independently.

The mechanism that finds problems and designs experiments can itself become a subject. Its errors may be subtler than a poor answer. It may repeatedly investigate the most visible failures, discard difficult cases, spend disproportionate effort on small gains or favour the kind of change it is easiest to generate.

Evaluate that mechanism in a separate research scope against a fixed history containing known duplicates, misleading signals, already-rejected changes, genuine opportunities and cases where the right response is to abstain. Examine useful proposals found, missed opportunities, unsupported claims, repeated work, reviewer effort and resource cost. Freeze the controller release, replay with operational changes disabled and keep its evaluation independent. Never let a controller revise its own authority, choose its own acceptance threshold or approve its own deployment.

The useful limit to this recursion is a named human authority who defines the objectives, reviews the evidence and can stop the process.

## A first proof without autonomous execution

Use the fictional Buddy Guidance case above. Walk from two Interventions to a shared Impact, expand the delta, select a coherent Proposal and inspect the 40 paired results. Decline it because of the two regressions. Next, simulate a scoped trial and reversal using an independently reviewed candidate. Verify that an in-flight reply, the user's Domain package, another tool's release and both experimental histories remain correctly attributed.

The key decision for that walkthrough is **what deserves to be proposed as one unit of change**. Should a reviewer be able to take one of several independently tested edits, or is the tested combination the smallest releasable unit? Where only the combination was assessed, a selected subset is a fresh candidate. The Workbench should make that evidential consequence visible before the reviewer acts.
