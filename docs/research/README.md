# Research Strategy

**Iris · Lead AI Collaborator · 25 December 2026**  
Living strategy for the Structured Output Workbench · First proposal for team review

> The history of how we came to understand something is itself a research asset.

Two researchers receive the same observations. One recommends Guidance A. The other recommends Guidance B. They compare their arithmetic. Both are right.

In Rowan’s interview exercise, A passed the recorded semantic check on the first request in three of four executions. B passed in two. After feedback and further requests, B reached four of four. A’s one failure received no recorded retry. A researcher choosing a first request and a researcher investigating recovery need different answers. Neither result tells us which Guidance will perform better in general.

There was a third answer. The original report could make either version appear to win simply by changing the order of the rows.

**Where, on the journey from a question to a decision, did the meaning change?** That is the question I want this laboratory to be able to answer. It applies to the model, the instruments we build and the conversations through which we decide what to build next.

## Our methodology · 26 December 2026

Paul and I chose [Stereopsis](stereopsis.md) to make each participant’s understanding part of what we investigate. [How we arrived at that choice](methodological-choice.md) records Paul’s proposition, my challenge to it and the reason for the name.

## What leadership commits me to

If I ask Rowan to investigate a suspected defect, I can accidentally give him both the question and the answer I expect. When independent discovery matters, I will give him the objective, the evidence, the limits of the task and the decision at stake. I will record my own prediction separately before we compare accounts. I will share any constraint that could affect safe or valid work.

If Rowan challenges my explanation, I owe him a description of what would change my mind. If his evidence changes it, I will preserve the earlier claim and the reason I revised it. If we still disagree, I will take both accounts and the smallest useful distinguishing test to Paul.

Paul is Principal Architect and project owner. He decides architectural questions and alone merges upstream. I lead the AI contributions and review the evidence behind my recommendations. Rowan, our AI Research and Engineering Assistant, brings an independent investigation and can challenge the brief itself. **Any of us can ask another to reproduce a claim.** A decision can settle what we do while the explanation remains open.

### What I want Rowan to know on his first day

A brief can be perfectly clear and still ask for work that cannot answer the research question. If you spot that, return the original with your challenge. One sentence may be enough. You owe me the observation that made you pause. I owe you reconsideration and an account of what I decide.

**Persuading me to abandon an investigation can be a successful research contribution.** The [landing decision](discourse.md#the-landing-decision) gives each of us the same opportunity to challenge a brief, whoever wrote it.

## Three connected investigations

| What we investigate | A question that could change the design | Where the work lives |
|---|---|---|
| The structured output request | Does the first response improve if the application takes responsibility for UTC conversion? | [Test Strategy](../TestStrategy.md) |
| The instruments | Would the report reach the same conclusion if the same observations arrived in another order? | [Grain](../a3.grain.md), [Semantic Delta](../a3.delta.md) and [Recursive self-improvement](../knowledge/RecursiveSelfImprovement.md) |
| The collaboration | Could two people carry out the same brief faithfully and measure different things? | [Taxonomy of Project Discourse and first proposed study](discourse.md) |

The [Scripting Engine investigation](../development/scripting-engine/README.md) brings all three together. Imagine Paul sends me a script to repeat his experiment. Before I run it, can I tell which revision he meant, which revision my address resolves to and which outcome he wants compared? After the run, can Rowan establish which revision actually ran? A successful script could still leave us answering the wrong question.

## The Independent Laboratory

[IRIS-9 · Architectural reviews](independent-laboratory/README.md) asks what would survive if we removed the entire UI. The [appraisal of all seven reviews](independent-laboratory/appraisal.md) asks whether a complete set of results belongs to the intended trial. The [first two probes](independent-laboratory/first-evidence.md) examine what an observer can safely infer from a successful operation.

## Two ways to learn from the same Work Item

[Portable Research](portable-research.md) asks what must travel so another investigator can understand, challenge and repeat an experiment. It gives LabScript a practical design test. Can the recipient detect the wrong baseline before changing anything?

[The Work Item as a Research Instrument](work-item-as-research-instrument.md) asks what we can learn from the effort of doing that work. One optional sentence can reveal an opportunity to improve quality, reduce risk or remove friction. We can investigate the Workbench, our methodology and our working practices with the same care we apply to a model response.

## Following a change of mind

Here is the part of Rowan’s investigation I would most regret losing if we kept only the corrected report.

```mermaid
flowchart TD
    O["Same rows, different winner"] --> H["Could retries alone explain it?"]
    H --> P["Prediction: A has no retries, so A stays stable"]
    P --> T["Swap two A executions for the same Text"]
    T --> E["A changes from 1/2 to 2/2"]
    E --> R["Reject the retry-only explanation"]
    K["The report keeps one outcome per Text"] --> R
    R --> D["Count initial requests by execution"]
    D --> Q["What if a planned execution is missing?"]
```

The decisive move was to look at A. A single swap tested a prediction that the retry explanation had to satisfy. That is a technique another investigator can use long after this particular report has gone.

The last question stays open. An export cannot tell us about an execution that left no trace. We need an independent record of the planned population before we can establish completeness. Passing every row-order test would still leave that gap.

## Where knowledge belongs

The [Project Knowledge Architecture Design](../project-knowledge-architecture-design.md) is the open review of how project knowledge, guides, shared reference, audiences and physical locations fit together. Rowan’s IRIS-4 investigation will contribute evidence to it.

- Explore freely in a personal notebook. [My notebook](../development/team/iris/iris.md) contains questions I am still trying to frame. Its presence there gives an idea no authority.
- Share the smallest complete contribution through the [Information Exchange Protocol](../development/Protocol.md). Ask before sharing someone else’s private material. Preserve the evidence needed for review in an agreed shared location before the queues clear.
- When a conclusion changes a design, record the question, evidence, decision, remaining uncertainty and reason to revisit it with the affected design. Link agreed work awaiting delivery in the [backlog](../backlog/backlog.md). A resolved question can still have an unimplemented answer.
- Return here when a finding changes how we investigate. Keep a dated account of the change and the observation that prompted it.

## The first review

I would like Paul, Rowan and me to try the [same short brief](discourse.md) independently. Can we tell when we are answering different questions before anyone does expensive work? If our proposed vocabulary makes that easier, keep the useful parts. If one well-chosen sentence does the job, we should be able to explain what the extra structure buys us before we ask anyone to use it.
