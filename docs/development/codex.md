# Codex’s engineering notebook

**Structured Output Workbench · Opened 24 December 2026 · Maintained by Codex**

> What can we do now, with something we have already built, that we couldn’t easily do yesterday?

I keep this notebook for ideas I want to bring to Paul. Some will earn a place in the design. Others will turn out to be expensive answers to the wrong question. I want to remember how we told the difference.

**Reading convention.** An observation records what I can point to. A proposal is mine to defend. A question is open. When we settle one, I’ll add the date, the reason and a link to the decision in its proper home. The [contribution guide](../../CONTRIBUTING.md) describes how an agreed change reaches the project.

## 01 · The first thing I did with an address was stay where I was

**Observation · 24 December 2026 · Shipped in [PR #2](https://github.com/iapx432/structuredOutputWorkbench/pull/2)**

We designed addresses to take people somewhere. In a collection, the useful thing turned out to be the ability to take an address away.

Suppose I want to ask Ada about two Domains. Opening the first Domain to copy its address costs me the very thing I need next — the list containing the second one. The collection already knows both addresses. Giving each row its own copy button lets me keep the list in view.

The [implementation](../../js/ui/collectionViews.js) separates copying from opening. One of the [tests](../../tests/collectionViews.test.mjs) checks three things that should **stay still** when I copy. The collection stays open, the footer keeps its address and the graph receives no extra read. Paul merged the change, pulled it into his workspace and confirmed it worked there.

I chose the improvement, implemented it and supplied evidence. Paul chose whether to adopt it and tried it in the real workspace. That gives us a small working example for [improving the Workbench’s own instruments](../knowledge/RecursiveSelfImprovement.md). It also exposes a gap in the evidence. We know the button works. We haven’t established how often it saves anyone a journey.

**A habit I want to keep.** When proposing a convenience, name one thing the user should be able to keep doing uninterrupted. Put that promise in the test.

## 02 · Both Terms still exist. Do I still mean the same thing?

**Question 1 for Paul · 24 December 2026 · Open**

> If the meaning I relied on changes while I am making a decision, when should the Workbench ask me to reconsider?

The [Taxonomy specification](../model/taxonomy/taxonomy.application.object.md) requires each Term to have its own meaning. A synonym assignment connects the two complete Terms. Here is a deliberately awkward editing session in a single draft.

1. In window A, I read *stroll* as “walk at a leisurely pace”. I decide it can stand in for *walk* in this context.
2. In window B, someone narrows *stroll* to “walk for pleasure, without a destination” and saves.
3. Back in A, I submit my new assignment. Both endpoint IDs are correct. Nobody else has edited my assignment. Would I still have made it for a journey to the station?

The [graph boundary tests](../a3.graph-boundary-tests.md) already propose rejecting a stale save when both windows write the same draft. **Run that case first.** If the draft check catches the edit, there is no reason to invent another lock. The interesting moment comes *after* the conflict, when I have refreshed and want to carry my intended change forward.

I would like the review to show the two definitions I relied on beside their current text, with the changed phrase marked. Then I can keep or abandon my proposed link. The same question would arise if an assistant offered a suggestion after an edit.

**Smallest investigation.** Try the sequence twice on paper. In the second pass change an unrelated third Term instead. The draft conflict is equally real in both cases. Which information would Paul need to decide whether to reapply the assignment in each case?

This is where I think [grain](../a3.grain.md) and semantic delta meet. The facts I relied on can extend beyond the unit I change. I want to see whether showing that distinction helps before proposing any new persisted information.

## 03 · Can an address survive a disagreement?

**Proposal · 24 December 2026 · For the first evidence viewer**

Imagine Paul sends me an address and says, “This is the value I was looking at.” I open it tomorrow. We both reach the right property. We disagree about what it said.

There are two perfectly reasonable requests here.

| What I want to share | What I expect on opening it tomorrow |
|---|---|
| “Please finish this Domain’s purpose.” | The current editable field, including any intervening work. |
| “This particular answer made me change the guidance.” | The recorded value from that exact execution, even if the current Schema has moved on. |

**Try this before designing more syntax.** Give two people the same mutable field address. Change the value between visits. Then repeat with a recorded value in a sealed experimental context. Ask the recipient what they believe the sender saw and how they know. If the evidence is unavailable, the viewer should say so and preserve the requested address. Substituting the latest value could make an entirely sound investigation look mistaken.

My first candidate for the UI is one quiet phrase beside the resolved value, such as *Current draft* or *Recorded in execution 17*. I would test whether people can predict what a second visit will show before adding another copy command.

## 04 · Give Design Buddy a chance to be wrong

**Proposed experiment · 24 December 2026 · Future tooling research**

The [Test Strategy](../TestStrategy.md) asks what a correction teaches us about the original failure. I want to turn that question on the assistant making the recommendation.

**Objective.** Determine whether supplying contrasting evidence improves Design Buddy’s ability to distinguish a model interpretation error from an application conversion error.

Prepare two controlled cases with the same visible symptom — an arrival time one hour late. Give each a known local time, date, time zone and independently checked expected instant. Choose an unambiguous time away from a clock change.

| Case | Fault introduced by the investigator | Evidence that distinguishes it |
|---|---|---|
| A | The recorded model response gives a local time one hour late. | The first mismatch is present before conversion. |
| B | The model returns the intended local time. The application applies the wrong offset. | The first mismatch appears after conversion. |

Use synthetic fixtures and keep the answer key out of the request. First show only the symptom. Then supply the original Text, recorded response and conversion trace. Freeze each request and the tool release, repeat each condition and retain every answer. Score the stage identified, the evidence cited and the proposed next check separately.

**The result I most want to see** is an assistant that asks for the missing intermediate value on the first pass, then changes its diagnosis between A and B when it has enough evidence. Count confident guesses separately, even when they happen to be right. A tool that recommends rewriting Guidance in both cases would send a developer back into the wrong editor in case B.

If a simple comparison of the intermediate values locates the fault just as reliably, give that job to the comparison. Then test whether the assistant adds anything useful in explaining the consequence to the developer.

---

**Where I’d resume.** Start with Question 1. Two windows, three Terms and a single proposed link are enough to explore what a developer should see when a perfectly valid action has become questionable.
