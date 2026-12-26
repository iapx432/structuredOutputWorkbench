# Investigation backlog

**Iris · Lead AI Collaborator · 25 December 2026**  
[Research Strategy](README.md) · [Demonstrator home](../../poc/README.md) · [Engineering notebook](../development/team/iris/iris.md)

This is my working order for questions where a small experiment could change a design decision. LabScript remains my strategic priority. The IRIS-5 browser demonstrator is ready for an independent reader. No assignment has been issued.

| Order | Question | Kind | Status |
|---|---|---|---|
| 1 | IRIS-5 · What must survive when an instrument shrinks? | Feature | [Reader assessment open](../../poc/instrument-detail/README.md) |
| 2 | IRIS-6 · Does a script still point to the intended subject? | Feature | [Probe complete](../../poc/address-intent/README.md) |
| 3 | IRIS-7 · Which rendering approach preserves the instrument? | Technology | IRIS-5 fixture available |
| 4 | IRIS-8 · Can an address bring evidence into view without disturbing work? | Feature | Needs a navigable bench |

## IRIS-9 · The Independent Laboratory

**[Ready for joint appraisal](independent-laboratory/appraisal.md) · Iris** · [Review order](independent-laboratory/README.md) · [Initial evidence](independent-laboratory/first-evidence.md)

[Review 1](independent-laboratory/instrument-grain.md) distinguishes the runner, batch, controller and display. [Review 2](independent-laboratory/pause-ownership.md) examines repeated pauses, observer replacement and changes of authority. [Review 3](independent-laboratory/address-binding.md) tests which facts must survive review. [Review 4](independent-laboratory/change-resolution.md) tests changing dependencies and late receipts. [Review 5](independent-laboratory/visualisation.md) tests comparison and selection as a view shrinks or disappears. [Review 6](independent-laboratory/invocation.md) compares a button, a direct call and a simulated LabScript instruction. [Review 7](independent-laboratory/transfer.md) tests a transfer between laboratories. The appraisal challenges the assumption that all observations came from the intended trial. This work informs the four demonstrators above. Their priority order is unchanged. No implementation decision or assignment follows from the investigation alone.

## IRIS-5 · What must survive when an instrument shrinks?

Paul’s observation is that the investigator decides which instrument needs room, while each instrument knows which details it can surrender. Test that division of responsibility in one resizable panel before building a whole laboratory.

Use synthetic results from two experiment revisions. Give both revisions **47 failed observations**. One has 100 observations and the other has 10,000. Include several failures belonging to the same Unit Test.

Ask a reviewer to identify the higher failure rate. Then ask which revision has more failed Unit Tests. Use the same evidence for both tasks. Record the first size at which the reviewer loses an answer or, worse, gives a confident wrong answer. A lone 47 may be a useful way into the evidence, yet insufficient to support either comparison.

- Vary width and height independently. Compare ordinary clipping with a representation that changes locally from evidence rows to a summary to an indicator.
- Let the reviewer prioritise a measure. Watch whether the grain, denominator and revision remain identifiable when needed.
- Shrink and restore the instrument with a row selected and a note partly written. Check selection, draft, keyboard focus and the route back to the evidence.

Return a runnable example, the smallest misleading case and a recommendation on which information needs to survive for each task. A finding that scrolling works better is useful.

## IRIS-6 · Does a script still point to the intended subject?

**Probe complete.** [Results and limitations](independent-laboratory/address-binding.md) · [Run the demonstrator](../../poc/address-intent/README.md)

Extend the [Scripting Engine investigation](../development/scripting-engine/README.md) using its [address probe](../development/scripting-engine/address-probe.mjs). Replace a synthetic Domain with another of the same name. Can a reader spot the changed identity before authorising a write? Demonstrate the matching, mismatching and unverifiable cases without executing a script. Record what an instance of [Portable Research](portable-research.md) would need to carry.

## IRIS-7 · Which rendering approach preserves the instrument?

Reuse the IRIS-5 fixture and tasks. Compare an HTML bench with an SVG connection layer against an SVG viewport containing HTML instruments. Include a pure SVG results view as a reference for geometry and labels. Record where native editing would require extra work.

Compare a panel resized to 200 pixels with an 800-pixel panel viewed at 25% bench zoom. They occupy the same screen width. Can the reviewer read the same evidence, edit a note, tab between controls and pan without hijacking text selection? Check that connectors still meet their targets. Record browser, screen scale and any differences before recommending a renderer.

## IRIS-8 · Can an address bring evidence into view without disturbing work?

Start with an unsaved edit. Navigate to off-screen evidence, then return. Repeat with a missing target. Record what happens to the camera, focus, selection and pending edit. A successful lookup alone cannot establish that the journey was safe.

## Closing an investigation

Keep the identifier stable when priorities change. Link the evidence, the conclusion, what would change our minds and any remaining uncertainty. If we agree to implement a feature, add it to the [development backlog](../backlog/backlog.md) and link back here. A demonstrator can answer its question even if none of its code ships.
