# 1 · Review changes after a Taxonomy draft save conflict

[Development backlog](backlog.md) · IRIS-2 · Design resolved 24 December 2026 · **Delivery backlogged**

**Decision.** Reject a stale write atomically using the draft’s integer ETag. Preserve the developer’s proposal. Once the current draft is available, show the extent of the changes and let the developer expand from counts to named objects to individual differences. The developer decides which differences matter before choosing whether to retain, revise or abandon the proposal.

## Why a third Term can matter

The [Taxonomy specification](../model/taxonomy/taxonomy.application.object.md) gives each Term its own meaning. A synonym assignment connects two complete Terms. Its endpoints identify what the developer is changing. The evidence that influenced that choice can extend beyond both endpoints.

Imagine a developer in window A reads “We strolled to the station.” They might have gone straight to *stroll*. Or they might have compared *stroll* with *amble* and rejected *amble* because its definition excluded a destination. The developer in window B has just removed that exclusion. The same original draft, local proposal and refreshed draft support both stories. Only in the second did B change a reason for their choice.

That rules out one tempting message — *Your change is unaffected*. Even a perfect comparison of the two endpoints cannot justify it. We can say exactly what changed and put the other changed Term within reach. This requires no record of the developer’s reading history.

## When does the question arise?

Both windows edit Taxonomy draft `r1`. Times are illustrative. The scenario assumes no live notification.

```mermaid
gantt
    title IRIS-2 · Two windows editing Taxonomy draft r1
    dateFormat HH:mm
    axisFormat %H:%M
    tickInterval 2minute
    todayMarker off

    section Window A
    Read 17 and compare Terms       :a1, 09:00, 3m
    Propose walk to stroll          :a2, 09:03, 4m
    Save with 17                    :milestone, a3, 09:07, 0m

    section Window B
    Read 17 and edit amble          :b1, 09:01, 4m
    Save succeeds                   :milestone, b2, 09:05, 0m

    section Draft r1
    ETag 17                         :d1, 09:00, 5m
    ETag 18                         :d2, 09:05, 9m
    Reject stale save               :crit, milestone, d3, 09:07, 0m

    section Review in A
    Keep proposal and read 18       :r1, 09:07, 2m
    What must A see?                :crit, milestone, q2, 09:09, 0m
    Reconsider the link             :r2, 09:09, 5m
```

- **09:00–09:05 · Two decisions overlap.** A rules out *amble* because its definition excludes a destination and proposes *walk* → *stroll*. B independently removes that exclusion from *amble* and saves at 09:05. A is still working from 17.
- **09:07 · The conflict is detected.** A submits 17 against 18. The service rejects the write. A keeps the unsaved proposal and retrieves 18 separately. Neither endpoint of the proposed link has changed.
- **09:09 · The developer must decide.** A can now compare the drafts. Before asking A to keep, revise or abandon the proposal, what should the editor reveal about *amble*?

## What should A see?

**Resolved question 1 · When to reconsider.** A stale save triggers review. Show any changes to the proposed endpoints prominently and keep the wider draft changes accessible even when both endpoints are unchanged.

**Resolved question 2 · How much to reveal.** A name can prompt recognition. The developer must also be able to inspect both sides of the change in place. Start with counts, then expand only as far as the developer chooses. For example, in a draft with 3,000 Terms the review might look like this.

- **[47] + Terms changed** · **0 of 2 proposed endpoints changed**
  - **[1] + amble** · definition
    - **Original** — Walk leisurely **without a destination**.
    - **Current** — Walk leisurely.
  - **[2] + depart** · two differences available
  - 45 more changed Terms
- **[3] + Synonym assignments changed**

The example shows one expanded path. The first count measures distinct Terms. The count beside a Term measures differences within it. Endpoint counts describe a subset, so never add them to the total. In the small timeline example only *amble* changed. The larger counts illustrate the same interaction at scale.

Use [Semantic Delta](../a3.delta.md) to compare the original acquisition with the latest committed draft. Keep A’s proposed change distinguishable from B’s committed changes. Match by identity where continuity matters and show the old and new values together. The exact wording and layout above are illustrative.

## Four independent checks

**Starting point.** Both windows read draft `r1` at ETag 17. It contains *walk*, *stroll* and *amble*. A proposes one assignment from *walk* to *stroll*. B saves first. Under the [concurrency contract](../a3.concurrency.md), A’s save fails in every case below. A retains its work and acquires the complete current draft separately. Each row starts again at 17.

| What B saved | What A can establish on refresh | What the review must make available |
|---|---|---|
| Narrowed *stroll* to exclude a destination | The target ID survived. Its definition changed. | Show “walk at a leisurely pace” beside “walk for pleasure, without a destination”. Would A still use it for a journey to the station? |
| Changed only *amble* | Both endpoints match the originals. | “Neither linked Term changed. One other Term changed — amble.” Expand to inspect both definitions. |
| Removed *stroll* and created a new Term with the same spelling | The original target ID is absent. | Keep my proposal visible. Require a fresh choice before linking to a replacement. |
| Changed *stroll*, then restored the original wording in a second save | The visible definitions match again at 19. | “The draft was saved again. Both definitions match your original copy.” The ETag alone cannot say which fields changed along the way. |

## Evidence required for delivery

**A check for the first prototype.** Give the two developers the two reasons for choosing *stroll* described above, then show each the same second-row review. Can the first resume without reading the whole draft? Can the second discover the change to *amble* before accepting the link? Ask each to explain what they think the editor checked. If either believes it verified the suitability of the synonym, the wording failed.

**A check for the save.** In the second row, suppose only B has committed since 17. If A explicitly keeps the proposal, form a candidate from B’s complete draft at 18 plus A’s assignment. Verify that B’s new wording survives and that the candidate contains the intended link once. If another save wins before A submits, reject 18 again and retain the work. Merely replacing 17 with 18 on A’s old payload would erase B’s edit.

**A check at scale.** Verify the collapsed counts against a known fixture. Expand the changed Terms, then *amble*. The review must reveal the removed phrase without opening another editor or losing the proposal. Check that abandoning the proposal leaves B’s draft untouched.

Record the persistence checks alongside the [graph boundary tests](../a3.graph-boundary-tests.md). These are proposed checks. No implementation or passing test is claimed.

## History

[PR #6](https://github.com/iapx432/structuredOutputWorkbench/pull/6) explored the four cases. [PR #7](https://github.com/iapx432/structuredOutputWorkbench/pull/7) placed the question on the timeline. The review with Paul settled the two questions above and moved the work into the backlog.
