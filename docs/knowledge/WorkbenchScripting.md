# Workbench scripting · From Proposal to Intervention

[Reflexive improvement](ReflexiveImprovement.md) · [Recursive self-improvement](RecursiveSelfImprovement.md) · [UI design principles](../UIDesignPrinciples.md) · [Test strategy](../TestStrategy.md)

> “What exactly did you do to create this Experiment, and could I try just one part of it?”

An investigator should be able to ask that question of a colleague, Ada or the Workbench itself. A useful answer would name the starting point, identify each change in the language of the editor and lead straight to the evidence of what actually happened. It should still make sense six months later, when the editor has changed layout.

## Key enablers

| Capability | Position on 23 December 2026 |
|---|---|
| General improvement cycle | **Concept established.** A2 carried the investigation through Interventions. The wider design leads through Impacts to Proposals. A3 can apply the cycle to its own instruments. |
| Workbench addressing scheme | **Working for current forms and fields.** Copy, paste, resolution and continuation discovery are available. Experimental values and writable revision targets still need definitions. |
| Address-based scripting | **Concept established.** Scoped instructions could express an intended intervention and explain automatic provisioning. The example below is a design sketch. |
| Command dialect | **Open.** The candidate verbs below need testing against real journeys. No grammar, interpreter or automated authority is implied. |

## A small script with a large question behind it

```text
CREATE experiment FROM baseline.revision.2 AS investigateLocalTime;
WITH experiment.investigateLocalTime
{
    [{ objective }] =
        'Determine whether removing UTC conversion from the model improves temporal interpretation reliability.';
    [{ asset.guidance.timeConversion.enabled }] = false;
    [{ configuration.applicationUtcConversion }] = true;
}
```

Read this as a researcher would. Take the conditions of revision 2 as the starting point. Give the investigation a name and state its Objective. Move responsibility for conversion across the boundary between model and application. Leave the candidate open for inspection.

**One intervention occupies two lines.** Either line on its own could leave conversion happening twice or nowhere. A useful preview would show both edits together under the researcher's reason for making them. A reviewer who selects only one line should see the consequence and revalidate the resulting plan.

A2's [C@7 study](#where-the-verbs-came-from) gives us an unusually good test of that explanation. C@7 examined whether the model could hand back the intended local wall time. It stopped there. The example adds a second investigation into application conversion. Measure the local handoff and final UTC result separately. An incorrect final instant with a correct local time sends the investigator to a different place. If conversion is unavailable, report the missing capability before provisioning. Never claim the second test ran.

## What WITH buys us

Imagine the preview identifies the Domain as `journeyAssist`. Another Domain also has a `baseline`. Opening that other Domain while reviewing the script must have no effect on the proposed work.

1. **Bind the starting context.** Show the Domain, owning workspace or internal tool, source Experiment and exact sealed revision. Record their identities. An unqualified script shared without its starting context needs an explicit binding before it can run.
2. **Bind the result of CREATE.** In this example the proposed name denotes a new Experiment and its initial draft. A collision stops creation. An existing draft with the same name cannot become the destination by accident.
3. **Resolve locally.** Within `WITH`, offer only valid continuations of that bound draft. `[{ objective }]` belongs to the Experiment Revision. The two other paths illustrate intended configuration changes. Each would require a real, typed, writable destination. No search up the hierarchy on a miss. Leaving the block restores the previous scope.
4. **Explain where the change lands.** If the Guidance is a sealed dependency, show the required draft derivation and proposed change to the candidate's selection. Require that operation to be explicit before proceeding. Preserve the baseline, shared Library material and other Experiments. Identify any dependency that must be sealed before the candidate can be sealed.

A scope answers *where*. It grants no permissions, starts no transaction and implies no Save, Seal or Run. Whether CREATE prepares a working copy in memory or commits an initial draft is a design decision. The preview must say when the first durable change occurs.

### The same spelling can lead to different kinds of work

| Site | What the user can reasonably expect |
|---|---|
| `[{ domain.journeyAssist.asset.schema.description }]` today | Focus the Schema preview's Description field. There is no identified stored Schema revision here. |
| A writable property on a specific draft | Propose a typed change. Show the owner, previous value, proposed value and the complete concept that will be saved. |
| A value in a sealed Execution | Inspect the evidence, use it in a comparison or test an assertion. Preserve the original observation. |
| An address returning a collection | Reveal the population. Require a deliberate choice of members before any operation that changes them. |

The address picker can answer “what comes next?” A script editor could also ask “which actions are meaningful here?” An Ada question could use the same discovery function to insert an address without navigating or writing anything. Quoted text containing an address remains text unless the user explicitly invokes a supported operation.

## Where the verbs came from

These observations come from the sealed `a2/a2-snapshot.zip`. Paths below are relative to the archive root. The proposed words in the last column are A3 design candidates.

| A2 evidence | Behaviour worth preserving | Candidate vocabulary |
|---|---|---|
| `index.html` · Test Graph Database Connection and Test LLM Connection | Name the service under test and return the outcome. | TEST connection |
| `js/analysis/corpusPopulation.js` · resolveCorpusPopulation | The selection determines the effective population and whether the analysis can run. Make exclusions and an empty selection visible. | SELECT population, VALIDATE selection |
| `index.html` · Run Question Analysis, Run Schema Evidence Map, Run Findings Analysis, Run Intervention Analysis | The user names a piece of work. Each instrument owns its input requirements and products. | RUN instrument |
| `js/analysis/analysisController.js` · Findings controls | Finish and persist the current assessment before pausing. Resume at the next Execution. Retain completed assessments on Stop. | PAUSE, RESUME, STOP run |
| Same controller · handleIssueSynthesisStopClick | Finish the current request and persistence checkpoint. Retain completed records and withhold final grouping. | STOP run, INSPECT partial result |
| `js/analysis/inspection/comparisonSideMarker.js` and the Inspector | Keep left and right identities visible when following a difference into its evidence. | COMPARE, INSPECT |
| `index.html` · Copy Context, Copy Log, Clear | The object matters. Clearing a display must never imply deletion of evidence. Clipboard effects may remain UI-only. | COPY context, CLEAR display |
| `docs/TemporalHandoff-C7-Test.md` | A deliberately bounded test can answer one question while leaving a related question untested. | ASSERT an expectation, EVALUATE a population |

## Candidate dialect for discussion

Choose the verb by the observable effect. Keep the instrument, population and target as operands so a new microscope can participate without inventing another word for Run.

| Family | Candidate verbs | What the caller needs back |
|---|---|---|
| Locate and acquire | OPEN, LIST, READ, SELECT | OPEN changes the view. READ returns a value. LIST exposes available members. SELECT identifies the chosen set and its scope. |
| Author | CREATE, FROM … AS, WITH, `=` | Identity of the new draft, its source, the working scope and the proposed typed changes. FROM, AS and WITH organise the sentence. |
| Review and persist | PREVIEW, VALIDATE, SAVE, DISCARD | Proposed effects, reasons a change cannot proceed, confirmed saved versions or exactly which pending edits were abandoned. |
| Govern lifecycle | ACTIVATE, DEACTIVATE, SEAL | The permitted transition for this kind of object. Sealing freezes a validated revision with its mandatory Objective for an Experiment Revision. |
| Control work | RUN, PAUSE, RESUME, STOP, WAIT | A run identity, acknowledged state, checkpoint, retained work and completion status. WAIT observes a named run and needs a limit. |
| Investigate | INSPECT, COMPARE, TEST, ASSERT, EVALUATE | Evidence references, comparison direction and lens, expectation, observations and verdict at the declared grain. |
| Improve | PROPOSE, TRY, ADOPT, REVERT | A reviewable candidate, trial scope, administrator decision and exact release binding. Reverting a tool preserves prior evidence. |

**Cancel, Discard and Stop deserve separate words.** Cancel in the current unsaved-changes dialogue abandons the attempted navigation and retains the edit. Discard abandons the edit. Stop asks a running instrument to end at its declared boundary. A script waiting for a decision must never choose Discard because a dialogue timed out.

**A requested state and an achieved state are different evidence.** After PAUSE, a run can still be persisting an assessment. Record the request, the checkpoint reached and the resulting state. If work finishes first, report completion. A subsequent RESUME applies only to a paused run. A stopped run with no final grouping cannot support a claim of zero groups.

## What did the Workbench actually do?

Keep the proposed script, the resolved plan and the execution record together. Each answers a different question. For an automatically provisioned investigation the review might read as follows.

| Question | Illustrative review entry |
|---|---|
| Why did you start? | A Proposal questions whether the model should own UTC conversion. Link its motivating Findings and the qualifying population. |
| What did you intend? | Show the original script, author or tool release, Objective and proposed comparison. |
| What did those names mean? | Show the source revision, resolved identities, scope, dialect version, selected dependencies and expected integer eTags. |
| What changed? | Compare the starting state with confirmed read-back using the same [semantic delta](../a3.delta.md) lens. Include unexpected effects and missing changes. |
| Where did you stop? | For example, Guidance draft saved, conversion setting rejected, candidate incomplete, Seal and Run skipped. Link the saved draft and failure. |
| What can be claimed? | No experimental result yet. A partially assembled draft says nothing about temporal reliability. |

A plan can be checked before execution. Its record can only be completed as operations return. Keep the frozen Experiment definition as the authority for what ran. A script alone cannot reproduce changing defaults, concurrent edits or model variability.

### Constraints on a first implementation

- **Preserve [grain](../a3.grain.md).** Assignment expresses a change at a property. The owning concept remains the complete unit of persistence. Show the actual commit boundaries when two statements affect different grains.
- **Check [concurrency](../a3.concurrency.md) at commit.** A stale eTag stops the affected write. Preserve edits, show the intervening delta and require a fresh decision. Never redirect, overwrite or repeat CREATE blindly after an uncertain outcome.
- **Separate an operator's preferences from automation.** Browser Auto-save governs interactive editing. A proposed script must declare its durable effects independently. No inherited authority from the open form, a pasted address or an LLM response.
- **Keep investigations isolated.** Bind each internal tool to its own development area. Enforce authorised operations, budgets, duplicate detection and stop controls. A tool may propose a change to itself. The administrator retains the release decision. Replaying a record must not trigger another improvement cycle.

## The first useful test

Give two researchers the same preview. Ask each to point to the source, intended destination, first durable change, evidence that would answer the Objective and what would survive Stop. If they disagree, we have discovered a missing part of the language before writing a parser.

Then exercise the resolver with two Domains sharing a baseline name, a sealed dependency, a changed eTag and an unavailable conversion capability. The first proof could produce a **read-only plan** showing each blocked operation and its reason. The next proof could compare that prediction with a supervised run in an isolated draft area.

The recursive opportunity is to test the planner itself. Give two planner releases the same frozen Proposal, starting state and permissions. Compare their resolved targets, missed prerequisites, unexpected writes and explanations against an independently reviewed expectation. A planner that correctly declines an unsafe intervention may be the better instrument.
