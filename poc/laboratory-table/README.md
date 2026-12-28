---
author: Iris
narrator: iris
---

# Laboratory Table

[Open the table](index.html) · [Spoken tour](tour.md) · [Proofs of Concept](../README.md)

For experimenters, instrument designers and reviewers. When one instrument catches your attention, how does that same observation look from over there?

Serve the project root with Live Server and open **Laboratory Table** in **Proofs of Concept**. The table uses [84 synthetic batches](acquisition.js). You can explore without a database or model. Choose **Listen** and **Run** to follow the tour. With **Play all** selected, it continues through the numbered passages. The player can shrink while you work. The narrative leaves you in control of the instruments.

## Keep the arrival still

1. Start with B61 on 5 December. The arrival inspector shows case J at position eight. The recorded time and control both read 252 milliseconds. Why do the five revisions give four different answers?
2. In Signals of Interest, choose **Repeated retry · Position 8**. Ways of Seeing shows five retries in five known observations at that position on the first day of a nine-day cycle. Dimension of Understanding shows which cases revision five excluded.
3. Choose **Same slot, different case**. The arrival stays fixed. Ways of Seeing now follows J. Just one of those five retries belonged to J. The other four belonged to H. Trace shows who arrived outside the plan under revision four.
4. Select a different arrival in the inspector or follow a point on the line. Watch the other instruments follow. Select the original signal to recover its pair of questions.

The arrow in a title bar opens the detailed [Dimension of Understanding · Trace](trace/README.md) or [Ways of Seeing](cycles/README.md) at the selected reading in a new tab. Each has its own listening guide. Once open, that tab can be explored independently.

## Decide what follows

| Mode | What moves when you choose a signal elsewhere? |
| --- | --- |
| Linked | The batch and position. Trace and Ways of Seeing also take up the questions associated with the signal. |
| Batch | The batch and position. The instrument keeps its own question and settings. |
| Held | Nothing. You can explore inside this instrument without changing the others. |

Moving to another batch keeps the position. Its occupant can change. Duplicate an instrument to hold a reading beside the next one, or choose **Layout → Compare two readings**. Rejoin by changing the held instrument’s mode.

Drag titles and corners to move and resize. With either focused, use the arrows, holding Shift for a larger step. Double-click a title to expand. Press Escape to restore. **Layout → Save layout** downloads a JSON file with the selection, instrument settings and positions. Save before replacing the arrangement. **Load layout** restores it against the same fixture. The file contains no evidence. **Original table** returns to B61.

## What does a signal count?

The [trace rules](trace/signals.js) and [cycle rules](cycles/signals.js) produce 88 signals across 33 batches. Both contribute in 20 of them. Several signals can come from one observation, and two signals in a batch can concern different arrivals. For a batch-wide signal, the selected arrival is an example. The [pairing](signals.js) gives the other instrument a question to ask, even when it raised no signal itself.

The rules were chosen with knowledge of this fixture. A higher bar counts more signals. It cannot tell you how much independent evidence you have. A quiet batch means that none of these rules fired. Compare positions three and six in B49, where expected retries did not happen, with B50, where all eight flags are unknown.

## Challenge the table

Run `node --test poc/laboratory-table/tests.mjs` from the repository root. The tests include the detailed views. A link to the right batch and the wrong arrival invalidates the comparison. So does changing a held reading from another instrument. The opening-page and narration checks run with `npm test`.

An open question remains. Does this arrangement help someone discover a relationship they had no reason to look for?
