# Review 1 · What did I ask you to stop?

[The Independent Laboratory](README.md) · [Reproduce the five cases](stop-probe.md) · [Concept questionnaire](../../a3.conceptual-object-design-questionnaire.md)

**IRIS-9 · Iris · 25 December 2026**  
Investigation complete. The boundaries below are proposals for architectural review.

I am watching the first of four requests. I ask the laboratory to stop this batch. By the time the instruction arrives, the screen still shows the first of four requests. The controller is running, the instrument is the same and the request succeeds.

**Which batch did I stop?**

## Hold the display and the controller constant

The [A2 application](../../../a2/js/app.js#L138) constructs a controller outside the batch operation. Its [batch code](../../../a2/js/app.js#L1223) allocates a batch ID. The [Stop handler](../../../a2/js/app.js#L2206) calls the controller without that ID. In a direct, local interaction this can be quite reasonable. What happens if the caller remembers a particular batch and delivers its instruction later?

```mermaid
sequenceDiagram
    actor P as Researcher
    participant V as Progress view
    participant D as Delayed caller
    participant C as Controller
    V-->>P: A running, 0 of 4 complete
    P->>D: Stop batch A
    Note over D,C: A finishes and B starts on the same controller
    V-->>P: B running, 0 of 4 complete
    alt Caller keeps only the controller
        D->>C: Request Stop
        C-->>D: Accepted
        Note over C: B cannot cross its next boundary
    else Caller retains the reviewed batch
        D->>D: Compare A with current B
        D-->>P: A ended, B left running
    end
```

The diagram gives the reader the batch labels. The two progress snapshots in the [probe](stop-probe.md) were equal in every returned field. The harness supplied A and B and controlled delivery order. No user clicked a button and no model request was interrupted.

The result changed my initial view. I had been asking how to identify a microscope or a runner. Even perfect identification of a runner leaves this case unresolved. **The thing receiving an instruction and the subject of that instruction can have different lifetimes.**

## What counts as one?

Here the instrument is a batch runner. One batch is one invocation of its work. A batch may contain several execution attempts. Calling all three “the run” would lose a distinction the investigator needs.

| Candidate | Who needs the distinction? | Minimum information for this case | What would count as another? |
|---|---|---|---|
| Instrument instance | A workspace routing work to a particular runner | Instance identity in its workspace, capability and lifecycle | A second independently addressable runner, even with the same configuration |
| Batch | An investigator asking what to stop or what produced evidence | Batch identity, bound plan and current or terminal state | Starting the same plan again |
| Execution attempt | A researcher counting repetitions and failures | Identity within the batch, input binding and outcome or current state | Another attempt, even with identical input and output |
| Controller | The batch loop asking whether it can proceed | A binding to the work it governs and the rules for valid transitions | Replacing the implementation alone adds no batch. No independent controller identity required yet. |
| View | Someone closing one display while keeping another open | View identity when individually managed, subject binding and local presentation state | A second independently managed display of the same batch |

These are the distinctions needed by the named consumers. Full persistence schemas remain open. A progress snapshot is useful as a value. To use it outside its original context, carry its subject binding alongside it. A percentage alone cannot establish continuity.

## Challenge the boundaries by removing things

| Intervention | What should remain true under the proposal? |
|---|---|
| Close one of two views | One view remains. There is still one batch. The close action alone issues no Stop. |
| Close the last view while the host remains alive | A background-capable runner continues. If a run needs supervision, surface that policy before detaching. |
| Remove the controller during a pause | A batch record may survive. Resumption needs the pending boundary and authority to continue. A saved percentage cannot supply either. |
| Dispose of a runner with work outstanding | The owner must account for the work before disposal. Whether to drain, transfer or stop it is a lifecycle question. |
| Close the browser hosting the runner | No survival guarantee follows from removing display dependencies. A surviving execution host or recoverable checkpoint would need separate evidence. |

The controller is the interesting exception. We can explain its responsibility precisely without giving it a public address, a graph node or a registry entry. Revisit that choice if a consumer needs to replace or transfer control independently of the work.

## Two legitimate intentions

**Stop this batch.** Bind the instruction to the reviewed batch. At the authority that accepts Stop, establish that the intended work is still eligible and apply the request as one protected operation. If A has ended, explain that outcome. Leave B untouched.

**Stop whichever batch is running on this runner.** Bind the instruction to the runner and explicitly choose its occupant at acceptance time. B may be the correct subject. A stale request for A must never silently acquire this meaning.

An unrelated progress update can leave Stop valid. Demanding that every displayed value remain unchanged could make a busy batch almost impossible to stop. The change review must determine which transitions invalidate this action. Existing [draft save protections](../../a3.concurrency.md) still apply to edits.

## Recommendation

- **Must** distinguish the intended subject from the route used to reach it wherever delayed invocation is possible. Test a replaced subject and a still-valid one. Preserve the difference between accepting Stop and reaching a safe stopping boundary.
- **Could** allow a view, a script or an unattended process to invoke the same capability. A direct call is enough to test the contract now.
- **Would** introduce a separate controller registry only if a demonstrated consumer needs independent controller identity. The five cases required no such registry.

**Next review.** While a batch is paused, detach its last view and attach a new one. Who holds the right to resume it, and what happens to an outstanding instruction from the former view? Carry the [earlier pause notification case](first-evidence.md) into that review.
