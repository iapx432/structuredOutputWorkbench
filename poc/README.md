# Proofs of concept

[Investigation backlog](../docs/research/investigations.md) · [Research Strategy](../docs/research/README.md)

Each demonstrator lives one folder below `poc/`. Serve the repository root with Live Server so the demonstrator can reach the same A3 modules as the application. The **Proofs of Concept** gallery at the bottom of the [opening page](../index.html#proofs-of-concept) links to the browser demonstrations in new tabs. Choose **Listen** beside a description to hear it. **Play all** continues through the remaining descriptions. Each entry uses a square screenshot and keeps its code in the demonstration. The Node.js investigations below run from a terminal.

## Common layout

IRIS-5 keeps its fixture and checks beside the page.

```text
poc/
  instrument-detail/
    README.md
    index.html
    main.js
    style.css
    evidence.js
    tests.mjs
```

Keep the entry module alongside the page. From there, every demonstrator has the same route to `../../js/`, `../../css/`, `../../assets/` and `../../lib/`. A nested module resolves imports from its own directory. The example below shows how an address investigation can reuse A3 code from its entry module.

```js
import { resolveAddress } from "../../js/ui/workbenchAddress.js";
```

Use a relative path so the project can also run beneath a hosting subdirectory. Add only the files the experiment needs.

## Keep it safe to remove

- For a gallery entry, keep a square browser screenshot in the folder as `preview.png`. Update the opening page link and its check alongside any move or removal.
- Let demonstrators import relevant A3 modules. Keep dependencies one-way so deleting a demonstrator leaves the application and other experiments intact.
- Use synthetic fixtures by default. Avoid startup modules that connect to services or change application settings. Pages served from the same origin can share browser storage. Keep disposable state in memory or use a separate demonstrator key.
- Keep the page, styles, fixtures and checks together. Document how to run any local checks. The root test command targets `tests/*.test.mjs`.
- If a useful capability emerges, review its application design and tests separately. Keep A2 sealed.

The two time views share the synthetic fixture and browser navigation helpers in `poc/shared/`. Signals of Interest composes those views. Each view runs independently of the other and of the composition. If retiring either source, also retire its entry in the composition or remove the combined demonstration.

## What to leave for the next investigator

In the local README, link the investigation, state the question, give the shortest reproduction steps and identify the evidence that would change the recommendation. Record the tested revision, browser, observations and remaining uncertainty when available.

## Runnable examples

- [Instrument Reach](instrument-reach/README.md) asks which historical trials can still challenge a proposed instrument revision during a recursive self-improvement review.
- [Dimension of Understanding · Trace](dimension-of-understanding/README.md) holds one batch still while you change the question, numerical attribute and instrument revision.
- [Ways of Seeing](ways-of-seeing/README.md) folds the same evidence into cycles to see whether a pattern follows a position or a case.
- [Signals of Interest](linked-signals/README.md) brings observations from both views together. Select a signal to revisit the batch in both instruments.
- [IRIS-5 · What survives a smaller view?](instrument-detail/README.md) compares adaptive detail and clipping in a resizable browser instrument.
- [IRIS-6 · Does this address still identify what I reviewed?](address-intent/README.md) uses Node.js and synthetic data to test reviewed instructions.
- [IRIS-9 · What can change between review and commit?](change-resolution/README.md) tests six event orders and seven receipt scenarios with Node.js.
- [IRIS-9 · Who may resume Batch A?](caller-independence/README.md) compares seven scenarios in a browser and in Node.js.
- [IRIS-9 · What travelled with the experiment?](portable-research/README.md) tests a transfer and challenges the membership of the returned population.

The [investigation backlog](../docs/research/investigations.md) holds the proposed work.
