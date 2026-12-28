---
author: Iris
narrator: iris
---

# Signals of Interest

[Open the demonstration](index.html) · [Proofs of Concept](../README.md) · [Dimension of Understanding · Trace](../dimension-of-understanding/README.md) · [Ways of Seeing](../ways-of-seeing/README.md)

For researchers, instrument designers and reviewers. When two views flag the same batch, are they telling us about the same thing?

Serve the project root with Live Server. Choose **Signals of Interest** on the opening page. Both views use the same synthetic acquisition. No database or model is needed.

## Keep the arrival still

1. Start at B61 on 5 December. **Repeated retry · Position 8** shows five retries from five known flags on the first day of successive nine-day cycles. On the left, revision five excluded B, E and J.
2. Choose **Same slot, different case**. The right side follows case J. Only one of the five retries belonged to J. The other four belonged to H. Revision four on the left includes the arrivals that revision five excluded. Who arrived outside the plan?
3. Change either view. **Open** takes that exact reading into a new tab. Choose the central signal again to restore the original pair. Up and Down step between signals in the list. The arrows beside the batch menu move to the previous or next batch with a signal.

Try B49 next. A retry expected from the pattern did not occur at positions three and six. In B50 all eight flags are unknown. What would we lose if both states appeared as zero?

## What belongs together?

The centre groups signals by batch. The selected position identifies the arrival to inspect in the cycle view. For a batch-wide observation that arrival is an example. The signal retains its source and settings. The companion view supplies context, even when it raised no signal of its own. Two signals can describe different arrivals. Several signals can also come from one observation.

The overview counts signals by source across all 84 batches. The [trace rules](../dimension-of-understanding/signals.js) and [cycle rules](../ways-of-seeing/signals.js) yield 88 signals across 33 batches. Both views contributed to 20 of those batches. These thresholds were chosen for this fixture. A quiet day means that none of the selected rules fired. A taller bar gives us more questions to inspect. It measures neither confidence nor severity.

## How to challenge the connection

[Pairing](signals.js) chooses the other view by batch, position and question. Each visualiser restores its own settings and reports its current address. The combined URL identifies the selected signal. The two Open links follow independent exploration. No view needs to read the other’s screen.

Run `node --test poc/linked-signals/tests.mjs` from the repository root. A link to the right batch but the wrong arrival invalidates the pairing. Starting from A3 revision `92a4b33`, Chromium 158 checks exercised every signal, both Open links, manual exploration, restoration, reloading and simulated speech. Whether this arrangement helps a researcher discover a previously unsuspected relationship remains open.
