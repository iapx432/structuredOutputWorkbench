# Workbench glossary

**Structured Output Workbench · A3**  ｜  [A–Z index](#alphabetical-index) · [Current features](../../README.md) · [Terms that sound alike](#terms-that-sound-alike)

> “Get me to Coventry by nine.”
>
> A traveller gives us **Text**. The word “by” suggests a **deadline**. The **Schema** determines whether the answer has somewhere to express that distinction. **Semantics** tells us what the chosen field means. An **Experiment** lets us investigate whether the distinction survives.

Use the questions below to browse by task. If you already have a word in mind, open the [index](#alphabetical-index) or use **Ctrl+F**. Each entry has its own heading so you can link directly to a meaning.

## Browse by task

| What would you like to know? | Start here |
| --- | --- |
| Where am I working? | [Finding your way](#finding-your-way) |
| What has been checked? | [Connecting to the graph](#connecting-to-the-graph) |
| What belongs together? | [Defining a Domain](#defining-a-domain) |
| What part of interpretation am I designing? | [Choosing an Asset](#choosing-an-asset) |
| Which definition or version do I mean? | [Authoring and revising](#authoring-and-revising) |
| What exactly are we testing? | [Assembling an Experiment](#assembling-an-experiment) |
| What happened when the request ran? | [Reading a result](#reading-a-result) |
| Did the responses meet our criteria? | [Evaluating responses](#evaluating-responses) |
| What can we conclude? | [Making sense of evidence](#making-sense-of-evidence) |
| What might we change, and why? | [From outcomes to proposals](#from-outcomes-to-proposals) |
| What can the Workbench tell me here? | [Getting help and sharing knowledge](#getting-help-and-sharing-knowledge) |
| What travels, and what can change? | [Packaging and improving tools](#packaging-and-improving-tools) |

*Available* refers to the current A3 interface. *Design* and *proposed* entries explain vocabulary you may meet in the documentation before the corresponding features appear. The examples use an imaginary travel assistant.

## Terms that sound alike

| If you see… | Ask yourself… |
| --- | --- |
| [Graph schema](#graph-schema) or [Schema](#schema) | Am I checking the database or defining the model's answer? |
| [Ontology](#ontology), [Taxonomy](#taxonomy) or [Semantics](#semantics) | Am I describing the world, the language used about it, or the intended meaning of a field? |
| [Standards](#standards), [Policy](#policy) or [Guidance](#guidance) | Am I specifying a shared convention, a rule of behaviour or an approach to the task? |
| [Examples](#examples) or [Texts](#text) | Am I showing the model how to interpret, or supplying input to investigate? |
| [Active](#active-domain) or [sealed](#sealing) | Is this available to use, or is this particular edition fixed? |
| [Corpus](#corpus) or [evidence population](#evidence-population) | Am I counting selected inputs or the records produced by exercising them? |
| [Valid](#schema-validation), [completed](#evaluation-state) or [passed](#verdict) | Did the output fit the structure, did the check finish, or did the response meet my criterion? |
| [Impact](#impact) or [observed outcome](#outcome) | Am I looking at a proposed edit or evidence from a run? |

## Finding your way

*Available in A3*

A footer path such as `structuredOutputWorkbench.a3.domain.journeyAssist.asset.schema` puts you in the Schema collection of the Domain named *journeyAssist*.

### Workbench

The laboratory in which you design, exercise and investigate a capability that turns language into structured information.

**In practice** · The application as a whole. A3 is the current generation. A2 is the preserved earlier Workbench.

### Structured output

A response organised into named fields and values that another application can read. The project investigates how well those values represent what was meant.

**In practice** · The purpose of the Workbench. For “arrive by nine”, the distinction between a deadline and an exact time matters even if both fit the same field.

### Experimenter

The person deciding which capability to investigate, what counts as acceptable and what conclusions the evidence supports.

**In practice** · Throughout design and review. The Workbench supplies facilities for investigating those judgements.

### Working context

The particular place and task you are in, including the selected Domain and any more specific selection.

**In practice** · The header, footer and editor. Switching Domain changes which Assets, Texts and Experiments belong in view.

### Breadcrumb

The interactive path across the header. Each icon or name represents a place in the current working context.

**In practice** · Select an earlier part to return to it. Hover over a concept to learn its meaning, or a Domain name to read its saved Capability.

### Chevron

The small arrow beside a breadcrumb item. It opens a list of choices immediately below that point.

**In practice** · Use the arrow after the gem to switch from Schema to Semantics without retracing the path.

### Collection

A set of available choices at one place in the Workbench. Some choices are built in. Others come from your own work.

**In practice** · The Asset Types are built in. The Domain list contains the Domains you have created.

### Logical path

The readable address of the current working context, assembled from names and fixed path segments.

**In practice** · The footer. The same address can remain visible while the content of a draft changes.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Connecting to the graph

*Available in A3*

### Connections

The Workbench action that returns you to the connection and graph checks. Disconnect closes the connection separately.

**In practice** · The top right of the workspace. The Activity log records the sequence and outcome of connection and migration actions.

### Neo4j

The database system that stores the Workbench graph. An instance hosts databases. A3 connects to its dedicated database, `structuredoutputworkbench`.

**In practice** · On the opening screen, the connection URI gives the server address. The database name identifies the target within it.

### Graph

A way of recording individual things as nodes and their associations as relationships. A property records a detail such as a Domain name.

**In practice** · Domain data today. The wider design also uses relationships to trace an observation to its experimental conditions.

### Local settings

The connection details A3 remembers in this browser, separately from the records in Neo4j.

**In practice** · On this experimental build the saved password is readable in browser storage. Use a dedicated local account and keep sensitive material out of the Workbench.

### Cypher

The language used to query or update a Neo4j graph.

**In practice** · A migration script uses Cypher to change the database. An exploratory read query can use the same language to inspect evidence.

### Graph schema

The database structure and rules the application relies on, including constraints that keep Domain names unique.

**In practice** · Opening screen. This is the schema you check before entering the Workbench. The Schema under the gem describes a model response.

### Graph metadata

The record that identifies the graph as belonging to A3 and records the schema version reached.

**In practice** · Graph schema details. A non-empty graph with missing or inconsistent metadata needs investigation by the database administrator.

### Migration

A numbered change to the database structure. A3 checks the graph first. You explicitly apply outstanding migrations in order.

**In practice** · Use **Check graph schema** to inspect and **Apply graph migrations** to make changes. Opening an editor performs no migration.

### Applied version

The graph schema version recorded in the database. The available version is the highest migration supplied with this copy of A3.

**In practice** · An applied version of 1 and an available version of 2 leave one outstanding migration.

### Ready

The selected connection and graph have passed the required checks and the applied version matches the available version.

**In practice** · **Continue** opens the workspace. Ready describes the graph, independently of any Domain's activation state.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Defining a Domain

*Available in A3*

### Domain

One bounded application capability, with its own Assets, Texts and Experiments. A single product may need several Domains.

**In practice** · Choose the boundary that makes the work meaningful together. Capturing journey requirements and calculating a route could be separate capabilities.

### Domain Registry

The collection of named Domains in this Workbench.

**In practice** · Use **Create draft** to start a Domain. The count tells you how many exist. The breadcrumb lets you switch between them.

### Capability

What the application should be able to do.

**In practice** · Domain details. “Capture the traveller’s stated journey requirements.” This is also the description shown when you hover over the Domain name.

### Purpose

Why the capability is needed and what it enables.

**In practice** · Domain details. “Give the route planner enough information to find a suitable journey.”

### Scope

The responsibilities included in this capability.

**In practice** · Domain details. “Identify the destination and any arrival constraint expressed by the traveller.”

### Boundaries

Where this capability's responsibility ends, including work handed to another system or person.

**In practice** · Domain details. “The route planner calculates feasible routes and departure times.”

### Context

The wider situation in which this capability is used.

**In practice** · The optional Domain field. “A travel assistant used before booking.” For the material supplied to a model, see [Request context](#request-context).

### Identity

What lets you recognise the same thing over time. The physical identity is a generated identifier. The lexical identity is its stable human-readable name.

**In practice** · Domain identity and timestamps. An immutable Domain name remains reserved while the Domain is inactive.

### Draft Domain

A newly named Domain whose description is still being prepared. Its name is already fixed.

**In practice** · Domain details. Complete Capability, Purpose, Scope and Boundaries before activation.

### Active Domain

A Domain that has passed its activation checks and is available for normal work.

**In practice** · The green name in the breadcrumb and Active label in the picker. Activation says nothing about the readiness of a particular Experiment.

### Inactive Domain

A previously active Domain retained for read-only inspection. Its name stays reserved. Reactivation restores availability after the required checks.

**In practice** · Choose **Deactivate Domain** to withdraw it from normal use. Choose **Reactivate Domain** to bring it back.

### Save changes

Commit pending Domain descriptions to the database. Leaving an edited field normally saves it too.

**In practice** · If a save fails, the visible text may differ from the saved record. Retry save keeps your edit. Discard edits and reload abandons the unsaved text.

### Timestamps

Dates and times recording when the Domain was created or last updated.

**In practice** · Open Domain identity and timestamps to check the latest confirmed update. Earlier field values cannot be reconstructed from timestamps alone.

### Permanent deletion

Removal of an inactive Domain after explicit confirmation. A3 currently supports deletion only for a standalone Domain with no relationships.

**In practice** · Domain details. Check the exact Domain name before confirming. Deactivation is the reversible choice.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Choosing an Asset

*Available as navigation and editor previews*

**[Ontology](#ontology) › [Semantics](#semantics) › [Schema](#schema) › [Standards](#standards) › [Taxonomy](#taxonomy) › [Policy](#policy) › [Guidance](#guidance) › [Examples](#examples)**

### Asset

An identifiable piece of design material that helps determine how a model interprets input or expresses its answer.

**In practice** · The gem under a Domain. The current preview lets you explore the name and description fields. Leaving the type clears those entries.

### Asset Type

The kind of contribution an Asset makes. Its type tells you which questions to ask when designing it.

**In practice** · Open the gem's picker. The entries below follow its order. The order is a browsing aid, with no requirement to use every type.

### Ontology

The kinds of things in the Domain, the roles they can play and the relationships possible between them.

**In practice** · When deciding what exists. A journey can involve several places. Origin and destination are roles a place can play.

### Semantics

The intended meaning of a property or value and the limits of that meaning.

**In practice** · When deciding what belongs in a field. Does arrival time mean an exact time, a latest acceptable time, or either?

### Schema

The formal shape and constraints of the JSON response expected from the model. It describes properties, permitted value types, nesting and required members.

**In practice** · When deciding what the response can express. Can it distinguish an exact arrival time from a deadline?

### Standards

Shared requirements or conventions for expressing information consistently across designs.

**In practice** · When adopting an agreed representation, such as a 24-hour clock or latitude before longitude. The way a rule is enforced is a separate question.

### Taxonomy

The Domain's recognised vocabulary, classifications and the significance of terms in context.

**In practice** · When interpreting language. “By” can introduce a deadline in “by nine” or a mode of travel in “by train”. Recognising the word alone cannot settle its meaning.

### Policy

What a participant must, may or must not do under specified conditions.

**In practice** · Suppose the model may report a place type only when the Text states it. “Get me to Coventry” gives a name. Even if the model knows Coventry is a city, the Policy forbids adding that classification here.

### Guidance

Instructions for how the model can approach the task and check its interpretation.

**In practice** · Look for words that classify the named place. In “Get me to the city of Coventry”, the word “city” supplies the evidence required by the [Policy](#policy).

### Examples

Demonstrations that pair sample wording with the interpretation you want the model to learn from.

**In practice** · When showing how a distinction works. Pair “by nine” with a deadline and “at nine” with an exact time. A [Text](#text) plays a different role in an Experiment.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Authoring and revising

*A3 design*

| Response fragment | What you know |
| --- | --- |
| `{}` | The time member is absent. |
| `{"time": null}` | The member is present with an explicit null. |
| `{"time": "09:00"}` | A time is supplied. Its meaning still depends on the field definition. |

### Asset name

The stable name of the Asset within its Domain. The design reserves it across Asset Types, including inactive Assets.

**In practice** · Choose a name for the enduring Asset. Use its description to explain its purpose and revisions to evolve its content.

### Revision

One identifiable edition of something that can evolve, such as an Asset or Text.

**In practice** · A Schema can keep its name while revision 3 and revision 4 contain different definitions.

### Draft revision

An editable edition. The Asset design allows one outstanding draft for each Asset.

**In practice** · Changing a sealed Schema starts another draft. An active Asset can have a draft revision and older sealed revisions at the same time.

### Sealing

Fixing a validated revision so it can be referred to exactly. Further edits take place in another draft.

**In practice** · An Asset receives its next version number at sealing. Sealing an Experiment Revision fixes the conditions to use in its executions.

### Definition version

The edition of the Workbench's rules for editing and validating an Asset Type.

**In practice** · When reopening older work. Your Schema revision number describes your content. The definition version identifies the editor rules used to maintain it.

### Content hash

A fingerprint calculated from the consistently formatted content of a revision.

**In practice** · When checking whether two editions contain the same material. Equal content alone does not identify who created it or where it was used.

### JSON

A text format for structured information. Objects contain named members, arrays hold ordered items, and values can include text, numbers, booleans and null.

**In practice** · Reading a request or response. In `{"time":"09:00"}`, the member name is `time` and the value is a string.

### Property

A named part of an object. Its definition says what may appear there. A response shows the value actually supplied.

**In practice** · In an output Schema, `destination.time` identifies a nested field. A graph property such as a Domain name describes a stored entity.

### Value type

The kind of information a field permits, such as a number, string, object or array.

**In practice** · A clock time represented as `"09:00"` is a string. Its meaning and formatting convention need further explanation.

### Required

A rule that the containing object must include a particular member.

**In practice** · A required `time` member can still contain null if its permitted types allow it. See [Null](#null).

### Null

An explicit JSON value. An omitted member is absent altogether. An empty string is a supplied string of length zero.

**In practice** · Inspecting results. `{"time":null}`, `{}` and `{"time":""}` are three different observations.

### Schema-driven editor

An editor that uses a definition of the permitted content to decide which fields and checks to offer.

**In practice** · When editing a Schema Asset, two definitions are involved. The editor rules govern the Asset you are writing. Your output Schema governs the model's response.

### Enumeration

An explicit list of allowed values for a field.

**In practice** · A constraint type could permit only `exact` and `deadline`. Semantics explains when each choice applies.

### Import

Bringing existing material into a working context. The source format determines what can be brought in directly.

**In practice** · An example JSON response shows one possible answer. A Schema describes the set of answers allowed. A sample alone cannot establish every constraint.

### Clone

Create a separate working copy from existing material. The destination determines what receives a new identity.

**In practice** · Cloning a Domain creates an independent scope. Starting a draft from an earlier revision keeps the same Asset identity.

### Reference

A way of applying an existing definition at a particular place in a Schema, commonly written as `$ref`.

**In practice** · Origin and destination might use the same location definition. Each use has its own place and meaning in the containing structure.

### Property occurrence

One particular use of a property or definition in a structure.

**In practice** · When following evidence, check whether it concerns the origin's time or the destination's time, even if both share a definition.

### InterpretationProperty

A reusable pattern from A2 that groups a value with details such as confidence, interpretation status and clarification.

**In practice** · An optional design choice. A3 allows other response shapes. An instrument that needs a particular member must explain that prerequisite.

### Library

A collection of typed material that can be acquired and incorporated into another working context.

**In practice** · When reusing a definition or adopting a Standard. Record where it came from and which content was used. Library ownership and editing remain under discussion.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Assembling an Experiment

*A3 design · Texts and Experiments currently appear as empty collections*

**[Stimulus](#stimulus) → [Subject](#subject) → [Response](#response)**

Give the configured travel assistant a particular request and inspect what comes back.

### Experiment

A named investigation with a continuing purpose. Its revisions record particular experimental conditions.

**In practice** · Keep the investigation recognisable as you try alternative designs. Its Test Strategy can evolve independently.

### Experiment Revision

One edition of an Experiment. Its [Objective](../TestStrategy.md#why-this-revision-exists) says what you want to find out with this particular edition. Sealing preserves that intent and fixes the selected inputs, Asset revisions, model configuration and runtime rules.

**In practice** · When comparing results, identify the exact revision. Changing Guidance for the next run calls for a new experimental revision.

### Text

One named source of language to interpret. It could be a question, request, instruction or message.

**In practice** · Under the Domain's Texts collection. “Get me to Coventry by nine” is a possible Text. Earlier A2 material often says *Question*.

### Text Revision

The exact wording of a Text at a particular revision.

**In practice** · Select a sealed edition for an Experiment. A later correction leaves the wording used by earlier Executions intact.

### Corpus

The set of Text Revisions chosen for an Experiment Revision.

**In practice** · When deciding what the Subject will encounter. Repeating one Text ten times adds Executions while leaving the corpus size unchanged.

### Corpus role

The reason a particular Text Revision is included in this Experiment. **Core** covers central cases, **Extended** broadens coverage and **Outlier** probes unusual or difficult situations.

**In practice** · The same wording can be Core in one investigation and an Outlier in another. An Outlier designation makes no judgement about the response.

### Stimulus

The input presented to the system under test. Each Execution uses one selected Text Revision.

**In practice** · The first part of the Stimulus–Subject–Response frame. The corpus defines the available stimuli.

### Subject

The system under test, including the model, selected Assets and relevant configuration that together determine how the input is processed.

**In practice** · To study Guidance, hold the other parts of the Subject steady and vary the Guidance deliberately.

### Response

What the Subject actually returned for an input. It can include output that fails validation.

**In practice** · When inspecting a result, distinguish the returned content from the desired response shown in an Example.

### Ownership

Which entity or workspace a record belongs to. A dependency identifies something it uses.

**In practice** · A Domain owns a Text. Two Experiments can use the same Text Revision while assigning it different corpus roles.

### Asset role

The job a selected Asset Revision does in this particular Experiment.

**In practice** · An Experiment may select one particular edition of Guidance from several alternatives in the Domain.

### Pinning

Selecting an exact revision so that the reference keeps resolving to the same content.

**In practice** · When sealing an Experiment, “the latest Schema” is insufficient. Identify the particular revision used.

### Model configuration

The selected large language model (LLM) and settings governing how it is called. The provider is the service or software that runs it.

**In practice** · When comparing Experiments, check the model and settings as well as the Assets.

### Request context

The material supplied to help the model interpret the current input. It can include instructions, definitions, examples and facts about this invocation.

**In practice** · Inspect the assembled request to see what the model actually received. Merely belonging to a Domain does not put an Asset into every request.

### Static context

Material assembled for reuse across requests under the same conditions, such as selected Guidance and adopted Standards.

**In practice** · When checking which common instructions accompanied different Texts.

### Runtime context

Information supplied for a particular invocation according to the Experiment's rules. A reference clock can establish what “tomorrow” means.

**In practice** · Two runs can use the same rule and different clock readings. Check the actual value recorded for each run.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Reading a result

*A3 design*

### Request

The actual instructions, input, applicable response constraints and settings submitted to the provider.

**In practice** · When investigating a surprising answer, inspect the submitted material alongside the selected definitions.

### Execution

One invocation of the Subject against one Text Revision under one sealed Experiment Revision.

**In practice** · Four Texts exercised three times each give twelve Executions if every invocation is made. A failed invocation still matters.

### Batch

A set of Executions organised for a run. Repetitions exercise the same input more than once.

**In practice** · Compare repeated answers to see which interpretations vary. Count distinct Texts separately from invocations.

### Capture

A retained record of what was submitted, what returned or failed, and the conditions recorded at the time.

**In practice** · When reconstructing a result, check what the capture actually contains. A summary alone cannot reconstruct an entire request.

### Latency

The elapsed time between a request and the response point being measured.

**In practice** · Compare like intervals. Time to the first returned text and time to a complete answer can differ considerably.

### Token

A unit of text processed by a model. A single word can span several tokens.

**In practice** · When reviewing usage, distinguish input from output counts and check which portions of the request the provider includes.

### Operational failure

An operation could not complete, for example because the provider was unreachable.

**In practice** · An uncaptured response cannot be checked for JSON conformance. An evaluation that breaks during processing has no completed verdict.

### Schema Validation

Checking a captured response against the exact output Schema requested. **VALID** means it passed those rules. **INVALID** means at least one rule was violated.

**In practice** · After capture and before ordinary Unit Test evaluation. A valid answer can still misinterpret the Text.

### Validation finding

A record of a particular rule violation, including the affected location where available.

**In practice** · When diagnosing an invalid response. One response can produce several findings, so count affected Executions separately.

### Interpretation status

A value the model reports to describe its interpretation, if the chosen Schema asks for one. Possible meanings include resolved, incomplete or ambiguous.

**In practice** · A model can report uncertainty in fully valid JSON. Check the selected Semantics for the exact vocabulary.

### Confidence

A model's reported degree of confidence where requested. Its meaning depends on the definition used.

**In practice** · When reviewing outcomes, distinguish whether a confidence value was supplied from how accurate it proved to be.

### Clarification

A request for more information, or a flag indicating that the model considers more information necessary.

**In practice** · A traveller may have left the time of day unclear. A clarification flag and the question actually asked are separate observations.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Evaluating responses

*A3 design*

**Five eligible responses · five observations · one verdict**

If two observations fail under the initial evaluator, the evaluation can be `completed` with the verdict `FAILED`. All five observations belong to its result.

### Test Strategy

The Unit Tests and Groups through which the experimenter defines and organises their assessment of an Experiment.

**In practice** · You can refine how you assess captured evidence without changing the conditions that produced it.

### Unit Test

An experimenter-authored check of an acceptance criterion. The Experiment owns the test. A sealed test revision fixes the check and its evaluator.

**In practice** · A test can examine many eligible responses. A changed criterion requires a new test revision.

### Expression

A precise statement of a check. The initial design uses one exact string comparison, such as `schema.time.status = "resolved"`.

**In practice** · The left side is a logical reference to an attribute. Confirm that the selected Schema actually provides that attribute.

### Evaluator

The versioned component that interprets an expression, checks the evidence and determines the verdict.

**In practice** · Look here for comparison rules. Exact string equality treats a change in case or spacing as significant.

### Group

A named perspective that brings tests together. Groups may share tests or include other Groups.

**In practice** · A test can contribute to both completeness and consistency. Overlap alone should never multiply its evaluations.

### Originator

The person or team that contributed a test.

**In practice** · Use this to understand whose concern prompted the check. Group membership tells you which perspectives use it.

### Evidence population

The actual set of records selected for investigation. A frozen population retains its exact membership even if later runs add more records.

**In practice** · The corpus lists inputs. An evaluation population lists existing Executions. Check eligibility and exclusions before interpreting a score.

### Eligibility

The conditions a record must meet for a particular use.

**In practice** · The initial Unit Test design evaluates schema-valid captured responses. An instrument investigating invalid responses can use different criteria.

### Unit Test Evaluation

One application of a sealed test revision to a fixed population from one Experiment Revision, producing one overall verdict.

**In practice** · Inspect this record for the test, evaluator, population, individual observations and supporting result.

### Observation

One recorded check or measured fact at a stated level of detail. In the initial evaluator, each eligible Execution contributes one PASS or FAIL observation.

**In practice** · Open the observations to find which values explain the overall verdict.

### Evaluation state

How far the work has progressed. The evaluation can be pending, running, completed or failed operationally.

**In practice** · A completed evaluation can have a failed verdict. An operational failure may be retried as another attempt within the same evaluation.

### Verdict

The overall answer to the test. **PASSED**, **FAILED** and **NOT_EVALUABLE** distinguish success, a criterion violation and insufficient grounds to decide.

**In practice** · With the initial evaluator, one failing observation makes the verdict FAILED. The result contains the details supporting that verdict.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Making sense of evidence

*A3 design · examples from the earlier laboratory*

### Evidence

Material you can inspect to support or challenge a claim, including source wording, actual requests, responses and recorded checks.

**In practice** · Follow a summary back to the records it describes. A recommendation needs its own supporting evidence.

### Provenance

The history of where something came from and how it was selected, transformed or produced.

**In practice** · When two figures disagree, check their sources, revisions, population and method.

### Grain

What one item represents. A row might describe one Execution, one property in one response, or one rule violation.

**In practice** · Before adding counts, ask what is being counted. Three findings against one response represent one affected response.

### Grain declaration

An explanation of what was observed, what was measured, how observations were combined or compared and what one result represents.

**In practice** · For an aggregate or query, look for the population, exclusions, denominator and any baseline.

### Coverage

How much of the relevant population is represented. The denominator is the total against which a count or rate is reported.

**In practice** · If 8 of 10 attempts yield eligible answers and all 8 pass, both 8/8 and 8/10 matter. They answer different questions.

### Baseline

The chosen reference against which another result or design is assessed.

**In practice** · For a controlled comparison, identify the intended change and check what else differed between the two populations.

### Regression

Behaviour that became worse under an agreed criterion compared with the baseline.

**In practice** · An improved overall score can hide cases that used to pass and now fail. Inspect those cases directly.

### Analysis instrument

A facility that examines suitable evidence for a defined purpose and produces an identifiable result.

**In practice** · Check an instrument's prerequisites and limitations. An instrument may be useful even when another cannot run on the same evidence.

### Deterministic

A method guaranteed to give the same result with identical evidence, definition, configuration and environment. A probabilistic method can vary.

**In practice** · Repeating a model-assisted analysis may produce different findings even when the source responses are fixed.

### Visualisation

A view that helps you inspect or navigate evidence. A microscope focuses attention on a particular relationship or level of detail.

**In practice** · A Sankey diagram uses connecting bands to show flows. Read what each band counts before interpreting its width.

### Schema Evidence Map

A view relating source wording to properties and vocabulary matches. An evidence span is a particular stretch of the original text.

**In practice** · In the A2 reference instrument, repeated mapping shows how consistently a passage is associated with a property. Consistency alone cannot establish correctness.

### HIT and FIND

In the reference map, a **HIT** is one occurrence in the text. A **FIND** is a taxonomy term that matches that occurrence.

**In practice** · One occurrence can match several terms. An intersection with a property span shows overlap, leaving the intended sense open to investigation.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## From outcomes to proposals

*A3 direction · the first four stages draw on A2 experience*

**[Properties](#property) → [Outcomes](#outcome) → [Findings](#finding) → [Interventions](#intervention) → [Impacts](#impact) → [Proposals](#proposal)**

Read forward to develop an option. Follow the links in the evidence back to decide whether the option deserves a trial.

### Outcome

An observation of what happened for a particular property or Execution.

**In practice** · For “arrive by nine”, the model returned a time of 09:00. That observation alone leaves open whether the deadline was understood.

### Finding

An evidence-based observation about an interpretation difficulty or opportunity for improvement.

**In practice** · “The response preserves the hour but loses the distinction between a deadline and an exact arrival.” A reviewer can examine the basis for that claim.

### Finding category

The nature of the difficulty identified. A semantic finding concerns meaning, a structural one concerns shape, and a representation finding concerns how information is expressed.

**In practice** · A semantic difficulty might be addressed through Guidance. Category and target Asset answer different questions.

### Assessment

The record of examining a particular body of evidence with an analysis method.

**In practice** · An assessment with no findings tells you the material was examined. No assessment leaves that question open.

### Analysis run

One application of a particular method to an identified population of evidence.

**In practice** · A new analysis of the same responses can produce a new set of findings. Keep the method and evidence of each run identifiable.

### Finding pattern

A recurring or distinct form of finding, grouped so that similar observations can be examined together.

**In practice** · When reading counts, distinguish the number of patterns from the number of underlying findings and Executions.

### Underlying issue

A possible common explanation for one or more findings. A candidate is an explanation put forward for examination.

**In practice** · For the journey example, the design may have only one way to express several kinds of time constraint.

### Issue Group

A grouping of candidate explanations judged to describe the same underlying issue.

**In practice** · Inspect its members, the evidence for their association and the Interventions offered. Evidence for a group may leave the choice of Intervention open.

### Evidence role

The relationship an item bears to a claim. **Direct support** favours it, **contextual evidence** helps explain it and **counter-evidence** challenges it.

**In practice** · When inspecting an issue, count only genuine support as support. Look for the cases that contradict the proposed explanation too.

### Intervention

A possible response to an issue. It identifies a course of action and, where relevant, the part of the design that might need attention.

**In practice** · “Review how the Schema represents deadlines.” Several alternative responses can address the same finding.

### Disposition

The suggested course of action. **Change** recommends an alteration, **Monitor** recommends watching further evidence and **No change** recommends retaining the design.

**In practice** · Review an Intervention before deciding whether any edit is justified.

### Target Asset

The Asset considered a suitable place to address an issue.

**In practice** · Check which revision actually contributed to the relevant Experiment. Similar names alone cannot justify changing another Asset.

### Impact

An Intervention viewed from the affected Asset. An Impact shows the suggested before-and-after change and what else it might disturb.

**In practice** · Inspect the delta that would add a deadline field. Whether this helps is a question for a subsequent Experiment.

### Priority

How urgently an Intervention deserves attention. The proposed Impact display carries the highest related Intervention priority as a red, amber or green marker.

**In practice** · A high priority can coexist with weak evidence for a particular solution. Check the rationale before acting.

### Proposal

A coherent selection of changes presented for a specific decision, with its rationale, evidence and alternatives.

**In practice** · A Proposal could ask to trial the deadline field against the original Schema. A later release decision draws on the results of that trial.

### Judgement

A person's assessment of the evidence in light of the task, constraints and alternatives.

**In practice** · Record the reason for accepting, rejecting or deferring a Proposal so a future reviewer can understand the decision.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Getting help and sharing knowledge

*Tooltips are available · linked help and assistance are proposed*

### Tooltip

A brief explanation revealed on hover. A concept's tooltip explains its role. A named entity can show a useful detail about that particular item.

**In practice** · Hover over the Domain icon and then a Domain name. One explains the concept, the other reveals the saved Capability.

### Contextual help

A direct route from a control, form or process to a relevant passage of documentation.

**In practice** · The proposed blue circled question mark would open the explanation for the task at hand and preserve your place.

### Contextual Insight

Relevant information brought to the place where you are making a decision, with its source and scope visible.

**In practice** · A draft Schema could show earlier omissions for a related sealed revision. Check which revision actually produced the evidence.

### Design Buddy

An optional assistant that brings together the current task, definitions, relevant help and permitted experimental evidence to suggest what to consider.

**In practice** · When considering a required member, it could explain the consequences of still allowing null. The decision remains yours.

### Free Text Query Aid

A way to ask a question in ordinary language and examine how the Workbench obtained its answer.

**In practice** · “Which revisions omitted arrival time most often?” Check the chosen property, populations and meaning of “often” before comparing results.

### Acquisition

Obtaining information for an enquiry. An acquisition definition describes what to obtain, the sources to use and what each returned item will mean.

**In practice** · When checking an answer, inspect which records were requested, returned or excluded.

### Knowledge Backbone

The shared capabilities through which Workbench features can discover, obtain and present related knowledge while retaining its origin.

**In practice** · An editor, a query and an inspector could all draw on the same count and lead back to its evidence.

### Synthesis

An explanation assembled from several sources, such as documentation, measurements and earlier decisions.

**In practice** · When reading an assistant's answer, follow its references to distinguish an observed fact from a suggested explanation.

### Hypothesis

An explanation or prediction that can be put to a test.

**In practice** · “Adding a deadline field will reduce confusion between ‘by’ and ‘at’.” Decide what evidence would challenge that prediction before starting the comparison.

### Snapshot

A record of the particular state used at a point in time, including the relevant selection or content.

**In practice** · When an answer arrives after you edit a draft, check which snapshot the answer describes.

### Subscription

An expression of interest in updates relevant to a view or task.

**In practice** · A live view might signal that new evidence is available. A comparison pinned to a frozen population should keep its original figures.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Packaging and improving tools

*A3 design and research proposals*

### Release Package

The selected Asset content prepared for use in the wider application or platform.

**In practice** · Choose this when the intended recipient needs the interpretation design developed in the Workbench.

### Domain Package

A portable representation intended to move a Domain into another Workbench.

**In practice** · Consider this when another experimenter needs to continue the work. The precise package contents remain open.

### Manifest

A list identifying the contents and versions that belong together in a particular configuration or package.

**In practice** · When comparing releases, use the manifest to establish which definitions and dependencies changed.

### Tool release

An identifiable edition of an internal capability, with its own definitions, settings and dependencies.

**In practice** · A change to the Design Buddy's Guidance belongs to that tool's release history. It leaves your Domain's Guidance untouched.

### Re-evaluation

Applying a new or revised assessment to retained responses using a declared evidence population.

**In practice** · Use this when the question about existing evidence has changed and no fresh response is needed.

### Replay

Running a selected operation again using retained inputs and recording a new result.

**In practice** · Use this to investigate a reader, a request or a tool stage. A model can produce a different answer even with the same input.

### Controlled variant

A deliberately changed condition compared against a known baseline.

**In practice** · When testing new Guidance, check that the comparison holds the relevant Texts and other conditions steady.

### Held-out case

A case reserved for independent assessment and kept out of the material used to develop a candidate.

**In practice** · When reviewing a promising result, check whether the candidate was already tuned on those cases.

### Trial

A bounded period or scope in which an administrator authorises use of a candidate tool release.

**In practice** · Before wider adoption, examine benefits and regressions in the intended setting.

### Reversion

Selecting an earlier compatible release for subsequent work. Earlier requests and answers remain associated with the release that handled them.

**In practice** · When ending a trial, check which release is active for the next request. Decisions already acted on remain part of the history.

### Reflexive improvement

Using the Workbench's own experimental methods to investigate and improve its internal tools.

**In practice** · A Design Buddy change could be tested in an isolated Experiment, then proposed to an administrator for trial, adoption or rejection.

[↑ Browse by task](#browse-by-task) · [A–Z index](#alphabetical-index)

## Alphabetical index

Each link opens the relevant entry. Related labels and abbreviations may share one explanation.

[$](#index-symbols) · [A](#index-a) · [B](#index-b) · [C](#index-c) · [D](#index-d) · [E](#index-e) · [F](#index-f) · [G](#index-g) · [H](#index-h) · [I](#index-i) · [J](#index-j) · [K](#index-k) · [L](#index-l) · [M](#index-m) · [N](#index-n) · [O](#index-o) · [P](#index-p) · [Q](#index-q) · [R](#index-r) · [S](#index-s) · [T](#index-t) · [U](#index-u) · [V](#index-v) · [W](#index-w)

### Index symbols

[$ref](#reference)

### Index A

[A2](#workbench) · [A3](#workbench) · [A3GraphMetadata](#graph-metadata) · [Acceptance criterion](#expression) · [Acquisition](#acquisition) · [Acquisition definition](#acquisition) · [Activate Domain](#active-domain) · [Active](#active-domain) · [Active Domain](#active-domain) · [Activity log](#connections) · [Adoption](#library) · [Aggregation](#grain-declaration) · [Analysis instrument](#analysis-instrument) · [Analysis population](#evidence-population) · [Analysis run](#analysis-run) · [Applied version](#applied-version) · [Apply graph migrations](#migration) · [Array](#json) · [Assessment](#assessment) · [Asset](#asset) · [Asset name](#asset-name) · [Asset Revision](#revision) · [Asset role](#asset-role) · [Asset Type](#asset-type) · [Asset Type Registry](#asset-type) · [Attempt](#evaluation-state) · [Audit](#timestamps) · [Available version](#applied-version)

### Index B

[Baseline](#baseline) · [Batch](#batch) · [Boundaries](#boundaries) · [Breadcrumb](#breadcrumb)

### Index C

[Candidate issue](#underlying-issue) · [Capability](#capability) · [Capture](#capture) · [Change](#disposition) · [Check graph schema](#migration) · [Chevron](#chevron) · [Clarification](#clarification) · [Clone](#clone) · [Collection](#collection) · [Confidence](#confidence) · [Connect and test](#ready) · [Connection URI](#neo4j) · [Connections](#connections) · [Constraint](#graph-schema) · [Content hash](#content-hash) · [Context](#context) · [Context engineering](#request-context) · [Contextual evidence](#evidence-role) · [Contextual help](#contextual-help) · [Contextual Insight](#contextual-insight) · [Continue](#ready) · [Controlled comparison](#baseline) · [Controlled variant](#controlled-variant) · [Copy](#clone) · [Core](#corpus-role) · [Corpus](#corpus) · [Corpus role](#corpus-role) · [Counter-evidence](#evidence-role) · [Coverage](#coverage) · [Create draft](#domain-registry) · [Cypher](#cypher)

### Index D

[Data type](#value-type) · [Database](#neo4j) · [Database consistency error](#graph-metadata) · [De-duplication](#group) · [Deactivate Domain](#inactive-domain) · [Definition](#reference) · [Definition version](#definition-version) · [Delete Domain](#permanent-deletion) · [Delta](#impact) · [Denominator](#coverage) · [Dependency](#pinning) · [Description](#asset-name) · [Design Buddy](#design-buddy) · [Deterministic](#deterministic) · [Direct support](#evidence-role) · [Discard edits and reload](#save-changes) · [Disconnect](#connections) · [Disposition](#disposition) · [Domain](#domain) · [Domain name](#identity) · [Domain Package](#domain-package) · [Domain Registry](#domain-registry) · [Draft](#draft-domain) · [Draft Domain](#draft-domain) · [Draft revision](#draft-revision)

### Index E

[Editor schema](#schema-driven-editor) · [Eligibility](#eligibility) · [Empty string](#null) · [Enum](#enumeration) · [Enumeration](#enumeration) · [Evaluation state](#evaluation-state) · [Evaluator](#evaluator) · [Evidence](#evidence) · [Evidence population](#evidence-population) · [Evidence role](#evidence-role) · [Evidence span](#schema-evidence-map) · [Examples](#examples) · [Exclusion](#eligibility) · [Execution](#execution) · [Experiment](#experiment) · [Experiment Revision](#experiment-revision) · [Experimenter](#experimenter) · [ExperimentRevision](#experiment-revision) · [Expression](#expression) · [Extended](#corpus-role)

### Index F

[Fail](#observation) · [Field](#property) · [FIND](#hit-and-find) · [Finding](#finding) · [Finding category](#finding-category) · [Finding pattern](#finding-pattern) · [Free Text Query Aid](#free-text-query-aid) · [Frozen population](#evidence-population)

### Index G

[Grain](#grain) · [Grain declaration](#grain-declaration) · [Graph](#graph) · [Graph metadata](#graph-metadata) · [Graph schema](#graph-schema) · [Group](#group) · [GUID](#identity) · [Guidance](#guidance)

### Index H

[Held-out case](#held-out-case) · [HIT](#hit-and-find) · [HIT and FIND](#hit-and-find) · [Holdout](#held-out-case) · [Hypothesis](#hypothesis)

### Index I

[Identity](#identity) · [Immutable](#sealing) · [Immutable identity](#identity) · [Impact](#impact) · [Import](#import) · [Inactive](#inactive-domain) · [Inactive Domain](#inactive-domain) · [Inclusion](#group) · [Inspector](#visualisation) · [Instance](#neo4j) · [Instrument](#analysis-instrument) · [Interpretation status](#interpretation-status) · [InterpretationProperty](#interpretationproperty) · [Intersection](#hit-and-find) · [Intervention](#intervention) · [Invalid](#schema-validation) · [Issue Group](#issue-group) · [IssueGroup](#issue-group)

### Index J

[JSON](#json) · [JSON Schema](#schema) · [Judgement](#judgement)

### Index K

[Knowledge Backbone](#knowledge-backbone)

### Index L

[Language model](#model-configuration) · [Latency](#latency) · [Lexical identity](#identity) · [Lexical path](#logical-path) · [Library](#library) · [LLM](#model-configuration) · [Local settings](#local-settings) · [Local storage](#local-settings) · [Locality](#working-context) · [Logical path](#logical-path) · [Logical reference](#expression)

### Index M

[Manifest](#manifest) · [Measure](#grain-declaration) · [Member](#property) · [Microscope](#visualisation) · [Migration](#migration) · [Model configuration](#model-configuration) · [Model profile](#model-configuration) · [Monitor](#disposition)

### Index N

[Neo4j](#neo4j) · [No change](#disposition) · [Node](#graph) · [Not evaluable](#verdict) · [Notification](#subscription) · [Null](#null)

### Index O

[Object](#json) · [Observation](#observation) · [Observed outcome](#outcome) · [Omitted](#null) · [Ontology](#ontology) · [Operational failure](#operational-failure) · [Originator](#originator) · [Outcome](#outcome) · [Outlier](#corpus-role) · [Output Schema](#schema) · [Outstanding migrations](#applied-version) · [Owner](#ownership) · [Ownership](#ownership)

### Index P

[Pass](#observation) · [Permanent deletion](#permanent-deletion) · [Physical identity](#identity) · [Picker](#chevron) · [Pinned revision](#pinning) · [Pinning](#pinning) · [Policy](#policy) · [Priority](#priority) · [Probabilistic](#deterministic) · [Prompt](#request) · [Property](#property) · [Property occurrence](#property-occurrence) · [Property path](#property-occurrence) · [Proposal](#proposal) · [Provenance](#provenance) · [Provider](#model-configuration) · [Publish–subscribe](#subscription) · [Purpose](#purpose)

### Index Q

[Question](#text)

### Index R

[RAG](#priority) · [Rationale](#judgement) · [Re-analysis](#analysis-run) · [Re-evaluation](#re-evaluation) · [Reactivate Domain](#inactive-domain) · [Ready](#ready) · [Reference](#reference) · [Reference clock](#runtime-context) · [Reference context](#runtime-context) · [Reflexive improvement](#reflexive-improvement) · [Regression](#regression) · [Relationship](#graph) · [Release Package](#release-package) · [Repeat](#batch) · [Repetition](#batch) · [Replay](#replay) · [Representation](#finding-category) · [Request](#request) · [Request context](#request-context) · [Required](#required) · [Researcher](#experimenter) · [Response](#response) · [Result](#verdict) · [Retry](#evaluation-state) · [Retry save](#save-changes) · [Reversion](#reversion) · [Revision](#revision) · [Rollback](#reversion) · [Run](#batch) · [Runtime context](#runtime-context)

### Index S

[Sankey](#visualisation) · [Save changes](#save-changes) · [Schema](#schema) · [Schema Evidence Map](#schema-evidence-map) · [Schema Validation](#schema-validation) · [Schema-driven editor](#schema-driven-editor) · [Scope](#scope) · [Sealed revision](#sealing) · [Sealing](#sealing) · [Semantic](#finding-category) · [Semantics](#semantics) · [Snapshot](#snapshot) · [Span support](#schema-evidence-map) · [SSR](#stimulus) · [Standard](#standards) · [Standards](#standards) · [Static context](#static-context) · [Static context package](#static-context) · [Status](#interpretation-status) · [Stimulus](#stimulus) · [Structural](#finding-category) · [Structured output](#structured-output) · [Subject](#subject) · [Subscription](#subscription) · [SUT](#subject) · [Synthesis](#synthesis) · [System under test](#subject)

### Index T

[Target Asset](#target-asset) · [Taxonomy](#taxonomy) · [Test Strategy](#test-strategy) · [Text](#text) · [Text Bank](#text) · [Text corpus](#corpus) · [Text Revision](#text-revision) · [TextRevision](#text-revision) · [Timestamps](#timestamps) · [Token](#token) · [Token use](#token) · [Tool release](#tool-release) · [Tooltip](#tooltip) · [Trial](#trial)

### Index U

[Underlying issue](#underlying-issue) · [Unit Test](#unit-test) · [Unit Test Evaluation](#unit-test-evaluation) · [Unit Test instance](#unit-test-evaluation) · [Unit Test Revision](#unit-test) · [UnitTestEvaluation](#unit-test-evaluation)

### Index V

[Valid](#schema-validation) · [Validation failure](#validation-finding) · [Validation finding](#validation-finding) · [Value type](#value-type) · [Variant](#controlled-variant) · [Verdict](#verdict) · [Visualisation](#visualisation)

### Index W

[Workbench](#workbench) · [Workbench Knowledge Backbone](#knowledge-backbone) · [Working context](#working-context)

[↑ Browse by task](#browse-by-task) · [Terms that sound alike](#terms-that-sound-alike)

## Further reading

The following A3 design records explore the ideas behind the user vocabulary.

- [The journey from Domain to review](../Workflow.md)
- [Evaluation criteria, observations and verdicts](../ExperimentQuality.md)
- [Evidence and laboratory instruments](../AnalysisWorkspace.md)
- [How knowledge returns to a design decision](../knowledge/PointOfUse.md)
- [How the Workbench could improve its own tools](../knowledge/ReflexiveImprovement.md)
