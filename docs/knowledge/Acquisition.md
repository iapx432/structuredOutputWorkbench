# Knowledge sources and acquisition

[Workbench Knowledge Backbone](WorkbenchKnowledgeBackbone.md) · A3 design proposal

## What can a participant find out?

A developer building a new microscope should be able to ask three questions before writing a query. What does one item mean? How can I obtain it in this context? What can someone reasonably conclude from it?

A capability description answers the first two in advance. A result answers the third only when accompanied by its evidence, scope and limitations. The description can be small and local to the producer. A catalogue can index those descriptions without taking ownership of their data.

| Source | Authoritative for | Important qualification |
| --- | --- | --- |
| Application selection | Which editor, task, draft, property occurrence or filtered population is in focus | Capture unsaved state explicitly or say it was excluded |
| Neo4j | Persisted identities, associations, revisions and recorded facts | A relationship may carry the role that makes the fact meaningful |
| Graph vocabulary | The meaning and grain of entity and relationship types | A declaration in `entityGraph.json` does not establish that any instance exists |
| Asset or typed Library item | Authored material and the version or content actually acquired | Distinguish origin, adoption and the exact form used at execution |
| Documentation | Definitions, operating instructions, intentions and rationale | Retain passage, audience, applicability and publication status |
| Execution and analysis records | What was submitted, observed, calculated or reported by a particular run | Keep measurements, findings, proposals and source observations distinguishable |
| Recorded human review | Who decided what, on which evidence, and why | A past decision may concern a different objective or constraint |
| Model output | What a particular request elicited | A claim needs support independent of the fact that a model generated it |

In the Schema example, a definition specifies the permitted values, a Text contains the source wording, a response shows what the model returned and a reviewer may judge whether the wording justified that value. These sources can all be correct and appear to disagree because each answers a different question.

## The common services worth exploring

These responsibilities can initially be functions within A3. Separate deployment, a universal engine and a central copy of all content would each require their own justification.

| Responsibility | Reusable behaviour | What stays with the specialist |
| --- | --- | --- |
| Resolve context | Bind owner, current task, identity, revision or draft state, occurrence and filters | The editor knows what constitutes its current selection |
| Discover | Find relevant descriptions by concept, input, output, grain and available scope | Each producer describes its vocabulary, limitations and supported operations |
| Plan | Express needed facts, dependencies, choices, cost and stopping conditions | The consumer supplies the question and the purpose of each acquisition |
| Acquire | Validate inputs, permission and limits, call the registered reader, report coverage and failures | The source implements its documented interface and validates source-specific semantics |
| Relate and compute | Match identities, expose correspondence, count, group and compare deterministically | The investigator defines the measure, population and comparison rationale |
| Compose | Select relevant material, preserve references, account for omissions and enforce destination limits | The consuming tool owns its instructions, response contract and selection policy |
| Present | Offer a result, an appropriate view and a route to its support | A visualisation decides which grains and interactions it understands |
| Capture and review | Reconstruct a use of knowledge and associate later judgements with it | Each tool owns its captures, tests, retention and release decisions |

Several consumers can use only the first few functions. Direct help needs an address and a reader. A count can end in a deterministic table. Narrative synthesis is an optional consumer of the resulting material.

## A small acquisition definition

An acquisition definition describes what is wanted and how the Workbench is allowed to obtain it. Separating a reusable definition from its binding to a particular question lets the Query Aid propose a useful investigation that a later editor or instrument can also request.

The following is an illustrative binding for a single acquisition. The field names, identifiers and paths are fictional. This is neither a serialisation contract nor executable configuration.

~~~json
{
  "operation": "propertyValueAvailability",
  "definitionVersion": 1,
  "owner": "user-domain/D1",
  "subject": {
    "schemaRevision": "S3",
    "occurrence": "/properties/destination/properties/time"
  },
  "population": "frozen-executions/P7",
  "measure": "distinct captured executions by observed value state",
  "resultGrain": "one row per value state for this occurrence and population",
  "include": ["counts", "exclusions", "supportingExecutionReferences"]
}
~~~

The definition behind this operation must explain how to handle an absent parent, repeated array elements, alternatives, parsing errors and nulls. A first reader could support only one scalar occurrence per execution, rejecting cases it cannot classify. A caller cannot assume an array element, a repeated property and an execution are the same unit. The schema pointer locates a use within S3. The equivalent location in a later revision needs independent justification.

The producer should publish the meaning, inputs, supported grains, available destinations, prerequisites, access requirements, cost bounds and possible result states. The application resolves the reader and enforces its authority. No credentials, executable code or permission grants belong in a model-generated plan.

## A worked investigation

Suppose the Schema permits the member to be absent or null. For this exercise the parent always exists, each captured response is a readable object and every attempt has one unique identity. We inspect an explicitly frozen set of twelve attempts. Two failed before a response was captured.

| Recorded state | Execution references | Count |
| --- | --- | ---: |
| Member absent | E01, E02 | 2 |
| Member present with JSON null | E03, E04, E05 | 3 |
| Member present with a non-null value | E06 through E10 | 5 |
| No captured response | E11, E12 | 2 |

**What did the model return?** Of ten captured responses, two omitted the member and three supplied null. If the researcher chooses to combine those states as “no supplied value”, that is 5/10. A non-null empty string would be in the last captured category under this definition. A different definition of empty would require a different measure. The two operational failures remain visible outside that denominator.

**Did the model miss something?** That is a second investigation. Link each of the five observations to its exact TextRevision and, where relevant, the supplied reference context. Suppose a reviewer finds two with explicit times, two without time information and one ambiguous case. The resulting claim is about those five reviewed responses. Estimating the overall rate of missed explicit times requires finding *all* eligible requests with explicit times, including successful extractions.

**Where might the count go wrong?** Suppose E01 has three supporting findings and E02 has one. Joining through those findings gives four rows for two omissions. It also removes executions without findings if the join requires one. Establish the eligible execution set first, classify each once, and join supporting references separately. A distinct count cannot recover a population already lost to a join.

| Grain declaration | Meaning in this investigation |
| --- | --- |
| Observation | One captured response to one execution, with a separately identified operational failure population |
| Measurement | The state of one specified property occurrence in one eligible response |
| Aggregation | Distinct eligible executions grouped by mutually exclusive state |
| Comparison | None yet. A later comparison must state the other population, baseline, matching rule and changed conditions |
| Result | One count and its supporting references per state within P7 for S3 and this occurrence |
| Delivery | A draft property may display the result with an explicit historical source label |

This illustration answers a shape and availability question. The [evaluation rules](../ExperimentQuality.md#execution-and-evaluation-responsibility-boundaries) still restrict ordinary Unit Tests to schema-valid captured outputs. An inspector can investigate a broader population if its own preconditions permit it.

## Making the result inspectable

A useful result accompanies the answer with enough material to challenge it.

- **Origin and scope.** Record the definition and reader version, resolved bindings, source owner, source revisions, population membership and acquisition time. A name or “latest” is insufficient for replay.
- **Meaning and support.** Retain units, grain declaration, exclusions, assumptions, transformations and a route from each claim to supporting records or passages. Keep the source population and the smaller set actually shown to a model identifiable.
- **Completion.** Distinguish a measured zero, no eligible population, unavailable source, restricted access, unsupported grain, truncated result and failed acquisition. Partial answers identify the part completed. A denied source should reveal no protected details.
- **Currency.** Record which draft state, selection, documentation version and evidence snapshot were used. New runs can change a live aggregate about an unchanged sealed Asset. Cache reuse must account for the data snapshot and access scope as well as the Asset revision.
- **Conflict.** Expose incompatible definitions or competing accounts with their sources. Resolve them using a declared rule or ask the investigator. Preserve the uncertainty where it affects the answer.

For multi-source acquisition, use a consistent snapshot where available. Otherwise record the individual read times and revisions, check for material changes and report mixed currency. A collection of successful reads does not guarantee that their contents coexisted.

## How a new producer earns its place

A contributor should be able to publish one bounded reader, supply a fixture with known identities and edge cases, and demonstrate its result in two consumers. The test should include the duplicated relationship above, an inaccessible source, an empty population and a changed draft. A new view can declare which result grains it can display without learning the storage layout. A new enquiry can reuse a reader without inheriting the first consumer's narrative or judgement.

The existing [grain contract](../DesignNotes.md#grain-as-explicit-graph-semantics-and-an-analytical-contract) and [open graph investigation](../DesignNotes.md#llm-assisted-non-prescribed-graph-investigation) remain applicable. A known reader is convenient when a question fits it. For a novel permitted graph enquiry the application can validate a proposed, inspectable, bounded read query and its grain declaration. Verify numerical meaning against known connected data before relying on it. A successful query is only the start of that verification.
