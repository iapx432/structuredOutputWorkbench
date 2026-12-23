# Workbench UI design principles and capability discovery

**Status (2026-12-18):** Living A3 visual-architecture design record. The design principles and discovery approach below are agreed direction. The compact interactive breadcrumb is agreed and first implemented for Domain navigation. The wider inventory, deeper scope relationships and workspace layouts remain under discovery.

## 1. Purpose

The Workbench is a laboratory, not a succession of unrelated forms. Its experimenter may configure interpretation assets, build and run Experiments, inspect execution evidence, operate instruments, compare results, pursue an unexpected finding, and review the resulting knowledge. The amount and grain of information presented can change considerably between those activities.

A3 is a new implementation, not a new understanding of the problem. A2 is both a working reference and a source of experience about cognitive load, the information produced by experimentation, inspection facilities, analytical controls and the spatial demands of laboratory instruments. Retain those lessons without assuming every A2 implementation or layout should be reused. A2 is sealed; A3 documentation and implementation evolve independently under `a3/` without changing the A2 reference. See [A2 preservation boundary](DesignNotes.md#a2-preservation-boundary).

The immediate objective is to discover a coherent visual architecture for the whole Workbench before investing in a local navigation or layout convention that later capabilities would have to inherit. The existing Domain Registry is a useful implemented facility and test of persistence/lifecycle; it is not a template for the entire application.

## 2. Agreed design principles

| Principle | Consequence for the design |
| --- | --- |
| Information density earns its space | Every permanently occupied area must justify itself by the information, orientation or interaction it provides. Dense does not mean cluttered or indiscriminately small. Seek high useful information density, appropriate interaction density and low cognitive load. |
| Expressive, consistent visual grammar | Related concepts should have recognisable visual cues, alignment, hierarchy, selection, lifecycle and availability conventions. A style is successful when it helps users understand and act, not merely when it looks polished. Do not repeatedly explain what an established visual cue already communicates. |
| Design for growth | Consider collections at several scales (one, ten, hundreds of entries), depth of containment, long names and much larger result populations. A feature should not permanently consume more navigation space merely because more instances exist. This is a design test, not a commitment to implement all scaling mechanisms immediately. |
| Space belongs to the current work | Higher and wider contexts remain meaningful without claiming permanently expanded screen areas. An editor, evidence comparison, graph view or new microscope should be able to acquire the horizontal and vertical space its purpose requires; an unrelated menu or panel must not unnecessarily constrain it. |
| Accessible is not the same as simultaneously visible | Information, actions, context and explanations can remain readily accessible without every component being permanently on screen. Decide what must coexist visually for each activity and what may be disclosed on demand. |
| Hierarchical depth without forced spatial cost | A user must be able to compress meaningful branches of information at multiple levels, not merely collapse a linear series of leaf panels. Collapsed representations should retain useful summaries and preserve the ability to inspect lower-level evidence. |
| Self-explanation and documentation complement each other | Use visual grammar, accurate labels and state indicators for immediate comprehension; local contextual explanations for meaning, prerequisites and consequences; durable documentation for underlying concepts, rules and techniques. Do not fill the workspace with repetitive prose or require users to read a manual just to recognise the current context. |
| Behavioural consistency | Where responsibilities permit, transfer learnt conventions for selection, edits, persistence feedback, validation, lifecycle, disabled actions, progress, inspection, destructive actions and help across the Workbench. Local differences must have a reason rooted in the activity. |
| Extensibility through coherence | A developer adding an independent microscope, visualisation or other capability should inherit useful conventions for context, navigation, workspace allocation, inspection, feedback, explanation and documentation, rather than create another small application inside the Workbench. |

The principles operate together. For example, a large evidence visualisation can legitimately occupy most of the workspace if comparison requires simultaneous visibility; reducing it in order to preserve a permanently large ancestor menu would sacrifice investigative value for a layout convention.

### Information density and cognitive load are independent design dimensions

Review them separately. **How much useful information does this space convey?** Then ask **how much work does the user have to do to understand it and act?** Count the places they must look, the facts they must remember and the meanings they must infer.

Consider a researcher editing a Schema who wants to check which Domain they are working in. The breadcrumb already gives the Domain name, its place in the hierarchy and a lifecycle cue. Hovering over the name reveals its Capability. The adjacent chevron offers a way to explore. A single glance can answer the first question. The researcher decides whether to pursue the next one.

An extra phrase can also *reduce* effort. **Purpose** Required · *Why this capability is required* helps a newcomer distinguish Purpose from Capability while both fields are visible. The explanation remains useful after the placeholder disappears. It earns its space by removing a decision the user would otherwise have to make from memory.

### Decide what should be present, available or discoverable

Choose the level for each piece of information **at the current point of use**. Start with the question the user is trying to answer.

| Level | User’s question | Design choice | Workbench example |
| --- | --- | --- | --- |
| **Present** | What do I need to see while I work? | Keep it in view alongside the task. | The breadcrumb identifies the current Domain. The field label explains what belongs in Purpose. |
| **Available** | I know what I want to check. How do I get it here? | Provide a direct way to reveal a known detail without losing the current work. | Hover over the Domain name to read its Capability. |
| **Discoverable** | What else is here that I might not know to ask for? | Offer a recognisable invitation to explore. Show meaningful choices with enough explanation to choose among them. | Open a breadcrumb chevron or type a dot in the address to discover valid children and their meanings. |

The same information can move between levels. At `[{ domain }]`, the researcher may be comparing update times across Domains. The collection view puts those timestamps side by side with status and identity. On opening one Domain, its timestamps remain available in the details while the list gives way to the editor. The breadcrumb still lets the researcher discover other Domains.

**Review a proposed instrument with a real task.** Ask a newcomer to find an unfamiliar option and an experienced researcher to compare two results. Watch for a value they have to memorise while switching views. That value may deserve to be present on both sides of the comparison. If a panel stays open solely to remind them where they are, see whether an existing cue could carry that information instead.

Keep information needed to prevent an irreversible mistake visible at the decision. A warning about permanent deletion belongs beside the confirmation action. Colour and hover can reinforce meaning, and essential information must also be reachable by keyboard and without relying on colour alone.

### Developer ecosystem

A future developer who forks the repository to create a microscope should be able to concentrate on its investigative purpose and evidence requirements. The surrounding Workbench should already provide meaningful context, understandable entry and navigation, conventions for obtaining space, hierarchical inspection, progress and result feedback, and discoverable documentation. The instrument still owns its specific requirements, interpretation and output contract.

Extensibility is an outcome of discovering durable patterns from real Workbench capabilities, not an instruction to construct a general plugin platform, generic UI framework or instrument-chaining system before those requirements are understood. The degree of common infrastructure and the implementation interfaces remain open.

## 3. Lessons to carry forward from A2

| Observed experience | Design question for A3 |
| --- | --- |
| The A2 Analysis page was running out of workspace as modes, buttons, panels, inspection areas and information needs accumulated. | What information and controls are essential to the active investigation, and which can be revealed when needed without losing access? |
| Experiment execution exposed large LLM interaction records. Individual request components could collapse, but the Request as a whole could not; scrolling remained substantial. | Can each meaningful containment level be disclosed/compressed independently, with summaries at its own grain? |
| Evidence inspection often needs several related records and comparisons. | Which items must be simultaneously visible and aligned, and which can be inspected progressively? |
| Execution and analysis can be long-running, with intermediate evidence worth examining. | How do operational state, Run/Pause/Stop, progressive evidence and inspection coexist without imposing permanent spatial costs? |
| Analysis instruments produce different kinds of information, from property outcomes through findings and interventions to character-aligned evidence mapping. | How do we let different instruments acquire useful space and choose appropriate local controls while sharing navigational and explanatory conventions? |
| The first A3 Domain list includes individual rows and a permanent creation form. This is workable for the current small collection but exposes the risk of a sidebar growing with entity counts. | Which depths of navigation should have persistent representation? Which selection and management activities should emerge in the current workspace? |

An example of the hierarchical disclosure opportunity, not a specified UI component:

```text
Execution 12                         Completed · schema valid
  Configuration                      collapsed
  LLM interaction                    expanded
    Request                          collapsed
    Response                         collapsed
  Schema validation                  passed · collapsed
  Unit Test observations             collapsed
Execution 13                         collapsed
```

The summary of a collapsed branch should describe its own grain and state; it must not confuse counts of requests, Executions, observations or verdicts. Disclosure affects presentation, not the evidence retained or the identity of the underlying objects.

## 4. Establish the working contexts before prescribing the UI

The design question is whether the Workbench can be organised around a **hierarchy of working contexts, with capabilities available at the levels where they are meaningful**, rather than around a hierarchy of activities alone.

Distinguish these concepts:

- **Graph containment and dependency:** authoritative identity and relationships, described in [DesignNotes.md](DesignNotes.md). An object knows its immediate owning context; dependencies (such as a pinned AssetRevision) do not change its ownership.
- **Working context:** the locality in which the experimenter operates, with relevant inherited selections or constraints and the specificity of the current work.
- **Feature / capability:** what the user can do (maintain, author, run, inspect, compare, investigate, visualise, report, learn). A capability may be meaningful at several localities.
- **Workflow:** the path through activities, including iteration and return to earlier decisions; see [Workflow.md](Workflow.md). Temporal order and prerequisites do not establish a parent-child scope relationship.

The Domain is the outer unit of experimental containment and a valuable orientation point on entry: the experimenter can understand the available scope of work before narrowing their attention. That does not mean every Domain description or ancestor control must continue occupying space once the user works at a narrower locality. The current Domain Registry's behaviour does not settle the future landing interaction.

A genuine parent-child working context would provide useful inherited specificity: entering an Asset context may already determine its Domain; entering an Execution context may determine the ExperimentRevision and hence its stable Experiment and Domain. The user should not have to repeatedly specify already established context. This must respect the exact frozen identities used by evidence, not silently substitute the latest revision.

Peer contexts introduce a different choice. An Experiment comparison may need two or more exact ExperimentRevisions, rather than being inherently subordinate to one Experiment. A graph visualisation may be invoked with a Domain, Asset, Execution or broader graph as its starting context. An independent inspection of the graph for its own sake is a valid activity, not necessarily a stage of an Experiment or an Analysis instrument.

**Discovery rule:** decide whether a relationship truly represents inherited context, peer alternatives, an additional selected input or just a convenient navigation link. Do not force all cross-cutting capabilities or multi-entity investigations into one parent scope.

## 5. Interactive breadcrumb: agreed initial navigation convention

A breadcrumb is a conceptually dense visual metaphor for expressing locality. If a useful hierarchy of contexts emerges, one compact line can communicate a substantial amount of specificity while leaving the workspace available to the activity.

For illustration only (the actual hierarchy, labels and depth are not settled):

```text
Workbench › journeyAssist › Experiments › Baseline › Executions › Execution 12
```

A breadcrumb that merely records the route travelled would miss much of the opportunity. Explore a breadcrumb that shows the current context and exposes available peers and alternative child contexts at each relevant segment (for example, on hover, with an equivalent accessible click/keyboard interaction). This could allow movement:

- up to a broader context;
- down to discover meaningful child activities or entities;
- across to a peer within the same context;
- across at an ancestor, switching a wider context without manually retracing the route.

For example, a user examining an Execution may want to switch to a peer Execution, an alternate Experiment or another Domain. Changing an ancestor may change or invalidate more specific selections; how compatible selections and activity state are retained needs examination.

The same visual metaphor could potentially support Asset maintenance, Experiment Execution, independent graph exploration and an analytical microscope, without requiring separate permanent menus for each. The workspace beneath it could adapt to the actual task. The first Domain-level implementation evaluates this convention while the complete capability inventory is still being discovered; do not adopt a fixed deeper hierarchy, mandatory navigation depth, permanently visible sidebar, or fixed workspace layout now.

The Windows Explorer example is useful because navigation can occur both in the left tree and in the right folder pane. The question is not simply whether persistent navigation and entity management are separate. It is how much depth belongs on each surface, how burden is transferred between them, and where overlapping access to peers or children is valuable. A breadcrumb may change this balance substantially. It is not a reason to copy an existing commercial interface or to remove useful local collection controls.

### Representative property disclosure

Where an entity appears by name or icon, use the opportunity to expose meaningful information about the entity itself without requiring navigation or permanently occupying workspace. A tooltip should reveal a representative property rather than merely repeat an already visible name. Choose the property according to the entity's nature and the user's context; do not put every property into one tooltip. A stable descriptive/declarative Domain is particularly well suited to this: its Capability statement explains what it is for. Dynamic entities such as Experiments may need a different representative summary, to be agreed as their capabilities are designed. The breadcrumb component receives descriptive information from its context provider; it need not know which entity property was selected. Use confirmed data, not uncommitted editor text. The Domain breadcrumb and its named child choices reveal the same Capability statement, with a clear indication when a draft has not yet defined one.

For a Workbench-defined concept or collection (rather than a named entity instance), a tooltip should teach its meaning, what it influences, and, where useful, how it differs from neighbouring concepts. The same description should be discoverable on both the breadcrumb locality and its picker option, including through accessible descriptions. Carry forward A2's distinction between intended behaviour, structural conformance, semantic correctness and observed evidence. A concise explanatory narrative enables passive learning without consuming permanent workspace. Explanations of intended conceptual roles are not claims that every corresponding capability is implemented; availability remains explicit in the workspace itself.

### Agreed conventions and first working localities

Use a persistent, horizontally scrollable breadcrumb in a compact two-row application header beside the logo. Concept icons belong to the concepts rather than their host components; carry across the edited A3 assets, use the same icon wherever it improves recognition, and disclose the concept name on hover and through accessible labels. Icon-only contexts are appropriate when their familiar icons provide sufficient knowledge compression. All of an icon's bounding rectangle must respond to interaction, not just its painted vector strokes. SVGs are independent 24 × 24 assets named `icon-{type}-{name}.svg`, with reusable `#glyph` geometry. Domain uses a generic rounded-corner square outline. Assets uses a single gemstone, representing the thing of value rather than its container or financial value.

Click a locality's icon or name to navigate directly to it. Its adjacent right chevron exposes available children as a scrollable overlay, changing to a down chevron while open. Each ancestor's child selector allows branch switching without first navigating back. Once the breadcrumb fulfils Domain selection, the duplicate Domain list earns no additional space; retain the collection count and actions in a compact row and give the editor the freed width. Reuse the lifecycle palette in picker rows with compact badges, preserving the established visual language without increasing their normal height. In the breadcrumb path itself colour the named entity text according to its confirmed lifecycle state (green active, amber draft, muted inactive); do not allocate an additional status badge or box. The concept icon remains independent of state. Whether drafts occur only at the leaf is a discovery hypothesis, not a lifecycle rule; show each locality’s actual state, including any draft-under-draft contexts that may prove meaningful. Use the same component for fixed Workbench-defined child contexts and graph-derived user-named instances; do not fabricate unimplemented destinations. Lists should use the authoritative source appropriate to each context.

| Journey / current locality | Available child options | Source | Implementation |
| --- | --- | --- | --- |
| {Domain icon} | Named Domains | Graph, Domain Registry | First implementation |
| {Domain icon} › journeyAssist | Assets, Texts, Experiments | Workbench-defined capabilities | All three collection contexts available; Texts and Experiments empty pending persistence |
| … › {Assets icon} | Supported Asset Types | Asset Type Registry | Initial type navigation implemented; content definitions pending |
| … › {Semantics icon} | Named Semantics Assets | Graph, scoped by Domain and type | Empty type context and identity-editor preview; persistence pending |
| … › journeySemantics › revisions › 1 › semantic term | Exact revision and its content | Graph and revision content | Explore deepest meaningful locality; exact semantics remain open |

Explore the full depth before imposing navigational limits. The collection and instance localities are both useful: a fixed type icon communicates the concept and a user-provided name identifies the instance. Logical and physical paths should be copyable and resolvable in future, using immutable lexical names and physical IDs; see [DesignNotes.md](DesignNotes.md#physical-and-lexical-identity-navigable-locality). Copy/paste, path syntax, named Asset/revision navigation and package encoding remain future work. The initial Asset Type picker contains icons and names; only icons occur in the path. This extends the breadcrumb convention without introducing additional permanent navigation or deciding the type content models.

### Contextual Insights and the Design Buddy

At every significant design or investigative locality, consider what related knowledge would be valuable at that point. This extends representative-property disclosure from a compact tooltip to arbitrarily rich, deliberately discoverable information without forcing it all into the permanent chrome. The architecture is recorded in [DesignNotes.md](DesignNotes.md#contextual-insights--locality-centred-knowledge-2026-12-18). The breadcrumb and logical path establish the user's current context; they need not encode every relationship through which related knowledge becomes available.

Generic visualisations should be aligned with their information grain and potentially invocable or linkable wherever that information has value. Allow the user to move from a summary into its source evidence, or from an analysis to the relevant design locality, without duplicating a permanent navigation mechanism or confining the visualisation to an inadequate panel. Cross-link significant design surfaces and relevant documentation/search: the user should be able to learn what a concept is, discover the evidence relating to it, inspect the evidence at the appropriate grain and return to the design activity.

The envisaged Design Buddy is a generic, collapsible narrative panel at the bottom of significant design contexts, with a subtle notification bubble when the LLM response has arrived. It can offer locality-aware synthesis or recommendations from Contextual Insights and meaningful links to evidence, visualisations, related design and documentation. It should earn its screen space and remain optional; raw evidence, deterministic views and contextual knowledge must be accessible independently of the LLM. This is an experience goal rather than an agreed screen specification or requirement for every editor. Invocation, input selection, progress/error states and behaviour across locality changes are to be designed concretely before implementation.

### Contextual documentation and delivery

The [point-of-use study](knowledge/PointOfUse.md) explores a familiar small blue circled question mark at relevant forms, processes, controls and concepts. Open an addressable explanation while preserving the user's working context. Keep help, direct evidence and optional generated assistance individually accessible. [Delivery and subscriptions](knowledge/Delivery.md) considers when new information should appear, when to signal availability and how to keep a late response associated with its original locality. The study leaves the viewer, transport and interaction details open.

## 6. Living feature/capability inventory

Start with the following working inventory drawn from the agreed directions and A2 experience. It is a sequential list of questions to examine, not an agreed set of screens, menus, user roles or parent scopes. Add, split, combine or refine rows as we learn more. 'Administration', 'experimentation' and 'analysis' describe kinds of activity, not accounts or security roles.

| Feature / activity family | Capability 1 | Capability 2 | Capability 3 | Capability 4 |
| --- | --- | --- | --- | --- |
| Workbench administration | Connection management | Graph schema administration | Workbench/provider configuration | |
| Domain maintenance | Create and describe | Lifecycle management | Clone | Controlled deletion |
| Asset maintenance | Create/import | Edit/validate | Revision inspection and management | Seal |
| Text management | Create and edit | Revision management | Inspect usage | |
| Experimental design | Configure Experiment | Compose exact AssetRevision dependencies | Text corpus and assignments | Test Strategy |
| Experiment Execution | Run/Pause/Stop | Monitor progress | Inspect LLM interactions | Inspect Schema validation |
| Experiment quality | Define Unit Tests/Groups | Evaluate | Inspect observations | Review verdicts |
| Experiment comparison | Compare exact configurations | Compare outcomes | Examine differences | Trace to evidence |
| Lab Equipment Stack 1 (A2 reference instrument rack) | Properties | Outcomes | Findings | Interventions / provenance |
| Schema Evidence Map | Map source evidence | Repeat sampling | Examine span/character support | Visualise mapping |
| Standalone graph visualisation / exploration | Navigate graph entities | Follow relationships | Inspect properties | Explore provenance |
| Wider cross-Experiment views and reports | Aggregate outcomes | Asset evolution | Primary Facts | Longitudinal reporting |
| Review / knowledge development | Form hypotheses | Review user judgements | Appraise interventions | Examine responsibility partitioning |
| Documentation and contextual help | Conceptual understanding | Technical reference | Instrument manuals | Local explanation |

References: [Workflow.md](Workflow.md), [AnalysisWorkspace.md](AnalysisWorkspace.md), [ExperimentQuality.md](ExperimentQuality.md) and [DesignNotes.md](DesignNotes.md). Inventory labels remain provisional even where the underlying activity is established. In particular, the A2 reference rack is `PROPERTIES → OUTCOMES → FINDINGS → INTERVENTIONS`, not a universal Analysis pipeline. Visualisations present and expose evidence; they are not automatically Analysis instruments. A context's presence alone does not satisfy an instrument's evidence preconditions.

## 7. Scope-discovery matrix

A second matrix should capture the answers that emerge from examining individual capabilities. The following is a deliberately incomplete illustrative seed, with scope levels to refine; Text, Unit Test, exact revisions and other meaningful contexts must be considered as we reach their capabilities.

| Capability | Workbench | Domain | Asset | Experiment / exact revision | Execution |
| --- | --- | --- | --- | --- | --- |
| Graph schema administration | K | | | | |
| Maintain a Domain | ? | ? | | | |
| Maintain Assets | | ? | ? | | |
| Design / configure Experiment | | ? | | ? | |
| Execute Experiment | | ? | | ? | |
| Compare Experiments | ? | ? | ? | ? | |
| Inspect execution evidence | | ? | | ? | ? |
| Operate Stack 1 instruments | | ? | | ? | ? |
| Schema Evidence Map | | ? | ? | ? | ? |
| Explore the graph | ? | ? | ? | ? | ? |
| Analyse Asset evolution across Experiments | | ? | ? | ? | |
| Wider cross-Experiment reports | ? | ? | ? | ? | |
| Contextual explanation / documentation | ? | ? | ? | ? | ? |

**Legend:** K = known context (graph schema administration is Workbench-level and separated from operational execution); ? = question/possible entry context to investigate, not an approved allocation; blank = not yet examined or not presently suggested, **not** a prohibition. A single cell does not specify eligibility, a physical page, navigation placement, ownership or a required visual component. A capability may have more than one meaningful entry context with different inherited information, or require additional selections.

The matrix is not intended to manufacture completeness. We will update it one question at a time. For example:

- An Experiment-specific consistency investigation may inherit an exact ExperimentRevision/evidence population, whereas cross-Experiment comparison may inherit a Domain and then require a selected population of ExperimentRevisions. Neither placement is final.
- A graph explorer might work from several starting localities without being several fundamentally different features. We should discover what contextual information and mobility the user needs before deciding.
- An Asset-focused longitudinal investigation may need exact AssetRevisions and the Experiments that use them. Following that dependency is not a change in graph ownership.

## 8. Sequential questions for each examined capability

Use concrete examples and the working inventory to accumulate comparable answers. The questions are prompts for discussion, not a required implementation schema or a checklist that must be completed before each small UI change.

| Aspect | Question to examine |
| --- | --- |
| Purpose | What is the experimenter actually trying to accomplish? |
| Scope / locality | At what level(s) is the activity meaningful? Are these peers, nested contexts, or additional inputs? |
| Inherited context | What can already be known, including exact identities or revision/evidence references? |
| Additional context and prerequisites | What must still be selected or supplied, and why? |
| Context mobility | What broader, peer, alternative child or linked context might the experimenter want to reach? What must change or be retained? |
| Information and grain | What summaries, entities, evidence and provenance must be accessible, and at what grain? |
| Simultaneous visibility | Which information and controls must be visible together? Which may be hierarchically disclosed or accessed on demand? |
| Operational behaviour | Is the user authoring, executing, monitoring, inspecting, exploring, reviewing or combining those behaviours? |
| Feedback and explanation | What status, limitations, validation, progress, contextual help and deeper documentation are needed? |
| Growth and extension | What happens at larger collection sizes/depths? What conventions could another developer reuse for a related capability? |

Record agreed findings, unresolved aspects and tensions in the matrices. Cross-cutting patterns should emerge from this investigation and inform later visual architecture and implementations, not the reverse.

### Common and activity-specific UI needs to investigate

The following are starting points from A2 and the discussion, not assigned controls or pages.

| Common capability candidates | What the user needs |
| --- | --- |
| Orientation, navigation and selection | Know where I am, what context applies, what is selected, and what other work is available. |
| Hierarchical disclosure and inspection | Reach relevant evidence or detail without paying its full screen-space cost when collapsed. |
| Status, feedback and contextual actions | Know what is persisted, valid, available, in progress or failed, and what can be done in the current locality. Prefer compact status-line indications over large permanent context banners where appropriate. |
| Contextual explanation and documentation | Understand relevant meaning, limits, requirements and consequences, with access to deeper reference material. |
| Workspace allocation | Give each activity sufficient space and expose relevant adjacent information when needed. |

| Activity examples | Particularly important needs to examine |
| --- | --- |
| Administrative and maintenance work | Controlled connection/schema changes, collection management, lifecycle and validation, revision-aware authoring. These are different responsibilities even when both are informally called administration. |
| Experimental design and execution | Assemble and inspect the exact configuration and readiness, then operate Run/Pause/Stop, monitor progress and inspect captured protocol or validation evidence. No decision has been made about whether design and execution share the same visual context or surface. |
| Analysis, comparison and independent visualisation | Scope/evidence-population selection, access to provenance, appropriate spatial arrangements (e.g. wide aligned comparisons, dense outcome tables, graph navigation), instrument-specific operating controls and progressive inspection. |
| Review and knowledge development | Relate findings, evidence, hypotheses, historical decisions and possible interventions without confusing the experimenter's judgement with a laboratory result. |

A common capability being available does not require a permanently visible control. Each row should be tested against the actual context and information needs as its constituent capabilities are examined.

### Schema Editor design discovery

The Schema Editor is a repeatedly used engineering surface for evolving an information representation, not just a JSON constructor. Efficiency, reliability, understandability and protection of experimental history are central. The aim is a world-class engineering experience while implementing an achievable first workflow. Examine the following questions one at a time rather than treat all as initial implementation requirements:

1. What is the Schema responsible for expressing, and what should be expressed by Semantics, Ontology, Taxonomy, Guidance or other Assets instead?
2. For what different reasons does the experimenter enter the editor (creation, inspection, learning, correction, exploration, comparison, refinement)?
3. What must the experimenter understand about an existing Schema before confidently changing it?
4. Which errors can the Workbench prevent, which can it identify, and which require the experimenter's judgement? Distinguish structural validity, provider compatibility and experimental suitability.
5. How can hierarchical structures, reusable definitions and relationships remain navigable at useful density without sacrificing editing space?
6. What would make changes efficient and safe, particularly with sealed revisions and explicit comparison?
7. Which incoming Contextual Insights vectors are useful at each Schema design locality, including feedback from experimental outcomes and interventions?
8. What can be known about the relationships between the Schema and its associated Assets?
9. How can documentation, visualisations and the Design Buddy support thinking without taking over decisions?
10. Which capabilities are essential in V1 and which belong to the longer-term vision?

Start with the normal create/edit/validate/seal and revisit workflow in [Workflow.md](Workflow.md#2-establish-the-target-schema). Keep the future opportunities visible but do not require them before the first concrete editor can be used.

## 9. Collaboration and design decisions

For cross-cutting choices where the project has not yet invested in one direction, present the actual opportunity and trade-off in concrete, accessible language, using practical examples. Establish shared premises, identify legitimate alternatives and their consequences, and invite the experimenter's perspective before committing a direction.

Do not present a partially settled design disguised as a question. If disagreement or apparent mutual incomprehension arises, examine the differing premises before settling surface alternatives. In particular, keep the discussion at the Workbench visual-architecture level while that level still offers useful insights; do not prematurely narrow it to an isolated local choice (such as whether Experiment design and execution are different screens).

Record the decisions in the living documentation so future implementation and developers can inherit them independently of conversation history.

## 10. What remains open

- The complete activity/capability inventory, terminology and scoped relationships.
- Whether the discovered contexts form a useful navigation hierarchy and where cross-context or multi-selection activities fit.
- Deeper breadcrumb semantics, peer/alternate-child discovery, depth, long names/overflow, keyboard/accessibility acceptance and behaviour when wider context changes.
- The appropriate balance of common navigation, local lists/trees, orientation, status lines, workspace panels and task-specific controls.
- Which controls and information should be shared across activities and which belong only to individual instruments/authoring surfaces.
- When and how to introduce common extension conventions based on actual capabilities.

The first Domain-level breadcrumb implementation is an incremental test of the agreed convention. Continue discovery using the matrices before implementing deeper navigation. No graph schema change or wholesale routing replacement is implied.

### Header and logical locality footer (2026-12-18)

Align global Connections and Licences controls with the top of the logo, keeping Licences vertically centred beside Connections. The breadcrumb occupies the next row from the right of the logo to the right edge of the header, independently of the global controls. At narrow widths the controls may occupy their own row.

The operational footer is a single left-aligned, selectable logical path derived from the same segments as the breadcrumb, not a second navigation state. Use one singular segment for a concept at both collection and instance level. The Assets, Texts and Experiments menus use `asset`, `text` and `experiment`. Standards and Examples use `standard` and `example`. Semantics retains its name as a field of study. Preserve user-defined names exactly. The opening screen retains its warning and connection details.

### Workbench addresses and continuation discovery

The footer presents the current location as `[{ domain.journeyAssist.asset.guidance }]`. The Workbench supplies the namespace. Host, port and architecture version are absent. Copy the complete address, preserving the case of user-defined names and the resolver’s escaping of separators. A shareable address assumes the same underlying workspace.

Type a dot to discover immediate children. Show only each continuation and a short explanation below the input. Use the existing concept icons for navigation and the field focus colour for fields. Typing `c` after `domain.journeyAssist.` offers `capability` and `context`. Arrows move the selection, Tab completes a segment, Enter or a click navigates and Escape abandons the address edit. Keep the address steady as choices narrow.

The current resolver reaches forms and fields. A future Ada question or script editor could insert a completion without moving the user or performing the operation. Reuse the address vocabulary and discovery rules wherever possible.

## 11. Naming actions so people can predict them

**Proposed development convention.** Start with the verb a user would expect to find in the [Workbench scripting study](knowledge/WorkbenchScripting.md). Follow it with the object or activity when the scope needs clarification. Keep the familiar short caption when the surrounding context already identifies the target. Include the full action in the accessible name and describe any delayed effect in the tooltip.

| UI wording | Behaviour to preserve |
|---|---|
| Run Findings Analysis | Start a new run on the identified population. Show the run and its progress. |
| Pause → Pausing… → Paused | Distinguish requesting a pause from reaching the instrument’s safe checkpoint. |
| Resume Findings Analysis | Continue the same paused run at its next eligible unit. |
| Stop | Explain what finishes, what is retained and which final products will be unavailable. |
| Save | Confirm persistence of the edited concept. Keep the edit available if confirmation fails. |
| Cancel | In a pending-edit dialogue, stay here with the edit intact. |
| Discard | Abandon the identified pending change. Name its scope when several edits could be affected. |
| Seal Experiment Revision | Validate, require the Objective and freeze the revision. Explain the consequences before commitment. |

Before adding a new control, give its proposed verb, target grain, allowed states, inputs, completion signal, failure behaviour and retained evidence. Try the same sentence from the UI, Ada and a script. If the effect changes, surface the difference. For example, **Clear Log** needs to say whether it clears the visible console or deletes stored records.

Keep action identifiers independent of captions and DOM IDs. A shared operation should enforce the same lifecycle and concurrency checks regardless of caller. Some controls, such as expanding a panel, can remain local to the UI. The proposed dialect is open for review.

Auto-save defaults to off and the browser remembers the choice. With it off, leaving an edited Domain field offers Save, Cancel and Discard. With it on, a failed save still requires attention. Preview-only content cannot be saved. The setting confers no authority on scripts.
