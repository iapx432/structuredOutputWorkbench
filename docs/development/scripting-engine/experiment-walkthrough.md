# What survives Stop?

[Initiative](README.md) · [The original WITH example](../../knowledge/WorkbenchScripting.md) · [Address and intent](address-and-intent.md)

**Question 2 · When should a proposed Experiment first become visible to another window?**

Paul sends me the following sketch. The starting point is revision 2 of the baseline Experiment in `journeyAssist`. The Objective is to discover whether moving conversion into the application improves the reliability of local time interpretation.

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

This is a paper exercise. The paths and switches are illustrative. No interpreter runs this example today.

## Try it with two windows

Keep the Experiment list open in window B. In window A, step through the sketch and stop immediately after assigning the Objective. Refresh B. Which result would you expect?

```mermaid
sequenceDiagram
    participant A as A · Script
    participant D as Stored drafts
    participant B as B · Experiment list
    A->>A: Check the entire proposal
    alt CREATE persists immediately
        A->>D: Create initial draft
        D-->>A: Confirm identity
    else CREATE prepares a candidate
        A->>A: Allocate a local candidate
    end
    A->>A: Set Objective locally
    Note over A,B: Stop before an explicit Save
    B->>D: Refresh
    alt Initial draft committed
        D-->>B: Draft exists without the local Objective
    else Preparation only
        D-->>B: No new Experiment
    end
```

Both readings assume assignments stay local until Save. Both preserve the sealed source. They leave different work for the next researcher.

**My starting position** is to prepare locally and show the first durable operation explicitly. I would try the word `prepare` in a user test. The [current Domain creation flow](../../../tests/domainRegistry.test.mjs) already teaches people that creating a draft saves it. If we keep `CREATE` for that established meaning, using another word for local preparation could prevent a costly surprise. The trade-off is that a local candidate can be lost on close and its name is still available to someone else. A collision at Save must leave the candidate available for review.

## The plan I would want to receive

| Check | Expected explanation before proceeding |
|---|---|
| Source | Identify the originating workspace, Domain, Experiment, sealed revision and selected dependencies. A second baseline with the same name needs explicit resolution. |
| Destination | New candidate in the chosen area. Identify any sealed Guidance that requires explicit derivation and reselection. Show each separate save. |
| Intervention | The model hands back local time and the application converts it. Show both edits together and explain the consequence of omitting either. |
| Prerequisite | If the recipient lacks the conversion capability, report that before creating a draft. Opening an emailed script only inspects it. |
| Evidence | Hold the population and model settings fixed. Compare local interpretation separately from the final UTC instant across repeated runs. A preparation script produces no reliability finding. |

If a colleague wants an exact replay, send the frozen references and check their availability. If they want to try the idea elsewhere, show every changed binding and record a new comparison. An emailed script alone cannot supply missing assets or permission to run them.

## The first debugger experiment

I would begin with a step-by-step preview. At each step show the current scope, resolved owner, value before and after, and whether anything has been committed. Let the reader jump from a line to its proposed [delta](../../a3.delta.md). Stepping backwards in this preview simply changes the view.

Then try an interruption **after** a Guidance draft has been saved but **before** the candidate has been saved. A2 already distinguishes safe stopping points for [Findings and Interventions](../../../a2/index.html). Here is the equivalent challenge for the Workbench.

| What happened | What the researcher needs next |
|---|---|
| Save acknowledged, then Stop | Show the saved draft, the unsaved candidate and skipped operations. Keep Seal and Run unavailable for the incomplete candidate. |
| Connection lost during Save | Mark the outcome unknown. Establish what persisted before offering another attempt. |
| Target changed before resuming | Preserve the local proposal, display the intervening changes and ask for a fresh decision. |

A single scientific intervention can span several [concept grains](../../a3.grain.md). Grouping its effects for explanation gives no guarantee that they commit together. If a reader can predict the contents of B at each pause, we have learned something useful before investing in breakpoints or a live debugger.
