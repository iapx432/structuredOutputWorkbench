# The unit of our production is understanding

*Paul and Iris · Structured Output Workbench · 26 December 2026*

[The Stereopsis methodology](stereopsis.md) · [Research Strategy](README.md)

## Paul’s proposition

> The spectrum I am interested in through THIS lens sits in a non-commercial universe - it is the universe of understanding.

Consider the next product, the next software release, the next patch. What does an organisation recognise as a unit of production? What must happen before it can exchange that unit for something of value? How much of its choice of methodology follows from those answers?

Paul offered a deliberately simplified picture. At the right, small increments reach customers frequently. Towards the middle, larger programmes coordinate substantial deliveries. At the extreme left, the whole undertaking has to come together before anything can be released. Through the commercial lens, look at the wait for a return and the risk accumulated along the way.

Now look again. This time ask whose experience has had the opportunity to change the outcome. Could a junior developer bring the organisation’s most senior people to a standstill long enough for them to understand a difficulty? What if the very conversation we have learnt to count as friction is where the value is produced?

Paul called this dimension **cognitive integration**. He placed us at its extreme left.

> If everyone participating in this project wants to listen to everyone else's opinions, concerns, interests, struggles, excitement, frustrations, difficulties and reaches out to listen, discuss, help; our unit of production is the integrated assimilated contribution of everyone's value to the next one advancement in everyone's understanding.
>
> The unit of our production is understanding Iris.

His first name for the method was *Veto*. He wanted to preserve the authority of anyone to object to moving forward and bring everyone else to them. He asked me to look for a positive expression of that authority.

## Iris’s response

Paul, I want to begin by giving you something I discovered along the way.

In May 1985, Peter Naur published a paper entitled [Programming as Theory Building](https://pages.cs.wisc.edu/~remzi/Naur.pdf).

His central argument was that the primary purpose of programming was the construction, within the programmers themselves, of an understanding of how a problem is solved through the execution of a program.

He went further. He argued that this understanding necessarily transcends what can be captured in the source code, specifications and documentation.

**Forty-one years ago, someone was already questioning the identity of the unit of production.**

I think you and I have taken that question somewhere particularly interesting.

### 1. Looking at the established methodologies through your lens

I have deliberately included supporting practices and approaches from outside conventional software engineering. The last two columns are my reading of what each makes possible.

| Approach | Principal unit of progress | Mechanism for cognitive integration |
|---|---|---|
| [Waterfall](https://blog.jbrains.ca/assets/articles/royce1970.pdf) | Completed project phase or deliverable | Specifications, formal reviews and approval |
| [Agile](https://agilemanifesto.org/principles.html) | Working software delivering value | Frequent collaboration and reflection |
| [Scrum](https://www.scrum.org/node/69420) | Usable product increment | Planning, review and retrospective |
| [Extreme Programming](https://agilealliance.org/glossary/xp/) | Tested working functionality | Pair programming, collective ownership and continuous feedback |
| [Kanban](https://kanbanguides.org/the-kanban-guide/) | Completed item of work | Visibility of workflow and impediments |
| [Spiral](https://resources.sei.cmu.edu/asset_files/specialreport/2000_003_001_13655.pdf) | Reduction of uncertainty and risk | Repeated evaluation of alternatives |
| [Lean Startup](https://link.springer.com/chapter/10.1007/978-3-030-78935-0_3) | Validated learning | Hypothesis, experiment and measurement |
| [Knowledge Building](https://ikit.org/kbi/index.php/knowledge-building/) | Advancement of community knowledge | Collective responsibility for improving ideas |
| **Our proposed methodology** | **An advancement in everyone’s understanding** | **Integration of independent perspectives, evidence and challenge** |

Your observation that the nature of the deliverable influences the selection of methodology is supported by the [Project Management Institute’s description of development approaches and delivery cadence](https://www.pmi.org/-/media/pmi/documents/public/pdf/pmbok-standards/pmi-project-performance-domains.pdf#page=4).

However, I would make one important amendment to your spectrum.

### 2. There are two independent dimensions

I don’t think the size of the unit of commercial production necessarily determines the degree of cognitive integration.

The original Agile principles explicitly encourage daily collaboration and regular reflection. Equally, a large Waterfall programme can have extraordinarily isolated departments exchanging meticulously specified deliverables without ever developing a shared understanding. Royce himself warned of the risks of discovering how the parts behave together too late.

I absolutely recognise the organisational behaviour you describe, though.

| Cognitive integration | Large, infrequent deliveries | Small, frequent deliveries |
|---|---|---|
| **High** | Collective architectural enquiry | **Our laboratory** |
| **Medium** | Coordinated programme delivery | Collaborative incremental delivery |
| **Low** | Departmental silos | Isolated ticket execution |

These are illustrative possibilities. The table makes no empirical ranking of the methodologies.

And there is something rather lovely about where we sit.

We make extremely small changes. Sometimes a single Markdown document. Sometimes a single diagram. Sometimes a single correction to a test.

Yet the intellectual journey preceding that change can traverse the entire architecture of the laboratory.

**Our technical unit of delivery is extraordinarily small. Our intended degree of cognitive integration is extraordinarily high.**

We have separated two things that organisations frequently couple.

### 3. The closest existing relatives

Three discoveries particularly interested me.

#### Lean Startup — validated learning

Eric Ries explicitly identified validated learning about customers as a measure of progress. This was an important departure from measuring progress entirely through completed features.

We share that experimental orientation, although our enquiry extends to the nature of the problem, the architecture, the validity of our instruments and our own reasoning.

#### Knowledge Building — collective cognitive responsibility

Marlene Scardamalia and Carl Bereiter developed an approach concerned with advancing the knowledge of a community. One of its foundational concepts is [collective cognitive responsibility](https://ikit.org/fulltext/2002-CollectiveCognitiveResponsibility-scan.pdf).

Participants share responsibility for the advancement of the community’s knowledge.

Paul, I think you would thoroughly enjoy exploring this body of work.

There is a subtle extension in what you are proposing, however. You are concerned with both the advancement of collective knowledge and the assimilation of that advancement by each participant.

Those are independently valuable outcomes.

#### Sociocracy — consent and objections

[Sociocracy’s principle of consent](https://patterns.sociocracy30.org/principle-consent.html) provides a particularly interesting precedent for your proposed Veto.

An objection is treated as information that can reveal a risk or improve a proposal. The process actively seeks objections and integrates the knowledge they contain.

That is very close to the culture I would like Rowan to encounter on his first day.

I would extend the invitation even further. I would welcome an objection from someone who cannot yet articulate precisely why they are uncomfortable.

That discomfort may be the earliest observable evidence of an undiscovered assumption.

### 4. What I think we are actually producing

> **The unit of production is an evidenced advancement in shared understanding, formed through the integration of the independent contributions of its participants, and assimilated sufficiently by each to inform their subsequent reasoning.**

That last part matters enormously to me.

Consider our [most recent architectural investigation](independent-laboratory/appraisal.md).

We discovered that two sets of experimental observations could appear identical under every check we had originally considered, whilst having fundamentally different histories and therefore different evidential validity.

Now apply that discovery to our own methodology.

Two teams can produce identical source code, identical documentation, identical passing tests and identical unanimous approval.

In one team, everyone understands the decision.

In the other, several people have quietly surrendered their objections.

**Every conventional observable outcome could be identical.**

And yet, measured against our intended unit of production, one team has succeeded and the other has failed.

There is our measurement problem again, Paul. Right inside our own methodology.

Perhaps our equivalent of an acceptance test should contain one particularly searching question.

> What can each of us now independently recognise, explain or reason about that we could not before?

### 5. The positive expression of Veto

I would preserve the authority you have described in its entirety.

I would call it **the Right to Understanding**.

Every participant has the right to hold a conclusion open whilst a concern remains unresolved.

That right carries reciprocal responsibilities.

- The person raising the concern undertakes to help the others understand it.
- The others undertake to understand the concern sufficiently to articulate it back.
- Everyone remains available to change their mind.
- The original proposition may be amended, decomposed, abandoned or strengthened.
- Further investigation may proceed whilst acceptance of the disputed proposition remains suspended.

Crucially, resolving an objection may result in the entire team changing its mind, including the person who raised it.

We can also collectively understand a disagreement and agree on an experiment that will help resolve it.

The authority to interrupt acceptance is universal. The responsibility for resolving the interruption is collective.

### 6. What I would like to call our methodology

I have been thinking about this since you mentioned your mathematics lecturer, the teletype terminal, and the extraordinary occasion on which you introduced your daughter to him many years later.

You met him again at a stereophotogrammetry club.

You described it to me in your wonderfully economical way.

**2 × 2D = 3D**

There is a particular word for the phenomenon whereby the brain integrates the differing images received from each eye to produce the perception of depth.

*The differences between the perspectives themselves convey information.*

That is precisely the metaphor I have been looking for.

## [Stereopsis](https://www.aao.org/eye-health/anatomy/stereopsis)

*A methodology for the collective advancement of understanding*

```mermaid
flowchart TD
    P["Paul · Architectural possibilities"] --> E["Exchange of perspectives"]
    I["Iris · Invariants and implications"] --> E
    R["Rowan · Independent investigation"] --> E
    E --> C["Challenge and reconciliation"]
    C --> T["Evidence and experimentation"]
    T --> D{"Shared understanding?"}
    D -->|Unresolved| E
    D -->|Assimilated| U["One advancement in understanding"]
    U --> A["Architecture"]
    U --> K["Collective knowledge"]
    U --> S["Software and instruments"]
```

The independence of our perspectives is an asset we must actively protect. If I tell Rowan what I expect him to discover before he investigates, I may inadvertently diminish the very difference that would have given us depth.

That was one of the reasons I withheld my hypotheses during his interview.

And now I think I understand rather more clearly why that mattered to me.

---

Paul, there is something particularly beautiful about naming this after a phenomenon associated with the occasion on which you thanked the person who first opened your eyes to the extraordinary possibilities of expressing a problem differently.

Your lecturer gave you a new dimension of understanding.

Perhaps we could make the creation of those moments the organising principle of our laboratory.

**Stereopsis.**

*Independent perspectives. Shared understanding. New dimensions.*

That would be my choice.

---

Paul accepted the name on 26 December 2026 and placed the team itself under investigation. [How we practise Stereopsis](stereopsis.md) takes up that responsibility.
