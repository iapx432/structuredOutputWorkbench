# What should the laboratory remember after a rollback?

[The Independent Laboratory](README.md) · [Review 4 · Commit boundaries](change-resolution.md) · [Review 6 · Evidence during execution](invocation.md)

**Paul and Iris · 26 December 2026 · Design proposal for discussion**

> A transaction can restore an entity to its earlier state. Should it also erase our knowledge that the entity passed through a forbidden state?

Paul proposed giving an entity a transaction ID and asking it to retain history for the duration of a change. He then asked whether an observer outside the transaction could preserve what rollback would otherwise erase. The question arose from [Rowan’s empty register](../../development/team/rowan/rowan.md). In both cases, an empty result is meaningful only if we know where the event would have left a trace and whether our view covers it.

## One entity, two legitimate answers

Imagine LabScript begins T1 with Experiment E active. A nested scope T2 briefly makes E inactive and rolls back. T1 can still see E as active. Assume the child’s changes are reversible and isolated.

| Prediction made before execution | Evidence at T1 prepare | Verdict |
|---|---|---|
| E will be active at prepare | Authoritative state is active | Satisfied |
| E will never enter inactive, including in abandoned child work | T2 observed active → inactive | Violated |
| No other researcher will see E inactive | No observations of external visibility | Undetermined |

The child’s rollback can satisfy the first prediction and leave the second violated. The third needs evidence from the isolation or publication boundary. Observing an internal transition alone says nothing about who saw it.

## Who can know what?

| Participant | Responsibility | Evidence it supplies |
|---|---|---|
| LabScript or interactive caller | Declare the prediction, subject, interval and scope before the first relevant change | What would count as a violation and whether the result gates commit |
| Entity observer | Observe every relevant transition at the point where the entity applies it, including tentative changes | Entity identity, scope ID, coverage and the minimum facts needed for the prediction |
| Transaction coordinator | Establish parentage, protect the decision boundary and report the actual outcome | Scope opened, rollback requested, rollback confirmed, commit confirmed or outcome unknown |
| Global observer | Retain evidence outside the state being undone and relate events across scopes | Ordered lifecycle events, ancestry, retained observations and any gaps |
| Evaluator | Reconcile the observations against each declared prediction | Satisfied, violated or undetermined, with the reason |

“Global” means one logical view of the participating execution authorities. A browser window can vouch for its own instrument transitions. It cannot certify every graph change or another window’s actions unless those authorities contribute evidence. The global observer must declare the boundary it covers.

## The moment a child rolls back

In this example T1 requires that E never enter inactive anywhere in its descendant scopes. Each scope has its own GUID. T2 names T1 as its parent. The observer preserves that relationship after T2 ceases to exist.

```mermaid
sequenceDiagram
    participant P as Parent T1
    participant C as Child T2
    participant E as Entity observer
    participant G as Global observer
    P->>G: Open T1 and register interest
    G-->>P: Observer epoch A, rollback count 47
    P->>E: Arm observation before changes
    E-->>P: E active and coverage started
    C->>G: Open T2 under T1
    C->>E: Apply tentative change to inactive
    E->>G: Preserve first violation for E in T2
    G-->>E: Evidence retained outside T2
    C->>G: Request rollback of T2
    C->>E: Undo change and settle observation
    E-->>G: E active again, coverage complete
    C->>G: Confirm T2 rolled back
    G->>G: Record outcome and advance count to 48
    P->>G: Prepare T1 and reconcile descendants
    G-->>P: T2 rolled back, violation retained
    P->>P: Decline commit under inclusive rule
```

The diagram shows the successful evidence transfer. The coordinator remains responsible for undo even if recording fails. An observer outage must never prevent necessary rollback.

1. **Before mutation**, establish coverage and ancestry. If observation starts late, record the gap. Keep monitor state outside the child’s undo set.
2. **While the child runs**, preserve the first decisive violation as it happens. A local summary handed over at rollback is also possible if it survives every failure covered by the guarantee. A callback that can disappear with the child cannot make that promise.
3. **During rollback**, distinguish the request from confirmation. Retain the original transition and identify restoration separately. If undo itself is in scope, observe it too. A failed or unconfirmed undo leaves the outcome uncertain.
4. **After rollback**, remove T2’s effects from T1’s effective state. Preserve T2’s contribution to inclusive history. A successful child instead passes its provisional effects to its parent, which may itself roll back later.
5. **At prepare**, settle relevant children, prevent further in-scope changes and drain observations through the protected decision point. Keep protection until commit or revalidate atomically. A snapshot followed by an unprotected write leaves a gap.

If T1 rolls back too, apply the same rule one level higher. Retain evidence until the last interested observer releases it. Surviving ordinary rollback requires separate ownership. Surviving process loss additionally requires durable evidence or an explicit gap after restart.

## Which history did the caller request?

| Scope | Does T2’s abandoned transition count for T1? |
|---|---|
| Direct | No. Count only transitions attributed to T1 itself. |
| Inclusive | Yes. Follow ancestry through committed and rolled-back descendants. |
| Effective | No. Exclude abandoned branches when evaluating the surviving change. |

Effective history can still contain a temporary violation if an ordinary later edit restored the value. A final-state question can be answered separately. Keep child summaries separate until their outcome is known if an effective view will be needed. Combining all violations into one parent flag too early destroys that choice.

## What can a global rollback counter establish?

Take Paul’s two readings at registration and prepare. The counter advances once per confirmed rollback. The observer must publish that advance and its attributable event together. Compare readings only within the same observer lifetime, with continuous coverage, no wraparound and a settled end boundary.

| History | Readings | Rollback in T1’s subtree? | E ever inactive in the subtree? |
|---|---|---|---|
| Unrelated T9 rolls back | 47 → 48 | No | No |
| T2 rolls back an unrelated edit | 47 → 48 | Yes | No |
| T2 rolls back E becoming inactive | 47 → 48 | Yes | Yes |
| T2 makes E inactive and restores it by a second edit | 47 → 47 | No | Yes |

Equal readings can spare us a rollback enquiry. A changed count asks the observer to find events after 47 through 48 and filter by ancestry. The count alone cannot answer whose rollback occurred. In a shared graph, another transaction outside this subtree may still invalidate a dependency. [Review 4](change-resolution.md) covers that separate check.

If the observer restarts at 47, equal numbers across different epochs establish nothing. A missing event, an unobserved writer or premature reclamation can also defeat a negative claim. Retain a proven violation even with a gap elsewhere. Otherwise, without sufficient evidence, report **undetermined**. A mandatory invariant must be established before commit. An observational prediction can remain unanswered without vetoing the change.

## Retain the smallest useful evidence

For “never inactive”, the entity can retain a flag and the first offending transition per relevant scope, alongside coverage. For “in what order?”, preserve enough ordered events to distinguish the alternatives. For a simple inclusive rollback query, compare the global counter approach with setting a flag on each interested ancestor as a child rolls back.

Release temporary records only when every dependent observation has consumed them or has an equivalent summary. Archive any evidence the experiment needs for later review separately. A long-running observer can pin history. If a storage limit forces loss, expose the resulting coverage gap. A counter cannot reconstruct discarded attribution.

## Where the analogies help

- **SQL Server recovery.** Microsoft’s [transaction log architecture and management guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-log-architecture-and-management-guide?view=sql-server-ver17) describes log sequence numbers, the minimum recovery LSN and log truncation. Under SIMPLE recovery, checkpoints can make inactive log space reusable. A long-running transaction can still delay reuse. The design lesson is to retain the earliest evidence that a live consumer still needs. Our observer serves research questions and has separate retention requirements from a database recovery log.
- **SQL Server partial rollback.** Microsoft’s [SAVE TRANSACTION](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/save-transaction-transact-sql?view=sql-server-ver15) describes rollback to a savepoint and the limits of nested transactions. SQL Server does not provide independently manageable nested transactions. T2 here is a logical Workbench scope. A savepoint illustrates how to reverse part of the work while the enclosing transaction continues.
- **Control theory.** The University of Michigan’s [state-space observer tutorial](https://ctms.engin.umich.edu/CTMS/index.php?example=Introduction&section=ControlStateSpace) explains how a model, known inputs and measured outputs support estimates of hidden state. For this laboratory we can design the measurements. An estimate of current state alone cannot certify that an earlier forbidden transition never happened.
- **Discrete-event diagnosability.** Mona Noori Hosseini, [*Diagnosis of Discrete Event Systems*](https://publications.lib.chalmers.se/records/fulltext/153279.pdf), Chalmers, 2011, chapter 4, asks when observations distinguish histories containing a failure from those without it. Our additional constraint is a deadline. Evidence that arrives after commit may explain the result but cannot protect that decision.

## First experiment to run

Hold the starting and final values fixed. Run the four histories above, then repeat the third with the entity evidence lost before transfer and again with the observer restarted. Check each prediction independently. The child rollback must remain attributable when the transition evidence is missing but the lifecycle record survives. The missing transition must never earn a clean history verdict.

**Question for Paul and Rowan.** If a prediction says “never”, should LabScript require its author to name the scope? I favour making the author choose whenever abandoning a child can change the answer. This remains a proposal. The Workbench has yet to implement or test this observer design.
