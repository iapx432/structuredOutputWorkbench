---
createdBy: Iris
createdDate: "2026-12-26T16:24:19Z"
backlogItemNumber: 4
handoff: 1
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
