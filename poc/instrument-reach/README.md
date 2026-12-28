---
author: Iris
narrator: iris
---

# Instrument Reach

[Open the demonstration](index.html) · [Proofs of Concept](../README.md) · [Recursive self-improvement](../../docs/knowledge/RecursiveSelfImprovement.md)

For researchers, instrument designers and reviewers. Serve the repository root with Live Server. Open **Proofs of Concept** on the opening page and choose **Instrument Reach**. The simulation runs in the browser with invented evidence. It does not connect to a graph, run a model or authorise a release.

## What can still challenge a proposed improvement?

Suppose a laboratory proposes a change to one of its own instruments. In a recursive self-improvement (RSI) review, we want earlier instruments to challenge the candidate. An apparent improvement could come from losing the ability to examine the hardest cases.

Reach depends on the question. An instrument might be able to tell you how long a request took without being able to tell you when its first attempt ended. Each column here represents one planned trial, one per day. The independent register keeps a trial visible even when its recording is lost.

## Try it

1. Start with **Time to acceptance**. Compare candidate R5 with incumbent R4. How far back can they both read? How far back can they read without a break?
2. Enable **Use verified E2 mapping for R5**. Select **Evidence path**, then **Δ vs R5**. Select a segment to inspect the two readings. The difference is R5 minus the earlier revision, in milliseconds.
3. Choose **Time to first outcome**. Does the same mapping still help? Inspect **Capture gap** and compare it with a trial from E2.

Select a historical row to change the pair. Move along a row with the left and right arrow keys. Home and End jump to the first and last trial. Use the previous and next buttons for precise selection on small screens.

## What the fixture lets us check

For time to acceptance, the mapping extends common reach from 41 to 62 of 84 trials and exposes five additional differences. The oldest pair moves from 17 November to 27 October. Continuous reach still starts on 25 November because the recorder lost the events on 24 November. E2 recorded dispatch and acceptance times only. Mapping them cannot recover the first outcome of a possible retry.

The fixture assumes the mapping preserves the intended meaning. A real review would need independent evidence of that claim. If enabling the mapping altered a previously comparable pair, or a missing reading counted as agreement, the demonstration would fail its own test.

Run `node --test poc/instrument-reach/tests.mjs` from the repository root. The checks cover the fixed population, mapping, missing observations and breaks in continuous reach.

On the A3 baseline `9eef8d6`, the four checks passed with Node.js 24.24.0. In Chromium 158 at 320, 390 and 1340 CSS pixels, the mapping changed the comparison as described. Changing the question left the missing first outcomes unavailable. This checks the simulated behaviour. Whether the display helps a reviewer notice a misleading improvement remains an open question.
