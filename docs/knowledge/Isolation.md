# Ownership and project structure

[Workbench Knowledge Backbone](WorkbenchKnowledgeBackbone.md) · A3 design proposal

## Three owners with the same good idea

Imagine a Domain developer, the Design Buddy maintainer and the Free Text Query Aid maintainer each create a Schema called `response`, revision 1. The first describes a journey. The second describes a recommendation with evidence references. The third describes an acquisition plan. Each maintainer should be able to edit, validate, test, package, replace or retire their definition without affecting the other two.

That is the simplest acceptance test for isolation. A second, more demanding test is that the Buddy may legitimately read the journey Schema as evidence **without acquiring it as the Schema for its own response**.

There are two independent questions throughout the architecture.

- **Whose definition, evidence or decision is this?** Ownership determines identity, lifecycle, access, packaging and retention.
- **What role does it play in this invocation?** A user's Schema may be a primary output constraint, an object under review by a tool, or a sanitised fixture for research on that tool.

Reusing an editor, validator or analysis instrument answers neither question. Resolve both explicitly.

## Primary and secondary work

| Concern | Primary user work | Internal tool operation | Internal tool development and later analysis |
| --- | --- | --- | --- |
| Objective | Develop and investigate a Domain's structured-output capability | Help a user with a particular activity | Improve one tool and establish what changed |
| Authoring authority | Domain experimenter | An authorised release is selected at invocation | Maintainer of the selected tool |
| Subject | Application interpretation under chosen conditions | Released tool behaviour | A specified tool, stage or candidate release |
| Material | Domain Assets, Texts and experimental configuration | Tool release plus permitted, purpose-bound evidence from the user's locality | Tool-specific Assets, fixtures, captured cases and evaluation definitions |
| Result | Experimental evidence, judgements and potentially a package of Assets | A scoped answer, view, plan or notification | Independent tool evidence and a release decision |
| Destination | Domain workspace and deliberate export | The authorised originating activity | The selected tool's research workspace |

The secondary functions should be discoverable to a tool developer without filling the ordinary user's breadcrumb with internal Domains. A possible developer experience is a separate entry point with an unmistakable tool and working mode in its path. It could reuse the same editor and laboratory surfaces. The visible owner should remain obvious during creation, import, testing, deletion and release. The entry point and who may access it are open decisions.

## Candidate A3 source layout

This sketch separates the user-facing composition, shared functions and tool-specific work. Only the Markdown design study is added by this patch. Existing A3 application files stay in place. The layout is an option to test incrementally.

~~~text
a3/
  index.html                       primary Workbench entry
  assets/icons/                    shared presentation resources
  js/
    app.js                         primary UI composition
    domain/  asset/  graph/  ui/    existing A3 responsibilities
    knowledge/                     proposed shared application functions
      context/                     resolve owner, revision, occurrence, task
      catalogue/                   discover readers, topics and views
      acquisition/                 validate plans and invoke permitted readers
      composition/                 select, qualify and account for material
      delivery/                    associate results with callers or subscribers
      capture/                     record the boundaries of an invocation
    laboratory/                    reusable execution and evaluation functions
    tools/
      design-buddy/                advice-specific behaviour and presentation
      free-text-query/             planning, clarification and answer behaviour
    tool-development/              separate maintenance and research composition
  tools/
    design-buddy/
      definitions/                 tool-owned authoring sources, if file-backed
      releases/                    approved immutable manifests and content
      fixtures/                    synthetic or deliberately cleared test cases
      evaluations/                 tool-specific criteria and comparison plans
    free-text-query/
      definitions/
      releases/
      fixtures/
      evaluations/
  tests/
    knowledge/                     shared contracts and hostile boundary cases
    tools/design-buddy/            independent tool regression tests
    tools/free-text-query/
  docs/knowledge/                  this design study
~~~

The proposed `js/tools/` holds behaviour and `tools/` holds declarative material. Existing `a3/assets/` contains presentation files. User-authored Domain Assets belong to their managed lifecycle and are never discovered by scanning tool folders. Folders inside a tree served by Live Server can be directly readable. Keep real user captures, credentials, private drafts and restricted tool research outside that served tree and outside distributable source packages. The example fixture directories are for safe development material only.

## Dependencies and function boundaries

| Caller | Supplies | Shared function can return | Caller retains |
| --- | --- | --- | --- |
| Schema Editor | Explicit owner, draft or revision, selected occurrence, intended action | Resolved locality and relevant registered readers | Draft, field validation and edit decisions |
| Query Aid | User question and allowed source descriptions | Validated acquisition results and rejected or unresolved steps | Interpretation of the question, clarification and answer contract |
| Design Buddy | Selected decision, allowed materials, release and composition policy | A bounded, traceable context package | Advice instructions, response definition and presentation |
| Internal development workspace | Tool owner, candidate release, cases and declared criteria | Isolated executions, captures, evaluations and comparisons | The investigation and release judgement |
| Laboratory instrument | Frozen evidence references and instrument-specific prerequisites | Authorised observations at declared grain | Its method and independently identified results |

Prefer passing an explicitly scoped reader into a function over consulting a global “current Domain” during asynchronous work. Shared code should work with either tool without importing either tool's prompts or default Assets. Each tool may provide an adapter to the same contract. A new tool should require local definitions, behaviour and tests plus explicit registration. It should not require edits to another tool's materials.

## Boundaries beyond folders

A safe reference needs its owning scope as well as kind, immutable identity and revision or release. A well-known local name is a convenience within that scope. A useful test is to pass a valid identifier to the wrong owner's resolver and require a closed failure. Never search other owners to make the name resolve.

| Boundary | What to exercise |
| --- | --- |
| Resolution | Same name and revision in three owners, wrong owner, missing revision, retired release, ambiguous import |
| Persistence | Scope reads, writes, uniqueness, deletion, backups and restore. No cascade from one owner into another. |
| Runtime | Bind invocation, identity, allowed operations, selected release, local settings, caches, notifications and budgets to the owner and current authority. |
| Logs and search | Restrict catalogues, snippets, indexes, error details, conversation history and traces as carefully as primary content. |
| Package | Assemble an explicit dependency list. Fail on unresolved references, forbidden content or implicit “latest”. Inspect its contents before export. |
| Research | Admit only authorised fixtures and captures. Separate cases used for development from held-out evaluation material. |
| Release | Runtime selects a published manifest. Editing a tool draft cannot change the release serving an existing user. |

A tool reading a Domain's material has two relevant scopes. Its executable definition comes from the tool release. Permission to read, disclose and retain input comes from the user's activity. An answer generated from that material inherits the applicable restrictions. Tool ownership alone confers no right to inspect a user's trace. A background task must carry these restrictions after the initiating view closes.

### Physical storage is a separate choice

| Option | Benefit | Cost or failure to guard against |
| --- | --- | --- |
| Separate databases or stores per owner | Easier independent access policy, backup and removal | Operational overhead, cross-store reference resolution, independent migrations and availability |
| Shared store with enforced owner partitions | Simpler operation and reuse of common readers | Every access path, relationship and export must enforce isolation. A missed filter can disclose data. |
| File-backed releases plus separately managed research stores | Reviewable tool distribution and independent private research | Need explicit release resolution, compatibility checks and a clear division between published and experimental material |

Logical isolation is required in each option. In a shared store, an application filter or hidden UI entry alone cannot provide an access boundary against an unrestricted database client. Decide the required trust boundary before selecting the mechanism. A3's existing dedicated connection remains unchanged. Any graph changes still go through the separate explicit migration lifecycle. Opening an editor, enabling a tool or following a help link must never migrate a database.

## Libraries, adoption and packaging

A Library offers typed material that can be acquired and incorporated elsewhere. A reusable property definition, an optional InterpretationProperty structure or a platform Standard are plausible candidates. Workbench, Domain, Experiment and Schema localities can be considered as origins. A named scope conveys neither automatic inheritance nor permission to import.

A platform architect might define a rule for coordinate order. A developer deliberately adopts it. Record the originating definition, exact material acquired, local changes and role in the assembled context. An adopted Standard can be supplied alongside Guidance. Whether a machine check also enforces it is a separate capability. Surface a conflict with a local definition before sealing. Authority and conflict-resolution policy require discussion.

Use the established revision lifecycle where one exists. A universal versioning scheme for every Library is still open. At Experiment sealing, resolve every participating dependency to its exact immutable content or pinned revision and retain provenance. A later Library correction cannot silently alter that Experiment. A tool using the same material must acquire its own authorised dependency explicitly.

Keep three outputs independently identifiable.

1. **Domain delivery package.** The user selects the Assets and required dependencies intended for the wider platform. Exclude assistant prompts, tool releases, research captures and unrelated history by default.
2. **Tool release.** Bind the tool identity, behaviour version, instructions, response Schema, examples, acquisition and composition policies, permitted operations and model configuration as applicable. Rollback selects a previous release while preserving the histories of both.
3. **Investigation package.** Include permitted cases, precise subject and evaluation references, capture sufficiency, provenance and limitations. A manifest may refer to restricted evidence that cannot travel. Report what can actually be reproduced.

A useful operational insight can become a candidate research case through a deliberate transfer. Check authority, minimise or synthesise content, assign the destination's identity, record derivation and preserve any restrictions. A transformed case must be labelled as such. No automatic route from production use to a developer's corpus is assumed.

See [Investigating the tools](ToolExperiments.md) for what counts as an experimental case when the input is an entire enquiry.
