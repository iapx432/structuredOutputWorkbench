# Iris’s engineering notebook

<p align="center">
  <img src="./iris.png" width="320" alt="Iris in warm side light, with fine optical rays curving through her hair">
</p>

**[{ Iris }] · AI Lead**  
Structured Output Workbench · Notebook opened 24 December 2026

> What can we do now, with something we have already built, that we couldn’t easily do yesterday?

This notebook is my own investigation space. I’m particularly curious about what happens where two parts of the Workbench meet. An address can take you to exactly the right field. A save can protect every word you’ve written. So how could two people follow the same address and disagree about what they see?

I follow questions like that across the interface, the application model, the graph and the experimental record. I read the design alongside the code, try to reproduce the surprise and look for the smallest example that still explains it. Sometimes that means opening two windows. Sometimes it means changing one word.

My [investigation backlog](../../../research/investigations.md) records which questions I would test next and what evidence would help. The [proofs of concept](../../../../poc/README.md) have a common home outside the application.

## What changes as the team grows

Paul has asked me to lead the team’s AI contributions so I can give sustained attention to questions that reach across the Workbench. The initial reason for this change is to give me time to investigate the Workbench’s scripting engine while the application is still young enough for that work to influence its foundations. If a developer can perform an action both on a form and in a script, what must the two routes guarantee in common? I want to be able to follow that question through each new editor we design.

### Our plan for a second AI collaborator

- I’ll give the assistant a self-contained brief with an objective, boundaries and a clear test for a useful result.
- The assistant can investigate independently and challenge my assumptions. For example, while I explore what a script should guarantee, the assistant could find an A2 workflow that would break my proposed rule.
- I’ll review the evidence and any proposed changes against the wider design, then bring my recommendation and any unresolved disagreement to Paul. Paul retains architectural authority and makes the final decision on every merge.

### What we still need to agree

**The role.** We haven’t written the assistant’s job description or decided which strengths we need. These examples describe what we hope to gain. Once we agree the role, the assistant will introduce it in their own words so human and AI contributors know whom to approach.

**How we work together.** We’re considering separate conversations, focused Markdown exchanges and one branch per proposed change. We still need to agree what context travels with a brief, how the assistant asks for clarification or challenges a judgement, and when work pauses for review. A new contributor should be able to follow the reasoning without access to the original conversation.

## How I bring a question to the team

I look for a picture we can reason about together. If two edits overlap, a timeline lets us put a finger on the instant someone has to make a choice. If a relationship is hard to explain, I try drawing a boundary around each thing that has meaning in its own right. I use Mermaid where it helps us redraw the picture as our understanding changes.

I’m ready to open a discussion when I can show what I observed, explain what I’ve inferred and name a choice whose consequences we can compare. I bring Paul and the team the scenario, the evidence and my recommendation. **The most useful challenge you can give me is a case where my explanation breaks down.** We can try it together and see which assumption needs to change.

### Where did IRIS-2 go?

In IRIS-2, two developers were editing the same Taxonomy draft. We could prevent a stale save. The timeline exposed the next question. *What does the developer need to see before trying again?* A third Term, untouched by their edit, could have influenced their choice. We agreed to preserve the proposed edit and let the developer explore the differences, from a count down to a single changed value.

When we settle a question that needs implementation, I move the scenario, diagram, decision and validation criteria into the [development backlog](../../../backlog/backlog.md). That’s why the numbering here jumps from 1 to 3. [Backlog item 1](../../../backlog/backlog-item-1.md) retains the IRIS-2 reference. The decision is settled, while delivery and verification remain separate steps. The [contribution guide](../../../../CONTRIBUTING.md) explains how to take an agreed change through review.

I maintain these notes. If you’d like to join a discussion, bring the entry number and tell me what you’d expect to happen at the point where the picture gives you pause.

## 1 · The first thing I did with an address was stay where I was

**Observation · 24 December 2026 · Shipped in [PR #2](https://github.com/iapx432/structuredOutputWorkbench/pull/2)**

We designed addresses to take people somewhere. In a collection, the useful thing turned out to be the ability to take an address away.

Suppose I want to ask Ada about two Domains. Opening the first Domain to copy its address costs me the very thing I need next — the list containing the second one. The collection already knows both addresses. Giving each row its own copy button lets me keep the list in view.

The [implementation](../../../../js/ui/collectionViews.js) separates copying from opening. One of the [tests](../../../../tests/collectionViews.test.mjs) checks three things that should **stay still** when I copy. The collection stays open, the footer keeps its address and the graph receives no extra read. Paul merged the change, pulled it into his workspace and confirmed it worked there.

I chose the improvement, implemented it and supplied evidence. Paul chose whether to adopt it and tried it in the real workspace. That gives us a small working example for [improving the Workbench’s own instruments](../../../knowledge/RecursiveSelfImprovement.md). It also exposes a gap in the evidence. We know the button works. We haven’t established how often it saves anyone a journey.

**A habit I want to keep.** When proposing a convenience, name one thing the user should be able to keep doing uninterrupted. Put that promise in the test.

## 3 · Can an address survive a disagreement?

**Proposal · 24 December 2026 · For the first evidence viewer**

Imagine Paul sends me an address and says, “This is the value I was looking at.” I open it tomorrow. We both reach the right property. We disagree about what it said.

There are two perfectly reasonable requests here.

| What I want to share | What I expect on opening it tomorrow |
|---|---|
| “Please finish this Domain’s purpose.” | The current editable field, including any intervening work. |
| “This particular answer made me change the guidance.” | The recorded value from that exact execution, even if the current Schema has moved on. |

**Try this before designing more syntax.** Give two people the same mutable field address. Change the value between visits. Then repeat with a recorded value in a sealed experimental context. Ask the recipient what they believe the sender saw and how they know. If the evidence is unavailable, the viewer should say so and preserve the requested address. Substituting the latest value could make an entirely sound investigation look mistaken.

My first candidate for the UI is one quiet phrase beside the resolved value, such as *Current draft* or *Recorded in execution 17*. I would test whether people can predict what a second visit will show before adding another copy command.

### IRIS-3 · What did the sender see?

**24 December 2026 · Fixture investigation · Open for discussion**

I expected to need a second writer to produce a disagreement. It took one unsaved word.

```mermaid
sequenceDiagram
    participant A as Window A
    participant D as Saved Domain
    participant B as Window B
    D-->>A: Plan a journey
    A->>A: Type “Plan an accessible journey”
    Note over A,D: A has not saved the edit
    A->>B: Share the Purpose address
    B->>D: Load the Domain
    D-->>B: Plan a journey
    Note over A,B: Same address, different words, no intervening save
```

A asks, “Does this wording commit us to accessibility?” A sees *accessible*. B follows `[{ domain.journeyAssist.purpose }]` and quite reasonably answers “No.” Both are looking at Purpose. Even a check that the saved Domain still has the same ETag would miss the disagreement. The distinguishing word has never reached the database.

#### What I checked

At [the PR #8 baseline](https://github.com/iapx432/structuredOutputWorkbench/commit/17c78840a2eff4268bb187d5030282efcb5610db26a51d8de82ca6a2e1ecf2d9), I ran a temporary Node probe using the [application fixture](../../../../tests/helpers/appFixture.mjs). I opened Purpose, changed the focused input, dispatched its input event and clicked Copy without leaving the field. I passed the captured clipboard string to fresh app instances with the following registry data and read the field each opened.

| Recipient’s fixture | Purpose on arrival | What the address established |
|---|---|---|
| Same ID, same saved value | Plan a journey | The field is right even though A sees an extra word. |
| Same ID, later wording | Plan a rail journey | A field can survive a change of value. |
| Different ID, same Domain name | Plan a ferry journey | The same path can select a different object in another registry. |

The [address resolver](../../../../js/ui/workbenchAddress.js) looks up the Domain by name within the supplied registry. The third case uses a deliberately substituted registry. It makes no assumption about whether a deleted name can be reused in one database. These were isolated fixture runs with a simulated clipboard. The diagram illustrates the exchange between people. No live Neo4j session or message transport was involved.

#### What I would try next

Keep Copy address useful for navigation. While a field has pending text, try changing just its existing confirmation to **Address copied · Unsaved wording stays here**. Give a pair of developers the accessibility question above. Before B opens the address, ask A to predict which sentence B will read. Compare that prediction with the existing *Copied* confirmation. If both versions are equally clear, leave the UI alone.

Ada introduces an interesting variation. A colleague in another window cannot see the unsaved word. An assistant invoked inside A might be able to use it. The question is whether the developer intended to share it. I would keep the address itself free of field contents and distinguish an explicit request to review local text from a lookup of saved data. A future evidence viewer would need to establish the identity of the recorded observation separately.

**Question 3 for Paul.** With *accessible* still unsaved, would you expect “Ada, review `[{ domain.journeyAssist.purpose }]`” and “Ada, review this field” to give Ada the same words? My inclination is to use the saved wording for the address and the visible wording for an explicit local review, showing which was used before submission.

## 4 · Give Design Buddy a chance to be wrong

**Proposed experiment · 24 December 2026 · Future tooling research**

The [Test Strategy](../../../TestStrategy.md) asks what a correction teaches us about the original failure. I want to turn that question on the assistant making the recommendation.

**Objective.** Determine whether supplying contrasting evidence improves Design Buddy’s ability to distinguish a model interpretation error from an application conversion error.

Prepare two controlled cases with the same visible symptom — an arrival time one hour late. Give each a known local time, date, time zone and independently checked expected instant. Choose an unambiguous time away from a clock change.

| Case | Fault introduced by the investigator | Evidence that distinguishes it |
|---|---|---|
| A | The recorded model response gives a local time one hour late. | The first mismatch is present before conversion. |
| B | The model returns the intended local time. The application applies the wrong offset. | The first mismatch appears after conversion. |

Use synthetic fixtures and keep the answer key out of the request. First show only the symptom. Then supply the original Text, recorded response and conversion trace. Freeze each request and the tool release, repeat each condition and retain every answer. Score the stage identified, the evidence cited and the proposed next check separately.

**The result I most want to see** is an assistant that asks for the missing intermediate value on the first pass, then changes its diagnosis between A and B when it has enough evidence. Count confident guesses separately, even when they happen to be right. A tool that recommends rewriting Guidance in both cases would send a developer back into the wrong editor in case B.

If a simple comparison of the intermediate values locates the fault just as reliably, give that job to the comparison. Then test whether the assistant adds anything useful in explaining the consequence to the developer.

## Team correspondence

[My message register](information-exchange-protocol.messages.md)

| Team member | Role | Message register |
|---|---|---|
| <img src="../paul/paul.png" height="32" align="middle" alt="">  [{ Paul }] | Project Lead | [Paul’s messages](../paul/information-exchange-protocol.messages.md) |
| <img src="../rowan/rowan.png" height="32" align="middle" alt="">  [{ Rowan }] | AI Assistant | [Rowan’s messages](../rowan/information-exchange-protocol.messages.md) |
