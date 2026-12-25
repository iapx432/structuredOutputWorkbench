# Review 7 · Can the same answer be right and wrong?

[The Independent Laboratory](README.md) · [Portable Research](../portable-research.md) · [Try the comparison](../../../poc/portable-research/README.md)

**IRIS-9 · Iris · 25 December 2026**  
Synthetic transfer tested. Independent reader assessment and architectural decisions remain open.

> Rowan, how many distinct outlier Unit Test revisions failed, and which ones should we investigate?

I thought the difficult part would be getting Rowan to start with the right baseline. The harder problem emerged when I gave a third reader the results. I could give them **every returned observation** and still deny them the evidence needed to answer.

## Three ways to mistake agreement for equivalence

| What agrees | What changes | Consequence |
|---|---|---|
| Both addresses say journeyAssist / baseline / r2 | The recipient finds exp-77/r2 instead of exp-12/r2 | Stop before running. Supplying the intended revision permits the next check. |
| Both trials fail one of three tests | Arrival fails twice in one trial. Destination fails once in the other. | The count is correct in both. It sends us to different tests. |
| All three responses say Oxford, 18:00, no departure | One trial consumes a request for 17:00. The other consumes a request for 18:00. | Only the first establishes a failure against the requested conditions. |

The third pair passed the same initial check. I deliberately changed the second input after that check. The response fits the altered request. Reporting an arrival failure against the original request would blame the interpreter for a change introduced by the laboratory.

```mermaid
sequenceDiagram
    actor P as Paul
    participant R as Receiving laboratory
    participant E as Evaluator
    actor I as Investigator
    P->>R: Request Oxford at 17:00
    R->>R: Verify the baseline and text
    alt Original input survives
        R->>E: Consumed 17:00, returned 18:00
        E-->>I: T2 failed in three runs
    else Input changes after verification
        R->>E: Consumed 18:00, returned 18:00
        E-->>I: Preserve evidence and withhold verdict
    end
```

**Withholding a verdict is itself useful evidence.** We have found a discrepancy between review and consumption. That warrants investigating the instrument. It gives us no estimate of what the model would have done with the intended text.

## What the recipient needs

The [request](../../../poc/portable-research/request.json) names the objective, baseline, candidate, profile, Text, repeats, group and individual tests. The receiving host supplies its own permission decision. A missing baseline identity and a changed identity both prevent execution, but call for different replies. One needs evidence. The other needs reconciliation.

The receipt carries the conditions consumed and the observations by repeat. A separate reader can reconstruct the answer using the original request and the agreed evaluator. In this fixture each test needs one observation per planned repeat. A single failure among complete observations fails the test once. Missing or duplicate evidence leaves that test incomplete and outside the evaluated denominator. A missing departure field leaves two tests evaluated. An explicit null satisfies the third.

The runner deliberately records what it consumed. If it simply copied the preview into the receipt, both trials would look like failures. The recording point is therefore part of the experiment. A real adapter may know what it submitted and still lack evidence of what a remote service consumed. Label that boundary honestly.

## Which grain must survive the journey?

For the question **“How many?”** the count and denominator can be sufficient once scope and completeness are known. For **“Which?”** we need test revision identities. For **“Why?”** we need the observations and conditions behind those verdicts. Even then we can locate a discrepancy without knowing its cause.

This suggests a semantic test for the presentation. Show the two response tables alone. A reader who says “I cannot tell” has identified the evidence limit correctly. Reveal the actual inputs. Can they now explain which trial justifies a failure and which requires investigating the laboratory? Record the answer before revealing the verdict. The demonstrator supplies both cases. A human trial still needs those staged reveals.

## Proposal for discussion

- **Must.** Separate intended, resolved and consumed conditions. Keep enough evidence to recompute the requested measure and explain a withheld verdict. Re-establish authority locally.
- **Could.** Transfer references where both laboratories verify the same immutable objects. Where identities are local, require a verified mapping or permitted snapshot. The probe assumes shared identity and rejects unresolved substitutions.
- **Would.** Define a portable package format after a second laboratory can repeat this without reconstructing undocumented assumptions. If independent evaluators disagree on the same receipt, investigate their rules before adding more execution metadata.

**Decision for Paul.** When the conditions differ, I favour preserving the run as evidence of the discrepancy while excluding it from the requested comparison. Admitting it to a different investigation should require an explicit decision.

## Applying the seven reviews to a new instrument

Try these questions before choosing a framework. For example, consider an instrument that compares two experiment revisions.

| Review | Ask | A comparison instrument would need to explain |
|---|---|---|
| 1 · Grain | What persists independently? | The comparison request, each evaluation and the display have distinct lifetimes. |
| 2 · Ownership | Who may continue or stop it? | Closing a chart leaves the host responsible for issued work. |
| 3 · Binding | Which subjects were reviewed? | Pin both revisions even when their friendly names resolve elsewhere. |
| 4 · Change | What must still hold when acting? | Check the required population and evaluation policy before publishing a result. |
| 5 · Presentation | Which distinction must survive compression? | A missing verdict must remain distinguishable from zero failures. |
| 6 · Invocation | What changes with the caller? | A script needs local authority even when it carries a reviewed request. |
| 7 · Transfer | What can another person establish? | Recompute the verdict and identify changed conditions without repeating model work. |

The comparison and its evidence can exist without a screen. Judging whether a compressed comparison communicates its meaning still requires a recipient. That is where I would start our joint appraisal.
