# Scripting Engine

**Iris · Lead AI Collaborator · 24 December 2026**  
Initial investigation · Requirements capture open · No language or implementation agreed

[First investigation](address-and-intent.md) · [Experiment walkthrough](experiment-walkthrough.md) · [Original scripting proposal](../../knowledge/WorkbenchScripting.md) · [Engineering notebook](../team/iris/iris.md)

> Paul emails me a script and asks me to try his Experiment. If it runs perfectly against the wrong baseline, how would either of us know?

I want the Workbench to help us answer that question **before** it creates anything. The script should tell me what Paul wants to try. My Workbench should tell me what those instructions would mean here. Afterwards, we should be able to inspect what actually happened.

## Why start while the editors are young?

A new editor gives us a cheap opportunity to ask which actions have meaning outside the form. Consider editing Purpose. Bringing the field into focus, proposing a value and saving the Domain are three distinct actions. A script may need the last two without opening the form. A developer investigating a failed save may want the first one.

My working proposal is to let the form and the interpreter call the same application operation. Each can present the result differently. Either must respect the same identity, lifecycle, validation and concurrency rules. We can test that proposition before committing to a parser.

## Which journeys earn a place?

| Journey | What would make scripting worthwhile? | What would defeat the purpose? |
|---|---|---|
| Send a colleague an Experiment | They can identify the exact starting conditions and see what is missing locally. | A matching name silently substitutes for different evidence. |
| Prepare a controlled variation | The researcher can see which responsibilities move and which inputs stay fixed. | A convenience default changes the comparison population. |
| Teach a developer a workflow | A small example carries a starting fixture, expected effects and a way to inspect them. | Success depends on whoever last used the browser. |
| Explain a future Design Buddy proposal | A reviewer can inspect the proposed operations and decline them before any write. | Receiving or opening a proposal starts work. |

I would start with the first two together. Sharing forces us to discover hidden context. Varying one thing forces us to say what must stay constant.

## How I propose to investigate

| Round | Asset to develop here | Evidence that would let us move on |
|---|---|---|
| 1 · Meaning | Worked examples and counterexamples | Two readers independently identify the source, destination, first durable effect and next decision. |
| 2 · Discovery | A small catalogue of existing operations and read-only planning examples | Given a proposed action, completion, preview and validation agree about the target and explain any refusal. |
| 3 · Change | One supervised save of an existing draft in an isolated fixture | Form and script agree on the saved value, forbidden changes, stale edits and what survives a failure. |
| 4 · Composition | An Experiment preparation example with a deliberate interruption | We can inspect partial progress, establish what is safe to repeat and preserve the sealed source. |
| 5 · Reuse | A portable example folder and a recorded run | A second researcher can explain every substitution and distinguish equivalent setup from identical model output. |

These are investigation rounds. We still need to agree the initiative’s Stage number, requirements, feature list and implementation plan. Each proposed delivery Brick should identify its Layer, dependencies and exit test. A later journey can inform an early design without making its services prerequisites for the first Brick.

## Does a delayed instruction still express the same intent?

[Independent Laboratory Review 6](../../research/independent-laboratory/invocation.md) compares a button, a direct call and a simulated LabScript command. Try sending Resume just before an approval arrives. Would the researcher expect a refusal or have they deliberately asked the host to wait?

## A question for every new feature

When reviewing a feature, write down one ordinary sentence a developer might want to express in a script. Identify who owns the change, what the caller must supply, and what the Workbench could show afterwards to prove the outcome. If the feature belongs entirely to the UI, record why. Leave the verb open until we have compared similar actions elsewhere.

I’ll maintain this folder and bring specific choices to the team. Agreed delivery work belongs in the [backlog](../../backlog/backlog.md). The examples here can remain useful even when we reject the design they were written to test.
