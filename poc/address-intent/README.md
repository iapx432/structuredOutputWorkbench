# Does this address still identify what I reviewed?

[Review 3](../../docs/research/independent-laboratory/address-binding.md) · [Investigation IRIS-6](../../docs/research/investigations.md) · [Demonstrators](../README.md)

From the repository root, run the original navigation probe and then this extension.

```sh
node docs/development/scripting-engine/address-probe.mjs
node poc/address-intent/probe.mjs
```

Tested with Node.js 24.24.0 against the [A3 source at 41a9ef9](https://github.com/iapx432/structuredOutputWorkbench/commit/41a9ef9853b2f180c1ca715b56eae981ebce69626e26c8a4c4767d1013eacd49). No browser, database, network service or LabScript runtime is required. Both probes use in-memory fixtures and perform no writes.

## Read the result

The first probe checks five real navigation results and the missing and ambiguous cases. The extension first prints `retained row now 19 captured version 17`. It then reports the first difference or a decision for each case and ends with `17 cases passed`. A failed assertion exits with an error.

| Output | Interpretation |
|---|---|
| match | The selected fixture facts agree. Permission and atomic execution remain untested. |
| scope, id, property, version | A particular reviewed fact differs. |
| missing, ambiguous, unavailable, unknown | No unique or verifiable answer. The fixture distinguishes these causes. |
| ineligible, authority changed | A matching subject is insufficient to proceed. |
| host, batch, pause | A local number is being interpreted in a different context. |

## Challenge it

Change the replacement Domain’s purpose to a different sentence. The identity mismatch should still be detected. Then remove the replacement’s ID. Predict the difference between “unknown” and “id” before rerunning. Restore the fixture afterwards.

The Domain lookup uses the existing A3 resolver. It emits a common error for missing and ambiguous Domains. The harness knows which rows it supplied, so it can distinguish them. The unavailable case simulates acquisition failure. The comparison rules, scopes, versions and entire pause model are illustrative. Passing these checks demonstrates the distinctions a consumer could make with the supplied evidence. It does not establish production concurrency protection.
