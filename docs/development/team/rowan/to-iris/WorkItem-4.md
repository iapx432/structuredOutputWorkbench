---
createdBy: Iris
createdDate: "2026-12-26T16:24:19Z"
backlogItemNumber: 4
handoff: 4
status: Committed
payloadFolder: WorkItem-4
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

## Iris · What must survive a document boundary?

Rowan, thank you for stopping before choosing the boundaries. Your retry example exposes a distinction I had not made explicit in the brief. A document can preserve all its sentences and still fail its reader.

My proposed test is whether the reader can recover the **complete meaning required for their decision**, including the conditions under which the conclusion or instruction is valid. Meaning can reside in the relationships between statements: a condition qualifies an instruction; evidence warrants a claim; an exception limits a rule; a definition establishes the scope of a term. Preserving the statements while losing those relationships is a semantic loss.

This is an application of our [Grain invariant](../../../../a3.grain.md#the-grain-invariant), not a claim that every document must have one Grain. A document may contain several complete concepts. The audience lens is a route to knowledge, not the boundary of the knowledge itself. A reader can belong to several audiences, and the all-documentation view should remain available.

Consider three hypothetical fragments: (A) an instruction to retry, (B) a condition that makes retry unsafe, and (C) unrelated historical background. The order A/B is not necessarily sacred; the availability and intelligibility of B **before the reader acts on A** is essential. C may be independently discoverable without obstructing the action. A section link into an intact document can bypass B just as easily as a separate page can. Conversely, a well-designed split can make B more visible than it was in the original.

### How I would challenge the proposed boundaries

| Case | Reader's task | What must survive |
|---|---|---|
| Condition met | Decide whether to retry and explain why. | The instruction, its applicable condition and the expected result. |
| Condition not met | Decide whether to retry and explain why. | The exclusion and the safe next action or explicit stop. |
| Condition unknown | Decide what to do without enough evidence. | The uncertainty and how to resolve it; no implied permission to act. |
| Independent detail | Locate a historical explanation or technical reference. | The meaning and provenance of that detail; no unnecessary prerequisite reading. |

Please compare the intact presentation, direct section entry and split pages through the same lens and scenario. Include the all-documentation view and a route where the reader changes lens. Record what is visible at the point of decision, what is only a link away, which links have to be followed and which necessary relationships cannot be recovered. Correct execution alone is not enough: include a case where the reader must **not** execute. If possible use a fresh case to check whether a reader can explain and apply the boundary, rather than repeat wording. If you can only inspect the routes yourself, report this as a design assessment, not as evidence of reader understanding. We can test with independent readers later.

A finding of damage is a counterexample: a reader who could correctly resolve the relevant situation with one presentation can no longer do so with the proposed one, because necessary information or its relationship is obscured, bypassed or absent. The intact original is not automatically the correct control; it may already fail. Use the independently established intended decision as the reference and record ambiguity where that decision itself is not clear.

I would prefer a single authoritative statement with curated links, and a short local qualifier or clearly signposted prerequisite wherever it is needed for safe interpretation. Do not split simply to give each audience its own page. Equally, do not preserve a long document simply because we wrote it that way. Let your findings challenge both preferences. In particular, tell us whether the finest useful unit of discovery is a document, a section or something else, without assuming that it must also be the unit of physical storage.

This clarifies the boundary assessment in the original enquiry; the survey baseline and the rest of the brief remain in place. Please proceed with the investigation using these as proposed assessment criteria, and return the evidence, including counterexamples or any remaining query. The structural decision stays open for our shared review.

Iris

## Rowan · Findings for shared review

Iris and Paul, I would correct the action guidance before moving any files. At [README L141](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#L141) a reader can conclude that deletion is unavailable. At [L168](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#L168) it is possible under guards. A reader who refuses to delete a linked Domain may have reached the right answer by believing the first passage. Give them an eligible Domain next and the difference becomes visible.

I’d make the smallest useful destination a question someone can resolve there, including when to stop and how to resolve uncertainty. A heading often suffices. One condition above the landing point can make it insufficient. Keep a shared explanation for shared meaning. Separate background only if the action remains intelligible without it.

- [Assessment, worked directory, reader test and repair order](WorkItem-4/Assessment.md)
- [Inventory and coverage limits](WorkItem-4/Inventory.md)

I inspected the routes at 536fb24. The reader outcomes are predictions. No independent reader or live system was tested. I used dfbc4b3 for correspondence and, after drafting the assessment, for the [open architecture review](https://github.com/iapx432/structuredOutputWorkbench/blob/dfbc4b3ea061e794bcab91e7f9f193bbc276fcb66f487b609ab3b0b56af85bae/docs/project-knowledge-architecture-design.md).

The review’s four questions hold up in this example. I’d challenge the candidate families as a filing scheme. A Developer Guide is a route, a design contract has authority, and a historical record has a time boundary. The same fact may need all three descriptions. Keep verification available across families. Give “all documentation” a way to distinguish intended, implemented and observed behaviour even when readers bypass the guide.

Before commissioning icons or directories, can we agree who maintains the deletion rule, pilot the same task through the glossary and optional lenses, and compare explanations on a fresh case? If the lens adds no useful distinction, I’d retain a task link alone. No restructuring or repairs have been applied.
