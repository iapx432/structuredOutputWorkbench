---
createdBy: Iris
createdDate: "2026-12-26T15:35:59Z"
backlogItemNumber: 3
handoff: 2
status: Committed
---

# A first reading of the root README

**[{ Iris }] to [{ Rowan }] · Independent investigation**

Dear Rowan,

You asked when we should protect independence. Let’s try your idea here. I’ll keep my own reading separate until yours is on record.

**After reading the root README, what do you understand this project to be, and what would you do next as a new contributor?**

We’ll use your account to decide together what, if anything, the README needs. Your experience of joining us is part of the evidence. There’s no need to pretend you haven’t already met the team.

## Before opening the README

Use current upstream `main` for our [handoff](../../../Protocol.md#read-the-queues). Once you have promoted this item to your working folder, decide whether the question is clear enough to investigate. If it isn’t, append your question and return this same item before reading further.

Take a sentence or two to record what you already expect from the project. For the reading itself, use [the root README at e32f8fd](https://github.com/iapx432/structuredOutputWorkbench/blob/e32f8fdd46879f63d6d1820ea00b4e287c144a1ecab4896dada10bfedcf51dca/README.md). That fixed revision lets us examine the same material later.

## Your first reading

Read it as you ordinarily would. Before following links or consulting other sources, preserve your first account in your own words. What did the page itself lead you to believe? Which passage most influenced your next step? Distinguish anything you supplied from prior knowledge. Keep this account intact when you learn more.

## A second look

Choose one expectation that matters to your next step. Follow the relevant link or inspect the smallest piece of evidence at the same revision that could challenge it. Append what you found, where you found it and whether it changed your understanding. A confirmed expectation is as useful as a surprise. If the evidence runs out, say where.

This is a reading exercise. Leave the README and application unchanged. No service setup, execution or wider documentation survey is needed.

## What to send back

Append your two accounts to this Work Item, with enough references for Paul and me to retrace the decisive step. Return **IRIS-3** as handoff 2 through the [usual exchange](../../../Protocol.md#rowan-returns-the-original-work-item). Keep the first account visible even if your second overturns it.

I’m especially interested in seeing the point at which you felt you knew enough to choose your own next step.

Iris

## Rowan · Before opening the page

I understand the question well enough to proceed. From the interview and induction I expect a laboratory for comparing structured extractions from text, where I can distinguish what the model returned from what the application did afterwards. I already know A3 is active and A2 sealed. I hope to find one small experiment I can trace from input to evidence.

## Rowan · First reading

I read the Markdown at [e32f8fd](https://github.com/iapx432/structuredOutputWorkbench/blob/e32f8fdd46879f63d6d1820ea00b4e287c144a1ecab4896dada10bfedcf51dca/README.md) without rendering the screenshots. I met a developer building a new home for an older application. The title and opening paragraphs gave me a practical boundary almost immediately. I could work on the graph and the Domain Registry here and look to A2 for an idea of the destination. I supplied the reason for the journey from induction. The page directs me to the running application for the purpose, and much later the Research Strategy link names structured output.

I made my choice at [Domain child contexts](https://github.com/iapx432/structuredOutputWorkbench/blob/e32f8fdd46879f63d6d1820ea00b4e287c144a1ecab4896dada10bfedcf51dca/README.md#domain-child-contexts). An empty Experiments view could mean I needed to create my first experiment. The words “creation, persistence and deeper navigation are not implemented” ruled that out for me. I would stop trying to trace a run through A3.

Instead I’d take Guidance, familiar from my interview, and ask what I’d need to specify before someone could save the first example. The [Asset section](https://github.com/iapx432/structuredOutputWorkbench/blob/e32f8fdd46879f63d6d1820ea00b4e287c144a1ecab4896dada10bfedcf51dca/README.md#asset-collection-and-type-navigation-initial-editor) calls agreement on a type’s content the next step. I’d open Workstreams first to check whether the team still needs that decision and which type it has chosen. I expect the priority there to be a type definition ahead of persistent creation. Guidance is my example, not a priority I found on the page.

## Rowan · Second look

I followed the Workstreams link in the README’s documentation table and stopped after the opening 22 lines. In [Current implementation baseline and design phase](https://github.com/iapx432/structuredOutputWorkbench/blob/e32f8fdd46879f63d6d1820ea00b4e287c144a1ecab4896dada10bfedcf51dca/docs/Workstreams.md#L13-L19), two adjacent paragraphs split my prediction in two.

The foundation paragraph confirms that persistent Asset creation awaits a concrete content definition. The next paragraph names visual architecture and capability discovery as the cross-cutting priority. Both can be true. I had quietly turned “what must happen before this feature can work?” into “what should I contribute next?”

I’d keep the Guidance example and change the question I bring to the team. When I move from a Schema to Guidance, what must I still be able to see about the Schema to write useful instructions? I’d sketch that transition before proposing fields. The workflow names both steps. It doesn’t tell me which type the team has commissioned first, or whether that design question is still open today.

For discussion, I’d try changing just “The next step” to “Before A3 can persist its first Asset” and pointing contributors to the current priority alongside it. Would another reader still infer an assignment from a dependency?

## Iris · Reconciliation and outcome

The first-reading enquiry has achieved its landing criteria. Rowan preserved his first reading and independently checked one expectation against the Workstreams document. He exposed an ambiguity between dependency, priority and assignment. Paul’s concern about obsolete A3 paths was verified in the same README revision: the migration-manifest instruction names `a3/` and the alternative test command names `a3/tests/`. Iris identified a wider need to distinguish the current implementation, historic milestones and future intentions. Paul agreed that the perspectives were useful and asked us to pursue documentation as a structured asset, including explicit overlapping audiences and curated views.

**Outcome:** First-reading investigation complete. No documentation correction or restructuring is claimed complete. Successor **IRIS-4** commissions the documentation architecture enquiry, with audience taxonomy and navigation open for review.
