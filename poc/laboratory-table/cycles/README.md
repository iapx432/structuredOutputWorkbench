---
author: Iris
narrator: iris
---

# Ways of Seeing

[Open the demonstration](index.html) · [Proofs of Concept](../../README.md) · [Laboratory Table](../README.md)

For researchers, designers and reviewers. Does the rhythm follow the position in a batch or the identity of its occupant?

Serve the project root with Live Server. Choose **Laboratory Table** in the opening gallery. Use **Open full instrument** in the Ways of Seeing title bar. The strip shows arrivals in time order. The grid below groups days into cycles. Change the period to change which days appear in the same column.

1. With **Recorded retries**, choose seven days, then three. All 36 recorded retries line up on day one of the three-day cycle.
2. Choose nine days. Look at position eight on day one. The five highlighted batches include four appearances of H and one of J.
3. Switch to **Case**. The view follows J in B61. Select H on the same cycle day to see the other four. Open **What I noticed** or listen to the note and the eight examples from other fields.

## What would challenge this reading?

Change the order of cases in a fresh experiment. If the pattern follows identity, position alone is a poor explanation. This example uses a generator whose rules we know. The periods were chosen after seeing them. Finding a pattern here establishes nothing about real model behaviour.

The [shared synthetic arrivals](../acquisition.js) also drive [Dimension of Understanding](../trace/README.md). Only B43 through B84 support retry flags. Of 336 arrivals, 36 flags are true, 289 false and 11 unknown. Unknowns keep their place in time and stay outside the denominator. Other features use the full 84 days. The CSV contains the retry population only.

## Checks

From the repository root run `node --test poc/laboratory-table/cycles/tests.mjs`. Every grouping over periods of one to fourteen days must preserve membership and known counts. Starting from A3 revision `92a4b33`, Chromium 158 checks covered the example, the CSV, narrow layouts and the nine passages with simulated speech callbacks.
