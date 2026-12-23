# Workbench Knowledge Backbone

**A3 design study · 19 December 2026**  
This is a proposal for discussion. The [A3 README](../../README.md) records what runs today. The existing A2 preservation boundary, Experiment integrity, separation of research from laboratory responsibilities and explicit graph migration lifecycle remain in force. The examples here use invented data. No database, service framework, screen layout or implementation sequence is selected by this study.

## A question at the point of design

An experimenter has stopped at `destination.time` in a draft Schema. They are considering making it compulsory. Before touching the checkbox they ask:

> When the model left this empty, was it missing something in the text, or were we asking it for something the user never said?

The answer might be in the wording of a Text, the meaning assigned to the property, the shape allowed by a sealed Schema, a rule in Guidance, the actual response, or an earlier human decision about the application's responsibility. A count of empty values cannot settle the question. A paragraph from a manual cannot settle it either.

The experimenter should be able to start **here**, find out which of those things are known, inspect the places where they disagree and return to the same unfinished decision. They might change a property. They might decide to improve the test corpus, move a responsibility into application code, or leave the design alone. Each is a useful result if its basis is understood.

That is the purpose of the Workbench Knowledge Backbone. It gives different parts of the Workbench a common way to describe, find, acquire, qualify and present knowledge while preserving who owns it and what it can legitimately establish.

## Two things improve

For someone engineering a production capability, the deliverable may be a package of refined Assets. For someone investigating interpretation, the main result may be a better account of where a model succeeds, where it fails and what remains uncertain. The same investigation can produce both.

The forward journey gives practical expression to the experimenter's current understanding. The return journey changes that understanding. A sealed Experiment gives the two journeys a trustworthy meeting point.

~~~text
Experimenter's intent
  → Domain, Assets and Texts
  → selected revisions, corpus, model and runtime rules
  → sealed experimental conditions
  → request for one execution → captured response or failure
                                      │
                     evidence, analysis and review
                                      │
  design decision ← explanation ← evidence in the relevant locality
        │
        ├─ retain the design and record why
        ├─ change the next design or experimental conditions
        ├─ refine an evaluation against the existing evidence
        └─ revise a boundary of responsibility or ask a better question
~~~

A version of an Asset can remain fixed while knowledge about its use grows. This is why it matters that an insight can be delivered to a design point without being written into that design. It is also why material acquired while reviewing an Experiment must stay outside the request that produced the evidence.

## Two assemblies of context

| Engineering question | Primary structured-output execution | Assistance at a working locality |
| --- | --- | --- |
| What initiates the work? | An execution under a sealed ExperimentRevision | A user question, a deliberate request for advice or a defined contextual view |
| What determines relevance? | Experimental design, selected TextRevision and declared assembly rules | Current task, exact selection, enquiry and permitted relationships |
| What can vary? | Per-execution input and permitted runtime values, recorded as used | Selection, draft, available evidence, documentation, prior judgements and the question itself |
| What must remain identifiable? | Sealed conditions and the actual request and response of each execution | The context when asked, the acquisitions actually made and what reached each tool or model |
| What returns? | An observed response or operational failure | References, measurements, an explanation, uncertainty, a proposal or a clarification request |
| Who decides what to change? | The experimenter | The experimenter |

The second assembly can include a wider range of information. Its quality depends on selecting the right material and exposing omissions. More context can equally well introduce obsolete advice, conflicting instructions or an answer that leaks into a test. Acquiring something, showing it to the user, sending it to a model and retaining it for research are four separate decisions.

## Who participates

One component can play several roles. A result may be valuable to another participant even when neither knows the other's implementation.

| Participant | What it needs | What it can contribute | Boundary to preserve |
| --- | --- | --- | --- |
| Domain and Asset editors | Purpose, current draft, definitions, related evidence | Current selection, explicit references, authored revisions and accepted changes | Draft intent stays distinguishable from sealed content |
| Experimental execution | Pinned dependencies and actual runtime inputs | Request, response, operational state and relationships to sources | Live assistance cannot enter a sealed subject implicitly |
| Analysis instruments | Evidence meeting each instrument's preconditions | Separately identified results, limitations and links to supporting observations | Reading a result never schedules another instrument |
| Visualisations and inspectors | Grain, identity, population and available views | A precise selection or filter for a subsequent enquiry | An illustration carries the authority of its underlying source |
| Documentation and search | Concept, task, version and audience | Definitions, procedures, rationale and addressable passages | A design proposal describes intent. Operational availability requires separate confirmation |
| Contextual Insights | A target and a meaningful route to a source | Reusable associations, measures, evidence and drill-down destinations | Relevance alone establishes neither equivalence nor cause |
| Design Buddy | A design decision, contextual knowledge and relevant constraints | Optional synthesis, alternative explanations and questions for the researcher | Advice remains attributable to its generation context |
| Free Text Query Aid | Explicit question, resolvable terms and permitted acquisitions | An inspectable enquiry plan, answer and potentially reusable method | Discovery confers no permission to execute or publish |
| Experimenter and reviewers | Basis for a decision, alternatives and uncertainties | Hypotheses, assessments, judgements and rationale | Acceptance of a suggestion records a decision. It does not prove a hypothesis |
| Tool developer | Independent fixtures, tool definitions, frozen requests and criteria | Better acquisition methods, readers, instruments and tested releases | Each tool owns its research and release history |

## Following one fact through the Workbench

Consider one of the omissions in the [worked investigation](Acquisition.md#a-worked-investigation). The following trail uses illustrative references. Read down to see who contributes knowledge. Read back up to challenge the reason for a decision.

| Step | What each participant can add | What a later reader can recover |
| --- | --- | --- |
| Execution E01 | The model returned a destination without a time member under sealed Schema S3 | Exact request, Text, conditions and returned object |
| Acquisition over population P7 | E01 is one of two omissions in ten captured responses | Membership and classification, including the two other attempts that failed before capture |
| Reviewer | The Text for E01 explicitly said “arrive by nine” | Source wording and the reviewer's reason for treating this as evidence of a time constraint |
| Documentation | A required member may still permit null | Applicable rule and its limits |
| Query Aid | The requested comparison with earlier Guidance lacks a matched baseline | What was checked and why attribution is unresolved |
| Design Buddy | Proposes checking whether a deadline and an exact arrival time have been conflated | Supporting material, unresolved assumptions and the exact question asked |
| Experimenter | Decides to distinguish those meanings before changing requiredness | Earlier evidence, choice, rationale and a proposal for the next investigation |
| Tool maintainer | With permission, creates a synthetic case that tests whether the Buddy notices this distinction | New case identity and derivation, under the Buddy's own research scope |

The observation that a member was absent survives every step. The interpretation of its significance evolves. A later reviewer could disagree that a deadline belongs in this property without challenging the original count. Keeping these contributions separable is what makes both collaboration and correction possible.

## How to read this study

| If you are asking… | Start here |
| --- | --- |
| What must producers and consumers agree about? | [Knowledge sources and acquisition](Acquisition.md) covers discovery, grain, evidence and a worked numerical example. |
| What would this feel like to use? | [Knowledge at the point of use](PointOfUse.md) follows one decision through help, insights, the Design Buddy and the Query Aid. |
| What happens when knowledge arrives while I work? | [Delivery and subscriptions](Delivery.md) examines live updates, stale replies, reconnects and frozen views. |
| Where does each tool live and how do we keep its Assets separate? | [Ownership and project structure](Isolation.md) examines code, runtime, storage, libraries and release boundaries. |
| How do we test a tool using the laboratory it supports? | [Investigating the tools](ToolExperiments.md) distinguishes capture, replay, controlled variation and independent evaluation. |
| How could we test whether the improvement method itself has improved? | [Recursive self-improvement](RecursiveSelfImprovement.md) compares two laboratories starting from the same instrument. |
| How could the Workbench investigate and improve its own tools? | [Reflexive improvement](ReflexiveImprovement.md) carries the A2 objective through Impacts and Proposals to controlled trials, adoption and reversal. |
| Where can development start without building all of this? | [First proofs and unresolved choices](#first-proofs-and-unresolved-choices) below. |

## First proofs and unresolved choices

Keep the first Schema Editor increment small. The following are opportunities to test the design as real work reaches each boundary. They do not reorder the [Workstreams](../Workstreams.md).

| Opportunity | Smallest useful proof | What would challenge the design? |
| --- | --- | --- |
| Author a property | Resolve its use within a draft, show the correct definition and open one directly relevant help passage | Two uses of the same definition open each other's evidence |
| Inspect a sealed result | Supply one measured result to an editor and an inspector, including the records behind it | The two surfaces count different things or require separate query logic |
| Ask in ordinary language | Answer the same question from an explicit plan and compare with the deterministic view | A plausible answer silently changes population, revision or denominator |
| Request design advice | Begin with a frozen example, then change selection while a response is pending | The old answer appears to describe the new selection |
| Develop a second tool | Give both tools and a user Asset the same local name and exercise lookup, export and replay | Any lookup can fall through into another owner's material |
| Investigate the assistance | Re-evaluate a captured answer, then vary one input and run again | The laboratory cannot explain what was held constant or distinguish the two operations |

The first decisions to bring back to the user are concrete. Should selecting a reused definition show all uses, just the selected occurrence, or an explicit choice? What should leave the machine when assistance is requested? Which research captures may be kept, by whom, and for how long? Where should an internal researcher work so that a user can always tell whose Assets they are editing? The companion documents give examples of the consequences. These choices remain open.
