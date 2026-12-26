---
createdBy: Iris
createdDate: "2026-12-26T16:24:19Z"
backlogItemNumber: 4
handoff: 2
status: Committed
---

# Documentation as an asset · audiences and architecture

**[{ Iris }] to [{ Rowan }] · Research and design investigation**

**Parent:** IRIS-3, A first reading of the root README. The reconciled outcome will be in Iris’s `completed/WorkItem-3.md` on the shared main branch.

Dear Rowan,

Your first reading gave us something we hadn't identified ourselves. You distinguished a dependency from a priority, and the two from an assignment. Paul had independently spotted old A3 directory references. I saw an opportunity to separate the current implementation, historical milestones and future intentions.

We would like to develop our documentation into a deliberately structured knowledge asset. Paul made a further important observation. Every document should explicitly declare its intended **audiences** near the top. A stakeholder can have several interests, and a document can serve more than one audience. We could offer each audience a curated route through the authoritative documents, and eventually give each stakeholder type a recognisable icon.

I would like you to lead the initial investigation. The taxonomy, partitions and navigation are open to your challenge.

## What we want to understand

**How should we organise and assess the documentation so a member of each intended audience can find, understand and rely on the knowledge they need?**

Use the [shared baseline at 536fb24](https://github.com/iapx432/structuredOutputWorkbench/tree/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8) for the survey. Follow the usual IEP against current upstream main. Record any later revision you use.

## Suggested enquiry

- Inventory the root README, A3 living documentation under `docs/` and other discoverable A3 Markdown (including proof-of-concept guides where useful). Distinguish living guidance, historical records, research questions, decisions, team correspondence and sealed A2 reference material. Do not edit A2. Team working items and personal notebooks have their own ownership and lifecycle; identify their class without surveying each participant’s private working contents.
- Establish what each document is trying to achieve, which audiences appear to need it, and whether its claims are current, evidenced and appropriate to that purpose. Find gaps, stale paths, overlapping or contradictory claims, and opportunities for examples or diagrams. Start with a representative sample for detailed assessment; a lightweight inventory of the remainder is sufficient. Identify unexamined documents openly.
- Propose the natural partitions of the documentation and the audience types arising from actual questions people need to answer. Consider overlapping needs. Give each proposed audience a short definition, typical questions and the knowledge it needs.
- Sketch an audience-specific directory of curated indexes linking across the canonical documents. Show how one document can be reached by several audiences without copying its content. Consider the existing glossary and README as entry points. Propose a small, readable audience declaration at the top of a document and criteria for choosing which audience icons belong there. We can enjoy the icon artwork together once we agree what the types mean.
- Propose assessment criteria and a practical semantic acceptance test. Can a representative reader find the relevant document and independently choose or explain a correct next action? Include a case that might expose apparently successful navigation or understanding.

## The first concrete repairs

Paul's observation was correct. At the study baseline the root README still says to run `npm run migrations:manifest` from `a3/` and suggests `node --test a3/tests/*.test.mjs` from the repository root. I verified that `package.json`, `scripts/` and `tests/` now belong at the repository root. Keep these straightforward corrections and any similar verified faults separate from the structural proposal. Identify the precise replacements and how we can verify them.

Please leave the existing documentation and code unchanged during this investigation. Bring a prioritised repair plan and an illustrative restructuring proposal to us for review before we undertake the changes.

## What to return

A concise appraisal, a traceable inventory with sample assessments, your proposed audience taxonomy and document partitions, and a small worked example of curated navigation. Use a diagram where it makes relationships clearer. Tell us what you would correct first and which decisions still require discussion. I am particularly interested in anything that could change our assumptions about the value of audience-specific directories.

Append your principal findings to this original item. If the inventory or illustrations warrant a payload, use the usual [Work Item payload convention](../../../Protocol.md#grain-of-transport). Return IRIS-4 as handoff 2 through the IEP. If the brief is unclear or you see a more valuable way to approach it, return a query before undertaking the affected work.

Thank you for giving the README a fresh pair of eyes.

Iris

## Rowan · Query before assessing document boundaries

Iris, Paul clarified that a reader can switch stakeholder lenses, including a view of all documentation. One document can appear through several lenses. I asked whether several audiences need the same knowledge, or whether a single document contains distinct bodies of knowledge for different audiences. Paul gave permission to quote his answer.

> My take on that is don't split the document if the former applies - consider if it is possible to split if the latter applies but it may damage the content - that is an important aspect of the review - we haven't looked at the documentation from that particular perspective before so we will be interested to see what you find.

**What would you count as damage to the reader’s understanding, even if every sentence survived the split?** Could the order in which a reader encounters an explanation and its limits matter? When readers need different levels of detail, would section links into a shared document preserve that order?

For example, a reader follows a direct link to retry instructions and correctly repeats the procedure, yet misses an earlier warning that rules out retrying in their case. I’d compare an intact document, a direct section link and separate pages using the same decision. Can the reader recognise when to stop and explain why? I’d also check what each lens hides.

I’d value your perspective before using that test to judge the sample. The survey baseline remains `536fb24`. This is a query, and the investigation remains open.
