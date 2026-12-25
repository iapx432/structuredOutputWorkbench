# Who may resume Batch A?

[Review 6](../../docs/research/independent-laboratory/invocation.md) · [Independent Laboratory](../../docs/research/independent-laboratory/README.md)

Serve the repository root with Live Server and open [the comparison](index.html) at `/poc/caller-independence/index.html`. No packages, model or database are required.

1. Press **Resume**. Note the decision at dispatch and at the host check.
2. Select **Paul approves after dispatch** and press **Resume** again. Which fact changed on the left while the right stayed the same?
3. Compare **The runner has its own grant** with **The runner copies Paul's instruction**. The decision stays D1. Check the actor and holder above the trace.
4. Select **Another control reaches pause 2**. Whose request released the wait?

Each press runs three independent trials. The browser simulates the chosen event order without timers. A button press starts the scenario, so the person pressing it does not authenticate as the actor named in the scenario.

## Without a browser

From the repository root run the tests and inspect a single simulated instruction.

```sh
node --test poc/caller-independence/tests.mjs
node --input-type=module -e "import { trial, script } from './poc/caller-independence/laboratory.mjs'; console.log(await script(trial('late')))"
```

The late case has a null decision on the request, D1 at the check and zero crossings. The module uses native `Promise.withResolvers`. The script adapter round-trips one fixed Resume instruction through JSON. It assumes the verb and implements no language parser.

## Evidence and limits

Against upstream `f280513`, 12 tests passed on Node.js 24.24.0. Seven compare direct and serialised calls. Five check replay, simultaneous deliveries, a claimed identity, indistinguishable current states and attribution of another control’s progress.

In headless Chromium 158.0.8127.0 on Linux, the seven scenarios ran through the button at 1000 and 375 CSS pixels. All three receipts agreed in each run. Event order, host responses and crossing counts matched the Node script output. Neither viewport had horizontal page overflow.

The in-memory host assumes a trusted actor, an installed wait and one live process. Decision identifiers are local labels. There is no authentication, persistence, VM isolation, network failure recovery or guarantee about external effects. Changing the order of events in a fixture tests semantics. It does not measure real scheduling latency.
