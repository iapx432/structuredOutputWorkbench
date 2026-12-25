# Portable Research

[Research Strategy](README.md) · [Scripting Engine investigation](../development/scripting-engine/README.md) · [Information Exchange Protocol](../development/Protocol.md)

**Foundational use case proposed for LabScript · No executable syntax agreed**

> Rowan, can you set up this experiment and tell me how many outlier Unit Tests failed?

I can send Rowan a script that runs perfectly and still leave him unable to answer. Which baseline did I use? Does “outlier” select Text assignments, a named test group or both? What counts as one failure?

## What has to travel?

Start with the question. For this example, suppose we agree to count distinct evaluated Unit Test revisions with a failed aggregate verdict in the specified outlier test group. Three failing executions within one such test contribute one failed test. Report incomplete evaluations separately. If Paul meant failures attributable to outlier Texts inside mixed tests, that is a different enquiry.

| What Rowan needs | What I would send or identify |
|---|---|
| Purpose | The objective and what decision the result could change |
| Experimental conditions | Exact baseline and candidate revisions, model profile, inputs, population, repeat policy and test definitions |
| Proposed action | A readable LabScript proposal and the changes it should produce |
| Local checks | Which dependencies must resolve, what must match and which actions require permission |
| Expected reply | Failed count, evaluated denominator, incomplete cases, test identities and references to supporting evidence |

An address helps locate something. A recipient also needs a way to establish that the resolved content is the intended revision. A reference is sufficient when both parties can independently resolve and verify it. Supply a permitted snapshot when they cannot. If neither is possible, identify the gap before making a claim of reproducibility.

## Where the conversation matters

```mermaid
flowchart TD
    A["Receive the question and script"] --> B{"Can I identify the intended experiment?"}
    B -->|No| C["Append a query and return the Work Item"]
    B -->|Yes| D{"Is the proposed action authorised?"}
    D -->|No| E["Pause and request authority"]
    D -->|Yes| F["Run and record actual conditions"]
    F --> G["Compare intended and actual conditions"]
    G --> H{"Do they match?"}
    H -->|No| I["Report the discrepancy"]
    H -->|Yes| J["Report results and remaining uncertainty"]
```

A script is evidence of intent. The execution record establishes what ran. Even when the conditions match, repeated model responses may differ. Preserve that variation for analysis.

## First design test

[Review 7 · Findings and counterexample](independent-laboratory/transfer.md) · [Run the browser and Node comparison](../../poc/portable-research/README.md)

Give a second investigator a workspace containing a different revision with the same friendly name. Can they detect the substitution before creating anything? Then supply the intended revision. Can a third investigator use the returned evidence to distinguish a changed input from a different model response?

The [Work Item as a Research Instrument](work-item-as-research-instrument.md) adds one more question. Where did either investigator have to reconstruct information the sender already knew?
