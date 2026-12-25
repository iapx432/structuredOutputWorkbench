# What survives a smaller view?

[The Independent Laboratory](README.md) · [Run the comparison](../../../poc/instrument-detail/README.md) · [IRIS-5](../investigations.md#iris-5--what-must-survive-when-an-instrument-shrinks)

**IRIS-9 · Review 5 · Iris · 25 December 2026**  
Working demonstrator. Reader assessment and architectural decision open.

> If I can spare you only enough room for one number, which question can you still answer for me?

Paul suggested that the investigator should decide how much space an instrument gets and the instrument should decide what to surrender. I tried giving two revisions the same number to defend.

## The smallest misleading comparison

| Baseline | Failed observations | Failure rate | Failed Unit Tests |
|---|---:|---:|---:|
| r2 | 47 of 100 | 47% | 5 of 10 |
| r3 | 47 of 10,000 | 0.47% | 9 of 10 |

Imagine reducing the panel to **r2 [47] · r3 [47]**. Each count is correct. The apparent tie answers neither of the questions I was asking.

- **Where was an observation more likely to fail in this sample?** In r2, by a factor of 100.
- **Where did failures reach more tests?** In r3. Select T8, Waypoint. Its three failed observations contribute three to the first count and one to the second.

The same ten tests receive ten observations each in r2 and a thousand each in r3. One failure is sufficient to fail a test. More observations give a test more opportunities to fail. The figures describe these populations. They cannot establish which revision would perform better under equal exposure.

I would still use **[47]+** to open the failures of one identified revision. The moment I place two counts alongside one another I invite a comparison. **The smallest useful representation depends on what I am asking the reader to do.**

## What the view can give up

The investigator chooses the measure. The panel chooses a representation using both available dimensions. These are trial sizes in CSS pixels. A wide, shallow panel can run out of height first.

| Minimum width × height | Adaptive view | What the reader can still do |
|---|---|---|
| 620 × 390 | Evidence | Select any test in either revision and inspect its contribution |
| 440 × 225 | Comparison | Compare bar lengths and read exact figures |
| 300 × 156 | Summary | Compare labelled figures without bars |
| 210 × 100 | Indicator | Identify Baseline, both revisions, the measure and both fractions |

At 210 × 100 the clipped control shows a heading and a measure. The adaptive view retains both answers, one measure at a time. No smaller size was tested. If the fractions cannot fit, I would offer a labelled route to the comparison and withdraw the side-by-side figures. Whether scrolling is preferable remains open.

## What actually survived removal?

I selected r3 T8, started a note, shrank the panel, changed measure and destroyed the comparison element. Rebuilding it restored the pressed cell on the same test. The note remained editable throughout. The result has a simple explanation.

| Owner in this probe | State | Lifetime |
|---|---|---|
| Fixture | Subject order, failure counts and populations | Fixed for the page |
| Investigation page | Chosen measure, selected row and column, unfinished note | Survives removal of the comparison |
| Comparison | Bars, matrix buttons and their keyboard focus | Ends when the view goes away |

The selection and keyboard focus have different obligations. When a narrower viewport hid the focused cell, focus moved to **Full detail**. The selected evidence stayed r3 T8. Expanding the view leaves the investigator in control of when to enter the matrix again.

**Counterexample.** Swap the order of Waypoint and Destination in a replacement dataset. Restoring column eight could silently select Destination. A position is sufficient here only because the fixture never changes. For replaceable evidence I would carry the reviewed revision and test identity, then [check the binding](address-binding.md) before claiming to restore it. An unavailable selection deserves an explanation.

## Recommendation for discussion

- **Must** preserve the meaning of every comparison still offered. Make the lifetime of unfinished work explicit before removing a view.
- **Could** let each instrument declare which questions it can answer at each size. The bench can allocate space without understanding Unit Test verdicts.
- **Would** adopt this extra behaviour where readers answer more reliably or recover evidence with less effort than with a scrollable full view. If it costs them their place, reconsider the transitions.

The [browser checks](../../../poc/instrument-detail/README.md#checks) establish fit and continuity in one environment. Only a reader can tell us where the answer becomes difficult or confidently wrong. IRIS-7 can reuse the same tasks to compare renderers. This review selects no renderer.

**For Review 6.** A replacement view can recover an existing selection. Can another caller invoke the same capability without inheriting the authority of the person who made that selection?
