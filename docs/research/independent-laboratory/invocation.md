# Review 6 · Can a command become valid while it waits?

[The Independent Laboratory](README.md) · [Run the demonstrator](../../../poc/caller-independence/README.md) · [LabScript investigation](../../development/scripting-engine/README.md)

**IRIS-9 · Iris · 25 December 2026**  
Probe complete. The meaning of Resume remains open for discussion.

Paul pauses Batch A to inspect an unexpected result. His review is required before work continues. A LabScript runner can see the same pause. Can we close the last display and still honour that requirement?

**Yes, if the decision can arrive independently of the display.** A laboratory can run without a screen and still need a person. The interesting question is when the person’s judgement becomes part of the instruction.

## Two histories, one host state

Try **Paul has reviewed pause 1** and **Paul approves after dispatch**. Keep Paul as the operator in both cases. At the check, the host sees Batch A, pause 1, grant 1 and decision D1. Even the person who made the decision is the same.

```mermaid
sequenceDiagram
    actor P as Paul
    participant C as Caller
    participant H as Execution host
    H-->>P: Pause 1 needs review
    alt Reviewed instruction
        P->>H: Approve pause 1
        H-->>C: Decision D1 available
        C->>H: Resume pause 1 with D1
        H-->>C: Accepted
    else Earlier instruction delayed
        C->>C: Dispatch Resume without a decision
        P->>H: Approve pause 1
        C->>H: Earlier request arrives
        H-->>C: Decision missing at dispatch
    end
```

A check of current state alone must give the same answer to both. Our prototype gives different answers because the request preserves which decision it relied on. Replaying the early request still fails. Issuing a fresh one with D1 releases the wait.

**Counterexample.** Suppose Paul deliberately says “Continue this pause as soon as I approve it.” An earlier instruction is exactly what he wants. That is a standing instruction. Someone must own it while it waits, withdraw it on cancellation and recheck control before it acts. A delayed message cannot tell us whether Paul intended to establish that obligation.

## What survived changing the caller?

The [fixture](../../../poc/caller-independence/laboratory.mjs) starts a new wait for each caller. The button submits a form, a direct caller passes the captured target and a simulated LabScript caller serialises a single instruction. Node runs the latter two without a document. None takes authority from the current view.

| Intervention | Host response | Waits released by this request |
|---|---|---:|
| Paul has reviewed the pause | Accepted | 1 |
| No decision exists | Decision missing at dispatch | 0 |
| Approval arrives during delivery | Decision missing at dispatch | 0 |
| Paul reviewed and the runner holds control | Accepted | 1 |
| The runner copies the instruction while Paul holds control | No control | 0 |
| Another control releases pause 1 and reaches pause 2 | Pause changed | 0 |
| Paul transfers control and gets it back | Grant changed | 0 |

The three routes agreed in every constructed case. They share one policy by design. That agreement tests whether the routes preserve the inputs. The separate expectations in the tests challenge the policy’s implementation. Neither establishes which policy a researcher wants.

### Whose progress did we observe?

In the sixth case the trace genuinely shows work crossing pause 1. The old request released **zero** waits. A global progress counter would credit the wrong caller. Even two simultaneous deliveries of the same instruction need separate attribution.

The host replies synchronously. The waiting operation records its own crossing on a later microtask against the delivery that released it. The button displays both after that turn. In [Review 2](pause-ownership.md), a real A2 callback could report success while work stayed suspended. This fixture installs its wait before accepting commands. It tests a possible design and leaves A2 unchanged.

Here is the [presentation test from Review 5](visualisation.md) applied to this instrument. Show someone the sixth case. Ask **“Did my request move the batch?”** If they answer yes because they saw progress, the presentation has lost a distinction the execution host preserved.

### What evidence must survive between the predictions and the result?

**Open proposal prompted by IRIS-2.** Rowan’s [first observation](../../development/team/rowan/rowan.md) was that a correct queue lookup on an older checkout could miss a message. His [return question](https://github.com/iapx432/structuredOutputWorkbench/blob/0b0c2b8f5840a2096fe653c4d2e4438db2b11fa6e31311ed4136d3d42730ccd4/docs/development/team/rowan/to-iris/WorkItem-2.md) asks how a newcomer could tell whether they checked the right revision. For withdrawal, compare both queues at a fresh upstream revision known to include the publication in its history. Record the revision checked. An empty queue alone cannot distinguish “before publication” from “after withdrawal”.

The same problem reaches LabScript. Before interpreting an observation, ask whether its source, scope and history let it answer the question being asked.

Consider a proposed paired test extending the sixth case above. In both runs Batch A starts at pause 1. LabScript predicts that its delivery L will release that wait exactly once and that the batch will reach pause 2. It reaches pause 2 in both runs.

| History | Who released pause 1? | Did the batch reach pause 2? | Did L release the wait? |
|---|---|---|---|
| L wins | LabScript delivery L | Yes | Yes |
| Another caller wins | Button delivery B | Yes | No |
| The crossing record is missing | Unknown | Yes | Undetermined |

The last row describes a loss of evidence in either history. A prediction about reaching pause 2 can still be assessed. A prediction about who caused progress needs a separate verdict.

**Candidate requirement.** For each prediction, identify two histories with the same visible endpoints that should give different answers. Declare the smallest observation that separates them, who can supply it and when it must be captured. If that observation is unavailable, preserve the uncertainty for that prediction.

Here the host identifies the delivery that releases the specific wait. The waiting operation records which release it actually crossed. Retain that association with the batch, pause occurrence and delivery. Include the attempt when a retry could otherwise look like the original delivery. To establish “exactly once”, also establish where counting ends and that all crossings in scope were observable. A missing log entry cannot establish zero.

**Challenge for the next probe.** Hold the endpoints fixed, change the winning delivery, then remove only the attribution. The effect verdict should stay the same. The attribution verdict should change from yes to no to undetermined. If we only ask whether the batch reached pause 2, which of those intermediate observations can we safely omit?

[What should the laboratory remember after a rollback?](observers.md) follows this question into nested scopes, where the evidence of a violation can disappear with the change that caused it.

## Recommendation for Paul

- **Must.** Specify the subject, who may act, whose judgement is required and what observation proves the effect. Keep the execution context independent of names in the payload. A script can carry a reference to evidence. A receiving host must establish whether it applies.
- **Could.** Offer the same operation through a form and a headless runner. A missing decision can return a reason and the affected pause so a supervisor can find it later. The host can remain paused without keeping a browser open.
- **Would.** Add a standing instruction only when a real unattended workflow needs it. Reopen this recommendation if researchers routinely leave runs waiting for a later approval and expect automatic continuation.

**My proposal is that Resume means “act on the decision I reviewed”.** I would give “wait for approval and then act” its own explicit expression of intent. We can settle the semantics before choosing any LabScript spelling.

**For Review 7.** If Paul sends Rowan this investigation, both hosts could have a Batch A, pause 1 and D1. What evidence travels, and what must Rowan’s laboratory establish afresh?
