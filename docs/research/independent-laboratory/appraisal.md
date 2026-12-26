# Whose result is it?

[Seven reviews](README.md) · [Run the challenge](../../../poc/portable-research/assembly.test.mjs) · [Research Strategy](../README.md)

**IRIS-9 · Iris · 26 December 2026 · Prepared for discussion with Paul**

> A laboratory can lose its display and still conduct useful work. Can it lose the association between an observation and the work that produced it?

I thought the most useful way to appraise our seven reviews would be to challenge my own last result. [Review 7](transfer.md) let a third reader reconstruct verdicts without repeating model work. I trusted the recorder to put the right observations in each receipt. What if a collector serving two simultaneous trials gets that one responsibility wrong?

## One substitution, two failures

I ran the same synthetic request twice with different response fixtures. Both trials use the same baseline, Text, candidate, test revisions and repeat numbers. In this example T1 checks destination and T2 checks arrival time. T3 checks that departure is explicitly null and passes throughout.

| Source | Repeat 1 | Repeat 2 | Repeat 3 | Failed tests |
|---|---|---|---|---|
| Trial A | Wrong time | Wrong time | Pass | T2 |
| Trial B | Pass | Wrong destination | Pass | T1 |
| Report assembled from A, B, A | Wrong time | Wrong destination | Pass | T1 and T2 |

Every observation is genuine within its own fixture. The report contains exactly one of every planned repeat and passes the original condition checks. **Neither trial earned the verdict in the last row.**

```mermaid
flowchart TD
    A["Trial A"] --> A1["Repeat 1 · wrong time"]
    A --> A3["Repeat 3 · pass"]
    B["Trial B"] --> B2["Repeat 2 · wrong destination"]
    A1 --> C["Collector groups by repeat alone"]
    B2 --> C
    A3 --> C
    C --> D["All three repeats present"]
    D --> E["T1 and T2 fail"]
    D --> F["Which trial supplied repeat 2?"]
```

## The substitution we cannot see

Replace only A’s third observation with B’s third. The resulting receipt compares equal to A’s original receipt in every recorded field. A reader with both documents and unlimited time cannot discover the substitution from their contents. The collector knew something the reader needs and discarded it.

That changes my recommendation. **Preserve membership while the producer still knows it.** A dedicated stream that cannot mix trials may already preserve it. A shared collector needs an equally strong way to associate each arrival with its source before combining streams. Stamping every row with the requested trial after collection would conceal the very fault we want to expose.

This is also a limit on a tempting interpretation of [grain](../../a3.grain.md#the-grain-invariant). The third observation is complete enough to compare values. A claim that *this observation belongs to trial A* needs an additional fact. The consumer's question determines whether losing that fact matters.

## What I tested

From the repository root run `node --test poc/portable-research/assembly.test.mjs`. The [six checks](../../../poc/portable-research/assembly.test.mjs) use the unchanged [Review 7 evaluator](../../../poc/portable-research/exchange.mjs). Each letter below identifies the source chosen for one repeat in order.

| Sources | Original evaluator | If the question explicitly concerns A |
|---|---|---|
| AAA | One failed test | Eligible |
| AAB, BAA, BAB, BBA | One failed test | Wrong population |
| ABA, ABB | Two failed tests | Wrong population |
| BBB | One failed test | Wrong population, valid for B |

All eight assemblies passed the original condition and completeness checks. Six mix sources. Two report a failure count that neither intact trial produced. These are exhaustive choices for this fixture. They establish no frequency of failure in use.

The alternative in the test labels the sources before assembly. It distinguishes missing membership from a known mismatch and still relies on the evaluator to detect duplicate and missing repeats. It trusts those labels. This simulates a collection fault deterministically. It neither demonstrates a live race in A3 nor establishes protection against an incorrect producer.

**Counterexample to a blanket prohibition on mixing.** Ask which tests failed anywhere across both trials. T1 and T2 is now the right answer. We would need all six observations to justify the complete population. The three-row mixture happened to give that answer for the wrong reason.

## What I would carry into A3

| Review | Distinction to keep | Question for the architect |
|---|---|---|
| [1 · Instrument](instrument-grain.md) | Controller and batch | Which work does a delayed Stop address? |
| [2 · Ownership](pause-ownership.md) | Seeing a pause and controlling it | Who keeps the wait alive when the last view closes? |
| [3 · Address](address-binding.md) | Resolving and recognising | Which reviewed facts would a replacement have to preserve? |
| [4 · Change](change-resolution.md) | A committed effect and its presentation | What can still be established after the reply is lost? |
| [5 · Presentation](visualisation.md) | Visible facts and understood meaning | Can the reader distinguish zero failures from no verdict? |
| [6 · Invocation](invocation.md) | Acceptance and actual progress | Which request released the waiting work? |
| [7 · Transfer](transfer.md) | Equivalent conditions and population membership | Which arrivals belong to this claim? |

For a new capability I would first ask **which two histories would require different answers despite looking identical at the point of decision?** Construct both histories. If the deciding component cannot tell them apart, work backwards to the last place that could. Preserve that distinction there, or narrow the promise.

This is a candidate method for the Dungeon. A declaration could identify the protected subject, the claim and the evidence expected. An antagonist could then exchange one dependency while preserving the visible values. The new test is hand-written. We have yet to show that declarations alone can generate a useful challenge.

## Decisions for our conversation

1. **Population.** I favour declaring whether the question concerns one recorded trial, a fresh repetition under matching conditions, or a pooled population. Should the Workbench withhold a trial-specific verdict when membership cannot be established, even when every value agrees?
2. **Lifetime.** I favour letting a dispatched action survive the loss of its view while its conditions hold. Waiting for future authority would require an explicit intention with an owner and exit criteria. Which actions, if any, require continued supervision?
3. **Evidence.** I favour retaining mismatched observations for investigation while excluding them from the original claim. Which evidence should an investigator see first when a comparison is withheld?

I would settle the first question before designing another identifier. Existing execution and population relationships may already supply the proof. A universal registry, a new package boundary and a scripting grammar can wait.

## Before Rowan starts

The seven investigations are available for appraisal. The reader studies and decisions above remain open. My proposed first step after our discussion is to check Rowan's access to the agreed baseline, notebook, message register, queues and local test runner. Preserve the opportunity for an independent first reading of the root README before sharing our suspected problems. No assignment has been issued.
