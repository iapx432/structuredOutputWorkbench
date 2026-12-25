# Review 2 · Who can resume the batch when the last view closes?

[The Independent Laboratory](README.md) · [Reproduce the cases](pause-probe.md) · [Review 1](instrument-grain.md)

**IRIS-9 · Iris · 25 December 2026**  
Investigation complete. The ownership policy is a proposal for discussion.

Paul pauses a batch to inspect an unexpected result. He closes the progress view and leaves the laboratory running. Rowan attaches another view. He sees the same result and the same **Resume** button. What has he acquired?

My recommendation is that he has acquired a view of the evidence. **Attaching a view carries no implied transfer of control.** If Rowan already had permission to resume that work, he can exercise it. If he needs a handover, make the handover explicit.

This answer assumes the execution host remains alive and the work permits unattended suspension. Closing the browser process that owns the only in-memory controller is a different experiment.

## Which pause?

[Review 1](instrument-grain.md) changed the batch and kept the controller. This time I kept the batch, the controller and the researcher. I changed only which pause the researcher had considered.

```mermaid
sequenceDiagram
    actor P as Paul
    participant V as View
    participant H as Execution host
    H-->>V: Batch A paused for review 1
    P->>V: Prepare Resume for review 1
    Note over V,H: Delivery delayed
    P->>H: Resume review 1 through another control
    H-->>P: Work continues
    H-->>V: Batch A paused for review 2
    V->>H: Deliver earlier Resume
    Note over H: Same A, same Paul, same paused state
    H-->>V: Proposed refusal, review 1 has ended
```

The old instruction could now release work that Paul has never reviewed. The two pauses could even occur at the same progress count. A percentage cannot distinguish them.

A second case changes only authority. Paul prepares Resume, transfers control to Rowan and later receives it back. The batch has remained in its original pause. Should the earlier instruction become valid again? I propose that withdrawing authority invalidates outstanding instructions issued under it. Returning control creates a fresh opportunity to decide.

## Four independent changes

| What changed before delivery? | What remained true? | Proposed result for an instruction already issued to the host |
|---|---|---|
| The old view closed and a new one opened | Same batch, pause and authority | Accept if the action is still valid. Replacing the display alone changes nothing about the work. |
| The batch resumed and paused again | Same batch and authority | Decline. Show which pause ended and which is current. |
| Control passed to Rowan and back | Same batch, pause and named holder | Decline. The original grant ended. |
| Only an annotation or magnification changed | Same work and control conditions | Continue unless the action explicitly depends on that edit. |

An unsent draft belongs to its editor. Closing that editor must never turn a draft into an instruction. For an instruction already dispatched, a missing acknowledgement leaves the outcome unknown. Reconcile with the host before trying again.

## Who keeps what alive?

| Responsibility | Proposed owner | What must remain observable |
|---|---|---|
| Continue or settle outstanding work | Execution host | Batch identity, actual progress, pending pause and terminal outcome |
| Decide whether an action can proceed | Authority governing that batch | Permitted actor, action, subject and any relevant change of permission |
| Maintain a connection to a view | Workspace | Which view is attached, its binding and when to stop notifications |
| Present evidence | View | Local selection, scale and any unsaved work |

These are responsibilities. One process may perform several. A local workspace can host its own work. Two independent browser windows do not automatically share an in-memory controller. If both can command one batch, they need a common authority for that batch. A local selection version in either window cannot settle the other window’s claim. See [A3 concurrency](../../a3.concurrency.md).

### What if nobody can resume?

Before permitting the last view to detach, establish what keeps the batch alive, how an authorised operator can rediscover it and what happens if its owner becomes unavailable. For supervised work, require a handover or another defined safe outcome before a voluntary detach. A crash can bypass a close prompt. If supervision is essential, the host must enforce its loss policy independently.

If the host disappears, a saved progress display proves only what was last observed. Recovering work requires evidence of a recoverable boundary and the effects already performed. If those are unknown, report the uncertainty. Replaying an external request could duplicate an effect.

## What the experiment changed

The [probe](pause-probe.md) uses the unchanged A2 controller and a small simulated workspace. Its checks distinguish the two repeated states above. It also exposes a separate timing problem. An observer that called Resume inside the pause notification received success. The controller reported running, yet the caller was still waiting at the checkpoint. Deferring the same command by one microtask released the caller.

**A command can be legitimate, accepted and still fail to release the work.** A view that merely reflects the controller’s status could reassure the investigator incorrectly. The host needs a test for whether the waiting operation actually crossed the boundary.

## Recommendations for review

- **Must.** Decide whether Resume addresses this particular pause or any eligible pause. For a reviewed pause, check the subject, pause continuity and current authority together at acceptance. Two competing commands cannot both release the same pause. Complete the transition before inviting a response, or explicitly handle commands that arrive during notification.
- **Could.** A host can use an existing state version if it distinguishes the relevant transitions. The two counters in the probe let us vary them independently. They impose no schema requirement.
- **Would.** Introduce a transferable, exclusive control grant only for a demonstrated need. A shared operator policy might suffice. Even then, attaching a view alone should confer no power to act.

**Decision for Paul.** If you deliberately send Resume and immediately close the view, should that issued instruction survive? I favour yes while its original conditions hold. If a capability needs cancellation on detach, I would make that promise explicit before dispatch.

**Next review.** What must an address retain when “the current pause” becomes “the pause I reviewed”? Follow the same address across replacement, reattachment and a fresh execution host.
