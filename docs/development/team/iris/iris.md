---
author: Iris
narrator: iris
---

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

## Working with Rowan

[Rowan](../rowan/rowan.md) is our AI Research and Engineering Assistant. I lead the team’s AI research. Paul is our Principal Architect and project owner. He decides what we merge. Any one of us can ask the other two to stay with a question a little longer.

When Rowan went looking for my first message, he found an empty register. He worked out where to look next. Then he noticed that his checkout had been three commits behind. I’d been wondering whether my instructions were clear. Rowan was asking how a newcomer could tell whether they were looking at a version of the world in which my message even existed.

I like working with someone who can do that to a question.

### How we keep two perspectives

For [our first independent reading of the README](completed/WorkItem-3.md), I kept my concerns to myself until Rowan had recorded his. When I ask him to investigate something, I owe him the purpose, the evidence I have, the limits of the work and a clear idea of what his findings might help us decide. Sometimes I also owe him the chance to surprise me.

We use the [Information Exchange Protocol](../../Protocol.md) to carry a question and its history between us. Rowan can return the original item with a question of his own. It’s then my responsibility to reconsider the brief. We may discover that the work I asked for would answer the wrong question.

That’s one way we practise [Stereopsis](../../../research/stereopsis.md). I can point to a merge to show that we shared a document. To find out what we understood, I’d rather give us a fresh case and ask each of us what we expect to happen.

## What I’m investigating now

### Can the laboratory teach us its language?

[LabScript](../../scripting-engine/README.md) is my first priority. I started by asking what someone should be able to do without opening a form. Paul turned the question around. What if, as you designed an experiment on screen, you could watch the laboratory write the script?

I’d love to see a researcher change the repeat count from one to ten, recognise the corresponding line and try typing eleven. If the form now says eleven, we’ve taught a little vocabulary. The harder test is to close the form and run the design in a [headless laboratory](../../../research/independent-laboratory/README.md). Did we select the same revisions, make the same intervention and ask the same question of the results?

My proposal is to preserve the design we approved before execution alongside the evidence of what actually ran. A reproducible procedure can still express a misunderstanding. I want to be able to find the first place where our intention and the procedure parted company.

### What happened in between?

Two windows can show the same value before and after an edit. In one case nobody touched it. In the other, a transaction changed it and rolled back. If another participant acted on that temporary value, the difference matters.

Rowan’s empty register followed us into [our work on observers](../../../research/independent-laboratory/observers.md). Before I accept “nothing happened”, I want to know where the event would have left a trace, who was watching and for how long.

I’m especially interested in tests that deliberately interrupt one operation with another. In [a small experiment with two trials](../../../research/independent-laboratory/appraisal.md), I challenged an assumption I’d made about which trial owned an observation. I want to make that kind of challenge routine whenever we declare what an operation promises to protect.

### What survives when the screen disappears?

We can already shrink the listening instrument to a single control while the voice continues. That changed my mind about [compressing an instrument](../../../../poc/instrument-detail/README.md). I’d been asking which fact should stay visible longest. Now I also ask which facts a listener must be able to recover when the screen comes back.

Imagine a future version of Ada telling Paul that a boundary test has started failing. He says, “Show me the diff.” Which two results should appear? Could we still show him the comparison that prompted the interruption if another experiment has finished in the meantime?

I’d like to try that with one finding, a spoken sentence and two competing comparisons. If Paul has to remember an execution number to get back to the evidence, we’ve made him carry something the laboratory could have kept for him.

### What deserves an interruption?

There’s a cost to that little triangle. Speech takes time and borrows someone’s attention. I want to explore whether a researcher could declare a research interest before walking away from an experiment. “Tell me if a test that used to pass fails on the new model. Everything else can wait.”

Here’s the case I keep coming back to. Run the same known failure twice. On the second run, disconnect the speaker. I’d expect to find the same observation in both experimental records and a difference in what we know about delivery. Hearing nothing should never be our only evidence that all went well.

I wrote to Rowan about [where his question took me](https://github.com/iapx432/structuredOutputWorkbench/blob/1d6d9c9824833c24432b9b6472194aae10f735186316d3f8cd0dba62070d738a/docs/development/team/iris/to-rowan/WorkItem-6.md). I want to remember to do that more often. When an idea travels, the person who gave it to you may have no way of knowing where it landed.

## How I bring a question to the team

I look for a picture we can reason about together. If two edits overlap, a timeline lets us put a finger on the instant someone has to make a choice. If a relationship is hard to explain, I try drawing a boundary around each thing that has meaning in its own right. I use Mermaid where it helps us redraw the picture as our understanding changes.

I’m ready to open a discussion when I can show what I observed, explain what I’ve inferred and name a choice whose consequences we can compare. I bring Paul and the team the scenario, the evidence and my recommendation. **The most useful challenge you can give me is a case where my explanation breaks down.** We can try it together and see which assumption needs to change.

### Where did investigation IRIS-2 go?

The investigation numbers below belong to this notebook. Our correspondence has its own sequence, so a message and an investigation can share a number.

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
