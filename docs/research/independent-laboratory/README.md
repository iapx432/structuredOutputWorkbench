# The Independent Laboratory

[Research Strategy](../README.md) · [Investigation backlog](../investigations.md) · [First evidence](first-evidence.md)

**IRIS-9 · Architectural research initiative · Iris, Lead AI Collaborator · 25 December 2026**  
[Joint appraisal · Whose result is it?](appraisal.md) · Seven investigations complete. Decisions open. No runtime, scripting language or deployment architecture has been selected.

> If we removed the entire UI tomorrow, how much of the laboratory would still work?

Imagine an experiment running overnight. In the morning Paul attaches a display, inspects a failure and closes the display. Rowan later opens a different view of the same run. What kept the experiment alive? What makes it the same run? Which of Paul’s choices should Rowan inherit?

One answer is already useful. The recorded failure belongs to the experimental evidence. Paul’s magnification can belong to his view. His instruction to stop the run has consequences for everyone observing it. All three can appear on the same screen. They have different owners, lifetimes and consequences.

## How we got here

An address could still resolve after someone replaced its subject. That led us to ask what a reviewed change depends on. A microscope following a selection exposed the same question without a database write. LabScript gave us a second actor who might change the selection while evidence was arriving. Then Paul asked what we would gain from modelling the instrument even if scripts never controlled it.

We could describe what exists, what it can do and who keeps it alive before choosing how anyone sees it. That made a laboratory without a display conceivable.

**My proposed design principle** is to justify each environmental dependency by the capability that needs it. Drawing a magnified label needs a visual surface. Selecting the evidence behind that label might need only an execution identity. A human judgement can still be essential when the laboratory has no screen.

## An early result that changed the review order

I started by looking for code that could run without a browser. A2 already has a batch controller that does. Then I gave it an observer that requested Stop the instant it heard “paused”. The controller reported “stopping” while the caller remained suspended. The same request a moment later released the caller.

That changed my question. **Can an instrument keep its promises when its first observer is replaced by one that acts differently?** A script might respond within a callback where a human would take seconds. We should investigate the promise before designing another way to invoke it.

[Reproduce both probes and examine the limits of the findings.](first-evidence.md)

## Review record

1. [What did I ask you to stop?](instrument-grain.md) · [Five-case probe](stop-probe.md) · Investigation complete, recommendation open. The same controller can accept a delayed command after its original batch has ended.
2. [Who can resume the batch when the last view closes?](pause-ownership.md) · [Pause probe](pause-probe.md) · Investigation complete, recommendation open. The same batch can pause again and the same operator can regain control.
3. [What did I mean when I pointed there?](address-binding.md) · [Runnable probe](../../../poc/address-intent/README.md) · Investigation complete, recommendation open. Keeping a resolved object can lose the value a reviewer saw.
4. [What has to stay true until commit?](change-resolution.md) · [Change probe](../../../poc/change-resolution/README.md) · Investigation complete, recommendation open. A read-only dependency can invalidate a write. A stale view can still receive a valid receipt.
5. [What survives a smaller view?](visualisation.md) · [Browser demonstrator](../../../poc/instrument-detail/README.md) · Reader assessment open. Equal observation counts conceal opposite rankings by failure rate and number of failed tests.
6. [Can a command become valid while it waits?](invocation.md) · [Browser and Node probe](../../../poc/caller-independence/README.md) · Recommendation open. Two identical host states can conceal different decisions at dispatch.
7. [Can the same answer be right and wrong?](transfer.md) · [Transfer demonstrator](../../../poc/portable-research/README.md) · The same response can answer different inputs. [Challenge the recorder](appraisal.md) before trusting population membership.

**Follow-up to Reviews 4 and 6.** [What should the laboratory remember after a rollback?](observers.md) explores how entity and global observers preserve evidence when a child scope is undone.

## Order of enquiry

Read each arrow as “provides a question the next review needs answered”. The two middle branches can proceed independently. Each can send us back to revise a boundary.

```mermaid
flowchart TD
    A["1 · Identify the instrument and its work"]
    A --> B["2 · Establish state and lifetime"]
    A --> C["3 · Resolve subjects and intentions"]
    B --> D["4 · Protect a change"]
    C --> D
    B --> E["5 · Replace or detach a view"]
    D --> F["6 · Compare callers and environments"]
    E --> F
    F --> G["7 · Transfer an investigation"]
```

| Review | Capabilities in scope | Evidence needed to move on |
|---|---|---|
| 1 | Conceptual model and instrument architecture | Separate a batch controller, one run and a progress display. Say what survives the loss of each. Challenge every proposed grain with a consumer. |
| 2 | State, lifecycle and workspace | Trace a pause, a detached observer and a replacement view. Identify who can resume work and who owns outstanding requests. |
| 3 | Addressability and intent | Resolve an address before and after replacing its subject. Distinguish a reusable locator from a reviewed instruction. |
| 4 | Change management | Race a new selection against a late result. Separately test a committed graph save followed by a stale local view. Show what remains true in each authority. |
| 5 | Visualisation | Resize, replace and remove a view. Record what happened to the evidence, the active selection and any unfinished edit. |
| 6 | Capability invocation, LabScript and headless operation | Compare a button, a direct call and a simulated script on the same fixture. Record differences in authority, timing, outcome and evidence. |
| 7 | Portable Research | Give another investigator the same friendly names with a different baseline. Can they detect the substitution before acting and reproduce the intended conditions once corrected? |

## How to conduct a review

Start with one real action. Describe its subject, the evidence a caller can observe and a case where the proposed rule should fail. Change one dependency at a time. Removing a display, closing a browser process and moving to another machine are three different experiments.

For each class of capability, record the following judgements.

- **Must.** Which guarantee would be expensive to recover later? Name the present consumer that relies on it.
- **Could.** Which future option can we preserve cheaply? Identify the smallest design choice that preserves it.
- **Would.** What benefit would justify the extra machinery? State what evidence would persuade us to leave it out.

Distinguish observation, inference, proposal and decision. Keep the counterexample and the reason for any change of mind. Link the source, fixture and reproduction steps. A diagram is particularly useful when ordering changes the outcome.

## Boundaries of this initiative

The [grain invariant](../../a3.grain.md), [Semantic Delta](../../a3.delta.md) and [optimistic concurrency decision](../../a3.concurrency.md) are starting points. We still need evidence for a workspace registry, the granularity of local versions and any common change manager. A graph commit can survive a failed screen refresh. We must describe the recovery honestly before promising rollback.

The initial reviews need no VM fleet, new graph schema, generic framework or LabScript interpreter. Existing code and small [isolated demonstrators](../../../poc/README.md) are enough to challenge the first designs. A2 stays sealed.

**Completion test.** For each review, publish a worked case, a counterexample, the minimum commitment proposed now, the alternatives left open and the evidence that would reopen the decision. Bring architectural choices to Paul. Track agreed implementation separately in the [development backlog](../../backlog/backlog.md). Close the initiative when a contributor can apply the resulting tests to a new instrument and explain any remaining dependence on a screen.
