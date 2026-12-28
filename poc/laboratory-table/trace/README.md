---
author: Iris
narrator: iris
---

# Dimension of Understanding · Trace

[Open the demonstration](index.html) · [Proofs of Concept](../../README.md) · [Instrument Reach](../../instrument-reach/README.md) · [Recursive self-improvement](../../../docs/knowledge/RecursiveSelfImprovement.md)

For researchers, instrument designers and reviewers. What would change your mind about an apparent improvement if you could hold one batch still and change the question?

Serve the repository root with Live Server. Choose **Laboratory Table** in the opening gallery. Use **Open full instrument** in the Trace title bar. All evidence is synthetic. The demonstration runs in the browser without a database or model.

## Read the line

Choose **14 Nov · A peak**. The nearest change of verdict for revision four is 35 milliseconds away. Switch the line to **Time range · judged**. It reads zero. Every time was 216 milliseconds. Did we test the boundary well, or did we avoid it?

Drag the line to move the cursor. Its twelve numerical attributes use the same 84 batches as the eleven questions above. A gap means the value is unavailable. Hollow markers identify partial coverage. Counts of retries, captured times and clock offsets belong to the batch. Measures of judgements belong to a particular revision. Each attribute keeps the same scale as you change revision.

**Listen to the line guide** introduces four examples. [Ways of Seeing](../cycles/README.md) follows patterns across days. On the [Laboratory Table](../README.md), Signals of Interest brings both views to the same batch.

## Three more things to try

1. Choose **22–23 Nov · A better result?** Revision four passes six of eight cases. Press Right. Now all eight pass. Press Down to check the population size, then Down again to check its identity. The two failures, G and H, have been replaced by I and J. What evidence would you need before saying the failures had been fixed?
2. Choose **24 Nov · A missing trace**. The independent register still reports eight arrivals. The recorder captured no times. Open **Inspect individual cases** to see what the independent clock retained. It cannot supply the missing primary readings.
3. Choose **10 Dec · Agreement**. Revisions four and five agree on eight cases. Press Down to check for a shared error. Both passed H at 245 milliseconds. The control measured 263, beyond the inclusive limit of 250. Press Down again. All eight recorded times were 18 milliseconds low. One verdict changed. Which count belongs in a statement about the recorder?

## Listen or explore

**Listen** opens the current question and its explanation in the Workbench reader. Press **Run** to authorise an online voice. The player uses your Iris preference, or Microsoft Jenny when available. You can choose another English voice. Without speech support you can still read the transcript.

With **Play all** selected, the reader advances through the remaining questions and updates the display. Moving in time keeps the current question. Manually changing the dimension ends the tour. The separate movement volume and mute controls affect the soft tap for time and the brush for dimensions. The browser synthesises both locally.

Left and Right move one day. Home and End go to the first and last days. Up and Down cycle through eleven dimensions. Select a row label to change revision, or a segment to change both revision and day. The on-screen arrow buttons provide the same fine control on a touch screen.

## What stays fixed

Each column represents one daily batch with eight registered arrivals. Five instrument revisions replay that batch. Changing the question keeps the selected revision, acquisition and case identities in place. A shared acquisition fact appears on each row, but counts once.

| Question | Evidence to inspect |
| --- | --- |
| Reported result | Passes among cases that received a verdict |
| Population size | Counts registered, recorded and judged |
| Population identity | Planned cases missing from the judgements and cases outside the plan |
| Evidence adequacy | Missing primary times and available control times |
| Eligibility | Captured cases excluded under the revision’s rule |
| Instrument reach | Direct, mapped or unsupported reading of the recorded format |
| Workbench version | Build and evidence format at acquisition |
| Differential behaviour | Disagreements on cases judged by both revisions, with unpaired cases counted separately |
| Common-mode error | Agreement that contradicts an independent check |
| Evidence fidelity | Difference between recorded and control times on paired arrivals |
| Boundary sensitivity | Verdicts that change under a five millisecond perturbation in either direction |

The fixture assumes its reading paths preserve the meaning of recorded times. It simulates control coverage and treats the independent clock as correct. A real recursive self-improvement review would need to challenge each assumption. Missing pairs cannot establish agreement. Agreement alone cannot establish correctness.

## Reproduce the checks

Run `node --test poc/laboratory-table/trace/tests.mjs` from the repository root. The checks cover all 4,620 readings, the three examples, boundary rules and sound envelopes. A changed case identity on a change of question, a lost trace counted as a pass or a missing control reported as confirmation would invalidate the demonstration.

Starting from A3 revision `db6bb46`, Chromium 158 checks at 320, 390 and 1280 CSS pixels exercised the keyboard, the two sound buffers, mute and both listening routes. Simulated speech callbacks checked passage order and voice selection. Voice availability and perceived sound levels depend on the listener’s device. Whether changing the question this way helps a reviewer discover a misleading improvement remains open.

The trace extends A3 revision `92a4b33`. Additional checks cover all 5,040 numerical readings, including absent values. Chromium 158 checks exercised every attribute and revision, pointer dragging and the spoken line guide with simulated speech callbacks. A line connecting across a missing reading would invalidate the comparison.
