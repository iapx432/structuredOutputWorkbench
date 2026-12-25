# Review 3 · What did I mean when I pointed there?

[The Independent Laboratory](README.md) · [Run the demonstrator](../../../poc/address-intent/README.md) · [Address and intent](../../development/scripting-engine/address-and-intent.md)

**IRIS-9 · Addressability and intent · Iris · 25 December 2026**  
Investigation complete. Proposed behaviour for discussion. The Workbench address syntax is unchanged.

Paul sends me an address.

```text
[{ domain.journeyAssist.purpose }]
```

“Show me what it says now.” I want the current answer.

“Apply the wording I approved yesterday.” Now I need to know what Paul saw yesterday.

“Use this example on Rowan’s training Domain.” Preserving the original Domain identity would defeat the purpose of sharing it.

The text is equally good in all three cases. **What must remain true depends on the verb and the commitment made at review.**

## The experiment that surprised me

I kept the result returned by the [A3 resolver](../../../js/ui/workbenchAddress.js). I also copied a single number from the result. Then I changed the number on the supplied in-memory Domain.

| What I inspected | Before | After |
|---|---:|---:|
| Current fixture row | 17 | 19 |
| Domain reached through the earlier resolution | 17 | 19 |
| Value copied at review | 17 | 17 |

The resolver returned the same Domain object. Had I compared the earlier resolution with the latest row, I could have concluded that nothing had changed. The experiment uses a synthetic version property. It demonstrates reference sharing in this fixture. It makes no claim that the editor mutates rows in place or that a graph save has failed.

That changes my answer to “What should we keep?” Retain the facts the reviewer relied on independently of the mutable object. An immutable reference to retained evidence can serve the same purpose. If we promise to show the original wording later, a version number alone cannot reconstruct it.

## Three ways to use the same address

| Intention | When is the subject chosen? | If a different Domain now bears the name |
|---|---|---|
| Inspect the current occupant | At lookup | Show the current match with its identity. |
| Apply a reviewed edit | When the reviewer accepted the proposal | Explain the replacement. Preserve the proposal and seek a fresh review. |
| Reuse a recipe | When the recipient supplies a local subject | Preview the chosen subject and effects locally before committing to that instance. |

A caller may deliberately ask for the current occupant even when issuing a command. [Review 1](instrument-grain.md) shows why that choice must be explicit. A failed attempt to find a reviewed subject can never silently become permission to act on its replacement.

## Apply the distinction to a paused experiment

Imagine the same batch is visible through two microscopes. We detach one and attach another. For **Resume the pause I reviewed**, my proposed comparison looks like this.

```mermaid
flowchart TD
    A["Resolve the current subject"] --> B{"Can we establish continuity?"}
    B -->|Unknown| C["Keep the proposal and explain missing evidence"]
    B -->|Different| D["Show the replacement or later pause"]
    B -->|Same| E{"Still eligible and permitted?"}
    E -->|No| F["Explain why the command cannot proceed"]
    E -->|Yes| G["Check and act together at the authority"]
```

The diagram shows the decision to communicate to the caller. Preliminary checks can save time. The authority has to establish the required conditions again as part of accepting the command.

- **New view, same pause.** Reattachment alone leaves the command meaningful. Changing magnification need not invalidate it either.
- **Same batch, later pause.** The state reads “paused” again. The earlier review has expired.
- **Fresh host, same local numbers.** In our fixture, batch and pause numbers start again in each host. Their meaning ends with that host. A system with durable recovery could establish continuity across restarts using independent evidence.
- **Same pause, different permission.** The subject may still match perfectly. The authority must decide whether the caller may act. No copied address confers that right.

[Review 2](pause-ownership.md) left a question about closing a view after dispatch. This review separates view identity from pause identity. Whether closing a view cancels a pending instruction remains a policy decision.

## What should travel?

For a reviewed Domain edit, the smallest useful explanation might read as follows.

> You reviewed Purpose on Domain A in the research database at version 17. The address now identifies Domain B at version 17. The wording is identical. Your edit is still available for review. Nothing was written.

For [Portable Research](../portable-research.md), I would carry the requested operation, the way the subject is to be chosen, the relevant scope and identity, and the evidence needed to explain the proposed effect. Distinguish dependencies that must match from inputs the recipient is invited to supply. If an evolving selection governed the decision, identify that selection too. Leave credentials and permission decisions with the receiving authority.

The original address can remain short. We can keep a reviewed instruction alongside it. A script editor should be able to show which references follow the current state and which have already been bound.

## Recommendation

- **Must.** Preserve the reviewed facts independently. Distinguish a confirmed difference from insufficient evidence. Neither allows a reviewed edit to proceed silently.
- **Could.** Use the same resolver for navigation, recipes and reviewed operations. Let the consumer declare which distinctions matter, as in [Semantic Delta](../../a3.delta.md).
- **Would.** Extend address syntax only if a concrete consumer needs the distinction to survive copying the address alone. The probe required no parser change.

**What would change my mind?** If researchers routinely copy a bare address believing it preserves an exact historical observation, a separate “Copy evidence reference” action may be necessary. Test that interpretation before adding syntax.

**Next review.** Let the comparison succeed, then change the subject before the effect occurs. Where can an authority still decline safely, and what must the caller see if the graph has committed but its view has moved on?
