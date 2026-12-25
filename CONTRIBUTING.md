# Contributing to Structured Output Workbench

The Workbench helps researchers investigate why structured output succeeds or fails. A useful contribution makes it easier to ask a precise question, reproduce the conditions and inspect the evidence.

**A3 is the active application at the repository root. A2 is sealed.** Use [the A3 README](README.md) for setup. The [A2 source and documentation](a2/README.md) preserve an earlier, runnable reference. Paths in those documents describe A2 at the time it was sealed. Leave everything under `a2/` unchanged, including its documentation. Keep A3 independent of A2 modules, settings and data.

When handing work to another participant, follow the [Information Exchange Protocol](docs/development/Protocol.md). It explains how to publish a brief, acknowledge receipt and recover an interrupted handoff.

## Start with the smallest reviewable change

For a focused correction, explain what you observed, what you expected and how to verify the fix. For example, when a logo moves, reproduce the failing test and update the expected path while retaining the checks that the page uses the image and the file exists.

For a new capability, start a discussion before committing to choices that affect other editors, the graph or the experimental record. Describe a real user journey, the alternatives and what each choice would make easier or harder. Identify open decisions explicitly.

### Stage, Layer and Brick

| Term | Question it answers | Example |
| --- | --- | --- |
| Stage | Which initiative are we working on? | Stage 1, Schema Editor |
| Layer | Which capability shared across the Workbench are we developing? | Layer 1, editing and persistence |
| Brick | What change can we validate independently? | Demonstrate that a representative payload survives a graph write and read, and that incompatible input leaves the graph unchanged. |

For each initiative, capture requirements, review the feature list, agree an implementation and validation plan, then implement, refine, validate and sign off. The stage number stays with the initiative throughout those phases. See the [Schema Editor requirements](docs/a3-stage1-schema-editor-requirements-capture.md) and [feature list](docs/a3-stage1-schema-editor-feature-list.md) for a worked example.

Describe each brick's dependencies, what it connects to and the evidence that would show it is complete. Retain feature identifiers so a reviewer can trace a change back to the requirement. A small correction can explain its scope directly in the pull request.

## Design for the next investigator

- **Application concepts.** Ask which consumers need the concept to exist independently. Define the smallest complete unit of meaning, what counts as one instance and how it relates to its parent. Use the [concept questionnaire](docs/a3.conceptual-object-design-questionnaire.md) and [grain design record](docs/a3.grain.md). For persisted concepts, explain the application object, graph representation and mapping separately.
- **Experiments.** Preserve sealed inputs and historical evidence. Explain which responsibility is changing and which observation would challenge the proposed improvement. The [Test Strategy](docs/TestStrategy.md) describes the role of the Experiment Revision Objective.
- **User interface.** Decide what must be visible during the task, what can be revealed on demand and what newcomers need to discover. Follow the [UI design principles](docs/UIDesignPrinciples.md). Check that navigation preserves pending edits.
- **Documentation.** Record the reason for consequential decisions alongside their effects. Distinguish implemented behaviour, agreed design and proposals still under discussion.

## Work on a fork

1. Fork [iapx432/structuredOutputWorkbench](https://github.com/iapx432/structuredOutputWorkbench). Before each change, compare the fork's `main` with upstream `main`.
2. If the fork is only behind, fast-forward it. If both sides have unique commits, stop and discuss how to preserve them. Never force synchronisation. Verify both heads match before branching.
3. Create a dedicated branch on the fork, for example `docs/contributing-guide`. Keep the changes focused and review the diff for unrelated files.
4. Validate the change, commit it and push the branch to your fork. Open a pull request from that branch into `iapx432/structuredOutputWorkbench:main`.
5. Address review comments on the same branch. **Paul Elford (`iapx432`) alone merges upstream pull requests.** Leave the decision to him. Do not push directly to upstream `main`, enable automatic merging or change repository protections.

If an integration can publish a branch but cannot submit the pull request, share the branch comparison link and validation results with the maintainer. This keeps the work reviewable without expanding the integration's permissions.

## Validate and report

From the A3 repository root, run the relevant test first, then the full suite. For example, with Node.js 24:

```sh
node --test tests/openingScreen.test.mjs
npm test
```

- For UI changes, serve the root `index.html` with Live Server. Describe the starting address, actions and visible result. Include a screenshot when it explains the change.
- For graph changes, identify which checks used fixtures and which ran against Neo4j. Use an isolated A3 test instance with a dedicated `structuredoutputworkbench` database. Start with an empty database for initialisation tests. See [graph boundary tests](docs/a3.graph-boundary-tests.md).
- For documentation, check relative links, examples and rendered tables. Keep credentials, personal data and sensitive experiment material out of commits, screenshots and logs.

### Pull request checklist

- [ ] Explain the user need and the observable change. Link the relevant requirement or issue where available.
- [ ] Identify affected files or concepts, dependencies and any change to persisted data.
- [ ] Give reproduction steps, checks run, results and anything still unverified.
- [ ] Confirm that the diff is confined to the intended A3 change and leaves A2 intact.
