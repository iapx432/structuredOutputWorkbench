# What travelled with the experiment?

[Review 7](../../docs/research/independent-laboratory/transfer.md) · [Original question](../../docs/research/portable-research.md)

Serve the repository root with Live Server. Open [the comparison](index.html) at `/poc/portable-research/index.html`. No model, graph, installation or API key is needed. Each selection creates a fresh synthetic trial.

## Try it before reading the review

1. **Same name.** Both laboratories found baseline r2. What justifies stopping one before any observations exist?
2. **Same count.** Would you send the same test back for investigation? Find the failed runs supporting each answer.
3. **Same responses.** Cover the headings and input lines. Can the observations alone tell you which trial answers the sender’s question?
4. Choose **One result missing**. Compare the denominator with the other panel. Is a missing property equivalent to an explicit null?

Use the selectors to pair any two trials. The outputs are deliberately constructed examples. No script from the sender executes.

## Hand it to another reader

In **Same responses**, choose **Save receipt** in each panel. Give the reader both JSON files with the original [request](request.json) and this folder's evaluator. Keep the request unchanged. The reader can rename the receipts and work without the browser. With Node.js 24, run from the repository root, substituting the actual saved paths.

```sh
node poc/portable-research/inspect.mjs variation.json
node poc/portable-research/inspect.mjs drift.json
node --test poc/portable-research/tests.mjs
```

The first reports T2/r1 failed on runs 1, 2 and 3. The second reports a difference at `text.value` and deliberately exits with code 1. The inspector reads the observations and recomputes the verdicts. It never calls the simulator. Filenames and the sender's permission claims play no part in evaluation.

## Challenge the recorder

Run `node --test poc/portable-research/assembly.test.mjs` from the root. The [appraisal](../../docs/research/independent-laboratory/appraisal.md) explains how one substitution can produce a verdict neither trial earned. The six additional checks preserve the original evaluator as a control.

## Scope and checks

[exchange.mjs](exchange.mjs) defines a closed fixture with three ordered test definitions and an exact comparison of declared fields. The local workspace supplies its own definitions. Both sides assume the same evaluation rule and stable identifiers in one namespace. The fixture trusts local files and the recording mechanism. It neither authenticates a receipt nor proves that a real provider received the recorded text.

Against upstream `f280513`, all 13 [Node tests](tests.mjs) passed on 24.24.0. In headless Chromium 158.0.8127.0 on Linux I exercised all eight scenarios at 1100 and 375 CSS pixels, checked for horizontal overflow and confirmed only executed trials offered downloads. At each width I compared the two response tables for equality and checked both downloaded receipts in separate Node processes. No independent human assessment has taken place.
