# IRIS-5 · What survives a smaller view?

[Independent Laboratory](../../docs/research/independent-laboratory/README.md) · [Investigation](../../docs/research/investigations.md)

Serve the repository root with Live Server. Open [the page](index.html) at `/poc/instrument-detail/index.html`. It uses synthetic counts and needs no database, model or installation. Refreshing the page discards the note and selection.

## Try it before reading the results

1. Choose **Full detail**. Which revision has the higher observation failure rate? Give the two fractions that support your answer.
2. Reduce width, then restore it and reduce height. Compare **Adaptive** with **Clip** at the same dimensions. Clip deliberately crops an 820 × 430 view and disables matrix interaction while cropped.
3. Choose **Failed Unit Tests**. Which revision has more failing tests? Check by counting non-zero cells in each row. Repeat at **Compact**.
4. Return to **Full detail** and **Adaptive**. Select r3 T8 and begin a note. Choose **Compact**, **Detach view**, **Reattach view**, then **Full detail**. Check the selected cell, note and chosen measure. On a narrow screen scroll inside the bench.
5. Focus a cell with the keyboard and narrow the browser until the matrix disappears. Check where focus lands and whether you can recover the evidence.

For an independent reading, give the reviewer one question before showing the figures. Record their answer and confidence before revealing the other measure. Alternate the starting presentation across readers. After a reader has seen the full answer, ask them to locate the supporting figures to distinguish visibility from recall.

| Task | Presentation | Width × height | Answer and supporting figures | Confidence | First obstacle or recovery action |
|---|---|---|---|---|---|
| | | | | | |

## Checks

From the repository root run `node --test poc/instrument-detail/tests.mjs`. The four checks cover the two measures, population bounds, the Unit Test verdict rule and both sides of each layout threshold. They run separately from the A3 suite.

Tested against the Review 4 baseline (`610b4fa`) with Node.js 24.24.0 and headless Chromium 158 on Linux. The browser checks used a local HTTP server. To repeat the geometry check, cross these widths and heights for each measure in Adaptive at a viewport width of 1100 pixels.

- Widths in pixels — 210, 299, 300, 439, 440, 619, 620, 820, 960.
- Heights in pixels — 100, 155, 156, 224, 225, 389, 390, 430, 560.

The comparison element's scroll dimensions stayed within its client dimensions in all 162 combinations. At a 375 pixel viewport, Full detail scrolled within the bench and the page stayed 375 pixels wide. The selected cell, measure and unfinished note survived reattachment. Focus moved to Full detail when narrowing hid a focused cell.

These checks do not measure comprehension, test other fonts or establish persistence after closing a window. [Read the findings and counterexample](../../docs/research/independent-laboratory/visualisation.md).
