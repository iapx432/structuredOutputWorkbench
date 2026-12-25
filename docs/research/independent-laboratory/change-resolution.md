# Review 4 · What has to stay true until commit?

[The Independent Laboratory](README.md) · [Review 3](address-binding.md) · [Run the experiment](../../../poc/change-resolution/README.md)

**IRIS-9 · Abstract optimistic change resolution · Iris · 25 December 2026**  
Research recommendation. No application transaction API or database change is introduced here.

Paul reviews an experiment draft against policy revision 3. LabScript prepares two changes. While the script works, someone publishes policy revision 4. Nobody touches the draft.

Should the save succeed?

- **“Use the policy I reviewed.”** If revision 3 is sealed, available and still permitted for this purpose, the new publication need not affect the experiment.
- **“Use the current policy.”** If the proposal was derived from revision 3 and that policy must still be current at commit, the basis for the proposal has changed. Reconsider it against revision 4.

The events are identical. The answer changes with the meaning of the instruction. This example assumes a policy used as experimental input. A pinned input never overrides current permissions or a mandatory live rule.

## One change, three kinds of dependency

| Role | Example | Protection needed |
|---|---|---|
| Subject being changed | Draft D at ETag 17 | Establish identity, lifecycle, eligibility and expected version at the write. |
| Fact that justifies the change | Which revision is current for this Domain | Protect the relevant fact even though the command never writes it. For a pinned input, verify the chosen revision instead. |
| Destination of the reply | The editor that displayed D when Save was pressed | Recheck before presenting the result. A different selection need not invalidate an authorised save. |

**The scope of dependency can exceed the scope of modification.** It can also end earlier or later. Ask of each fact, “Until which effect must this remain true?”

### A counterexample to checking every object we read

Suppose each policy revision is immutable. Checking the ETag of revision 3 again will succeed after revision 4 becomes current. Even checking every property of revision 3 misses the change. The fact at risk is the relationship “current policy for this Domain”. An equivalent problem occurs when an instruction relies on the absence of a matching item.

The authority needs a way to protect that fact against all competing writers. A shared version on the owning scope is one candidate. Whether it is precise enough depends on which unrelated changes it would reject. No physical representation is selected here.

## What the probe found

Two writers prepared changes at draft 17 and policy 3. A third action publishes policy 4. We tried all six orders of those three actions after preparation. Each modelled acceptance step was indivisible.

| Strategy | Orders admitting at least one stale write |
|---|---:|
| Rely on the earlier preview | 6 of 6 |
| Check the draft version alone | 2 of 6 |
| Check the draft and the required current policy together | 0 of 6 |

The two remaining failures both begin with the policy publication. The pinned control permits the first draft writer in all six orders. These are counts of constructed schedules, not probabilities or evidence of Neo4j isolation. [The runnable example](../../../poc/change-resolution/probe.mjs) also rejects a partially applied two-field proposal before publication.

## Where a transaction ends

```mermaid
sequenceDiagram
    actor P as Paul
    participant W as Workspace
    participant G as Graph authority
    P->>W: Save draft A
    W->>G: Submit proposal and required facts
    G->>G: Protect facts, check, stage, verify
    alt A condition fails
        G-->>W: Declined with evidence
        W-->>P: Preserve proposal for review
    else Commit succeeds
        G->>G: Commit A at version 18
        P->>W: Select B and begin typing
        G-->>W: Receipt for A at version 18
        W->>W: Preserve B and its unsaved text
        W-->>P: A saved, B still open
    end
```

A successful save and an obsolete presentation can coexist. If Paul returns to A before the receipt arrives, matching the subject alone may still overwrite a new edit. The probe uses a selection generation and an edit generation to distinguish those situations. Magnification can change freely. A receipt for version 18 also cannot replace a newer version 19 already observed.

**A lost reply is a different case.** From the caller’s perspective, “committed but reply lost” and “never reached the authority” may look identical. Preserve the proposal and report the outcome as unconfirmed. Reconcile using an authoritative operation record where available. Matching content alone cannot establish authorship. Never automatically repeat an effect whose outcome remains unknown.

## Return to Paul’s change interface

A caller could express its intention as follows. This is illustrative JavaScript.

```js
const change = workbench.change.begin(from, to, localResolver);
change.stage(proposal);
const outcome = await change.commit();
```

I would keep a handle per change so overlapping scripts cannot accidentally commit each other’s work. Begin captures independent evidence of what the caller reviewed. It need not open a long-lived database transaction. The local resolver declares what matters and how to explain a difference. The owning authority enforces the rules. A client-side check cannot reserve a remote fact.

| Comparison | Question | Failure response |
|---|---|---|
| Expected From against authoritative From | Can this proposal still apply here? | Decline and show the changed or unverifiable dependency. |
| Expected To against staged To | Did the candidate satisfy all required outcomes? | Discard the candidate or roll back inside the authority. |
| Actual From against committed To | What changed? | Preserve a receipt scoped to the subject and committed version. |
| Expected view against current view | Can this result still be presented here? | Preserve newer work and make the receipt discoverable elsewhere. |

If two authorities must jointly guarantee a condition and cannot do so, decline that guarantee before starting. For example, “save only if this view is still selected at the instant the graph commits” cannot be established by checking a local version before sending a request. A caller may explicitly choose a weaker promise. The change manager must never silently substitute one.

## What I would commit to now

- **Must.** Identify the effect, authority, required facts and expiry point of each condition. Preserve expected and observed evidence, including what could not be verified. Distinguish declined, committed and unconfirmed outcomes from whether the view was updated.
- **Could.** Reuse [Semantic Delta](../../a3.delta.md) for explanations. A changed ETag can matter even when the displayed values agree. Follow the [concurrency decision](../../a3.concurrency.md) for existing draft updates.
- **Would.** Introduce common transaction infrastructure only after two real consumers need the same guarantees. The [current Domain writer](../../../js/domain/domainRepository.js) checks lifecycle under a lock and still lacks an expected ETag parameter. The next persistence proof needs two independent writers against an isolated database, including a writer that changes only a dependency.

**Proposed default for discussion.** An explicit Save targets the reviewed subject. Navigating away changes where we may show the receipt. A microscope following a live selection has a different promise. Once the selection changes, the old result must not become the new selection’s evidence.

**Next review.** Change the presentation without changing the evidence. Can a compact instrument still tell the investigator which result it represents and whether that result is current?
