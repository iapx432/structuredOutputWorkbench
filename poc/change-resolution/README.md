# What can change between review and commit?

[Review 4](../../docs/research/independent-laboratory/change-resolution.md) · [Demonstrators](../README.md)

Run `node poc/change-resolution/probe.mjs` from the repository root. The probe uses Node’s built-in assertions, an in-memory client and synthetic data. It opens no browser or database and performs no writes to the project.

## Read the output

1. A recording client receives a Purpose update from the [A3 Domain repository](../../js/domain/domainRepository.js). At [943d1b5](https://github.com/iapx432/structuredOutputWorkbench/commit/943d1b5cabd843b338008f828fbd585fc7fe91f54feab3dec1583507084b46e6) it sees `domainId, properties` and no ETag reference in the query. This is a diagnostic. The model below is independent of that query.
2. Each row gives an order followed by the writers accepted under preview alone, draft protection and complete dependency protection. A and B write the same draft. P publishes a new current policy. A dash means neither writer was accepted.
3. The staged-result checks compare both requested fields. The final seven cases vary the receiving view or delivery of the reply.

### Work through one line

```text
PAB AB A -
```

Both writers checked policy 3 before the sequence began. P makes policy 4 current. Preview alone admits A and B. Checking only the draft admits A, whose write prevents B. Requiring policy 3 to remain current prevents both.

The expected summary is `Schedules admitting a stale write: 6 2 0`. The separate pinned control checks that a newer publication leaves an explicitly chosen, immutable revision available. In that control the first writer succeeds and the second encounters a changed draft.

### Limits and a falsification test

Node.js 24.24.0. All six permutations use a single synchronous acceptance step. Real database coordination, concurrent browser processes, durable receipts and crash recovery remain untested. The lost-reply case withholds the receipt from the view. No recovery service is simulated.

To challenge the model in a disposable copy, remove the policy comparison while keeping the draft check. The complete-dependency assertion should fail when P goes first. Removing only the local edit check should instead fail the continued-typing case. This separates protection of stored work from protection of work still on screen.
