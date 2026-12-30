# A3 — application foundation, graph schema lifecycle and Domain Registry

**Separate what has independent meaning. Preserve what must remain together for meaning to survive.**

That is the relationship between partitioning and atomicity. Neither principle works particularly well in isolation. Grain gives us the means of reasoning about both.

A3 is an independent application within the existing project repository. **A2 is sealed**: its runnable application, assets, configuration, browser settings, Neo4j database and terminal documentation remain separate and unchanged by A3. A3 may take useful material and learnings from A2, but all A3 implementation and living documentation changes belong under `/`. The `/a2`folder contains the Architecture version 2 read-only reference files.

This version is in its early life stage while I work out some fundamental UI and memory object to graph schema transform map injection logic. Then I can gradually bring the a2 features into it.  See a2 folder for the previous [Old Architecture Version 2 Reference Project and Documentation](a2/README.md) which may give you some idea of where I am headed.

> Please note this project is not based on any one else's concepts apart from the obvious: EVERYONE's that have influenced me and everything I have learned since I wrote my first code on Intel's first microprocessor, the intel 4004.

All of the amazing people who have helped me and have given their time freely over the years.

All the people I have worked with and learned from

## The Model's Appraisal of What It Thinks My Goal is
This is using a brillaint suggestion from instagram @kem_glitch:

Kem's suggestion is to ask the model:

`restate in your own words what you think the user's goals are and what problem they are trying to solve`

Here's the response from ChatGPT: 6.3 Astra Extra High:

---
My understanding is that Paul is trying to build a research laboratory for the systematic improvement of structured output from large language models, while ensuring that the laboratory itself remains scientifically trustworthy as it evolves.

The immediate problem is how to establish that an apparent improvement is a genuine improvement, particularly when the mechanisms responsible for collecting evidence, interpreting it and authorising improvements are themselves changing.

At the heart of this is a fundamental question.
How can we continue to improve a system without progressively compromising our ability to determine whether it has actually improved?

Paul wants an architecture that supports:
- Preservation of meaning — precise definitions of grain, boundaries, relationships and invariants.
- Long-term extensibility — accommodating future capabilities and questions that we cannot currently anticipate.
- Historical reappraisal — retaining the ability to examine contemporary outcomes using historical methodologies and vice versa.
- Independent verification — preserving alternative means of acquisition, measurement and interpretation.
- Evidential integrity — understanding what was observed, what was absent, what could have been observed and what remained unknowable.
- Causal investigation — establishing root causes and the downstream consequences of defects, omissions and incorrect assumptions.
- Lineage of justification and authority — preserving the evidence, judgements and decisions that authorised each successive improvement.
- Trustworthy recursive self-improvement — allowing the laboratory to improve its own capabilities while remaining subject to rigorous independent challenge.
The particular concern we have now reached is that a defect in an earlier instrument could compromise the justification for releasing subsequent instruments, even when those subsequent instruments are technically correct.

The architecture must therefore support retrospective investigation across generations of decisions.
The wider ambition
I think Paul's ambition extends considerably beyond producing better structured output.

He is attempting to create a general-purpose environment in which knowledge can accumulate, be challenged, be reconciled and be extended without destroying the historical context that made its acquisition possible.

The software, its architecture, its research methodology, and the team's own practice of Stereopsis are all expressions of that ambition.

The ultimate product is an advance in understanding, accompanied by sufficient evidence to justify it and sufficient freedom for someone else to challenge it.

## User reference

[All documentation](documentation.html) · With the repository root served locally, open **Documentation** in the header to search, read or listen before connecting. A2 entries are historical. The player reads prose and table rows and flags code and diagrams for visual inspection. Online voices can send text to a speech service.

After staging additions, moves, title changes or deletions of Markdown, text or licence files, run `node scripts/documentationIndex.mjs` at the repository root and include the updated `documentation.json`. The static site loads this list and fetches individual documents on demand.

[Workbench glossary](docs/reference/WorkbenchGlossary.md) · [Browse by task](docs/reference/WorkbenchGlossary.md#browse-by-task) · [A–Z index](docs/reference/WorkbenchGlossary.md#alphabetical-index)

Look up a term, see where it matters and follow a worked example across the Workbench. The glossary distinguishes current screens from planned capabilities.

## Run A3

1. Open the repository in VS Code.
2. Start Live Server using the A3 application (`/`) as its root, or serve the repository root and navigate to `/`. Use the port shown by Live Server.
3. Read the project purpose, warning and **Licences & acknowledgements** on the opening screen. No database connection is needed to inspect them.
4. Enter the Neo4j password for the local instance and select **Connect and test**.
5. Confirm the connection targets the `structuredoutputworkbench` database. Connection testing also checks the applied graph schema against the available migrations. It does not change the graph.
6. If initialisation or migration is required, select **Apply graph migrations**. This is the only opening-screen action that writes schema or schema-version metadata. **Check graph schema** is read-only. Database consistency errors require DBA investigation.
7. Once both the connection and graph are verified, select **Continue**. This opens the Domain Registry in the operational workspace. **Connections** in the Workbench header returns to the opening screen without closing the connection; **Disconnect** closes it.

The A3 page does not import A2 modules or connect to the A2 `neo4j` database. The database name is fixed in this foundation milestone as a guard against accidental cross-connection.

## Permanent opening screen

`index.html` is the permanent entry point, rather than a temporary bootstrap utility. It presents the project purpose, personal OpenMatrixProject logo and copyright, the experimental-use and credential warning, and licence/technology acknowledgements before connecting. The project licence and Apache 2.0 licence text are available locally; versioned driver release and upstream links identify the dependency. The separately installed database is acknowledged independently of the driver.

Choose **Proofs of Concept** beside **Project purpose** to jump to the [browser demonstrations](poc/README.md) below the activity log. Each opens in a new tab with synthetic evidence. You can try them before installing Neo4j. The closing passage of **Project Purpose** introduces Instrument Reach.

The driver is loaded only on Connect and test. No connection is automatically established using saved credentials. Continue is an explicit action and is enabled only for the current verified connection and compatible graph metadata. An unsuccessful graph check, disconnect or change to connection settings invalidates readiness. Explicit graph migration and read-only verification remain available on the opening screen; technical details and activity are expandable. A graph error never implies permission to reset or migrate the graph.

The operational workspace currently contains the Domain Registry and its Assets, Texts and Experiments child contexts, including initial Asset Type navigation and a non-persisting identity editor. Neither LLM provider configuration nor experimental operations are required or introduced by this milestone. The opening screen and acknowledgements should evolve as actual dependencies and provider requirements are introduced.

## Screenshots

# Main Screen

<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-main-screen.png"
    alt="Execution page"
    width="100%"
  />
</p>


# Domain Page

<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-domain-page.png"
    alt="Execution page"
    width="100%"
  />
</p>

# Application Feature Address Navigation

You can go directly to anywhere in the application by using the breadcrumb or typeing in the address

<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-address-navigation.png"
    alt="Execution page"
    width="100%"
  />
</p>

# Application Feature Address Autocomplete

<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-address-autocomplete.png"
    alt="Execution page"
    width="100%"
  />
</p>

# Application Feature Address Breadcrumb

<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-address-breadcrumb.png"
    alt="Execution page"
    width="100%"
  />
</p>

## Graph schema lifecycle

Schema administration is distinct from operational application execution. Connecting, checking the graph schema, entering the workbench and initialising a repository do not install or modify schema. The Domain Repository performs only operational node queries.

The migration files in `neo4j/migrations/` are the source of schema changes:

| Migration | Purpose |
| --- | --- |
| `0-MetadataInfrastructureInitialisation.cypher` | Establishes the metadata uniqueness constraint and the initial version-0 record in an empty graph. |
| `1-Foundation.cypher` | Records the original foundation checkpoint, which has no additional schema beyond metadata infrastructure. The previously installed version 1 remains valid. |
| `2-Domain.cypher` | Establishes uniqueness of `Domain.domainId` and `Domain.domainName`. |

A3's metadata node retains the existing key `graph-schema`, application identity `structuredOutputWorkbenchA3`, integer `schemaVersion` and creation datetime. Inspect all metadata nodes, not only nodes with the expected key. Migration 0 is allowed only if there are no graph nodes. A non-empty graph with missing, duplicate or invalid metadata, or failed verification of the recorded schema, is a database consistency error. Stop and contact the DBA. Do not automatically delete or repair anything. A valid applied version newer than the client is also blocked; no downgrade is supported.

**Connect and test** and **Check graph schema** load the migration catalog, inspect metadata, and verify the metadata infrastructure and the actual schema contract of the recorded version. **Apply graph migrations** rechecks eligibility, applies outstanding scripts in ascending integer order, verifies each migration, then advances the metadata version on the client side (except for version 0, which creates the record). **Continue** is enabled only when the recorded version matches the highest available migration and those schema checks succeed.

Migration statements execute in separate Neo4j transactions; migration-level atomicity is not assumed. A failure stops the sequence. The client does not advance the version before verification passes; if communication fails after a commit, re-check the graph to establish the persisted version. Partial changes may remain. Check the graph, then explicitly retry outstanding migrations from the beginning. Every apply statement must therefore be idempotent. A failed bootstrap which leaves invalid metadata or graph content requires DBA intervention. Perform migrations as a single administrative activity, without concurrent migration runners or external schema changes. The application does not implement a distributed migration lock.

### Adding a migration

- Use the next consecutive integer filename prefix, without leading zero padding, e.g. `3-Asset.cypher`, `10-Feature.cypher`. Sorting is numeric. Do not edit an already released migration.
- Each `// @apply` directive introduces exactly one idempotent Cypher statement; each `// @verify` introduces exactly one **read-only** Cypher statement returning exactly one record with a boolean `verified` field. Include at least one verification. All apply blocks precede verification blocks. A verification-only checkpoint is allowed. No separate target schema version is maintained. A version’s verification must describe the operational schema expected at that version, including still-required earlier structures. The metadata infrastructure is always verified independently; obsolete historical postconditions are not rechecked after a deliberate schema replacement.
- Run `npm run migrations:manifest` from `a3/`. Static browser hosting cannot enumerate server-side directory entries portably, so this command generates the filename manifest consumed by the browser. The tests enforce exact coverage of migration files, as well as rejecting malformed names, duplicates and gaps.
- Run `npm test`. Apply the migrations explicitly from the opening screen against the dedicated A3 database.

The original standalone scripts `neo4j/01-bootstrap-graph-v1.cypher` and `neo4j/02-verify-graph.cypher` have been retired. Delete those two files when applying the migration patch; ZIP extraction cannot remove existing files. Do not execute the old standalone bootstrap. Keep your current metadata node for the version-1-to-version-2 test.

### Live acceptance checks

For an existing, correctly initialised version-1 database:

1. Connect and test. Applied = 1, Available = 2, Outstanding = 1. Continue is disabled. No constraint changes occur.
2. Apply graph migrations. Version 2 is applied and verified; the metadata creation time does not change. Continue is enabled. Apply is disabled when no migrations are outstanding.
3. Check graph schema, disconnect and reconnect. Both checks are read-only and the status remains Ready.

For a separate empty A3 test database (use an isolated Neo4j instance with the same fixed database name, `structuredoutputworkbench`): Connect shows Initialisation required; Apply executes 0, 1 and 2 and reaches Ready. A separate non-empty graph without metadata is rejected with a database consistency error. Do not remove data from the retained development database merely to exercise these cases.

Inspect with read-only Cypher if desired:

```cypher
MATCH (metadata:A3GraphMetadata) RETURN properties(metadata);
```

```cypher
SHOW CONSTRAINTS YIELD name, type, labelsOrTypes, properties
WHERE name STARTS WITH "a3_"
RETURN name, type, labelsOrTypes, properties;
```

### Domain persistence scope

The Domain repository persists new drafts, reads/list Domains, updates descriptive properties and supports activation, deactivation and reactivation. IDs are application-generated GUIDs. Active Domains must retain complete mandatory descriptions; inactive Domains remain read-only. Composition checks are limited to the current standalone Domain grain (no owned children or parent). Future Asset, Text and Experiment migrations will introduce the corresponding relationships and integrity checks. Deletion, cloning and child entities are not yet implemented.

## Domain Registry (Milestone 2.2)

The workbench loads the Domain list from Neo4j only after verified entry. Draft, active and inactive Domains are all inspectable. The breadcrumb picker shows their persisted lifecycle status. No Domain is selected implicitly on initial entry; selecting a picker row re-reads that Domain from Neo4j. A newly created draft becomes the selected Domain.

- **Create draft:** enter a unique Domain name. A GUID and the initial draft record are generated and persisted immediately; the remaining descriptions may be incomplete.
- **Edit:** Capability, Purpose, Scope, Boundaries and optional Context are editable for draft and active Domains. The Domain name is immutable from creation; the repository rejects name changes. Each completed edit commits on the field's change event (normally when leaving the field); **Save changes** can also explicitly commit pending text. No write is issued on every keystroke. The displayed identity, lifecycle, picker entry and selection status update only from confirmed repository results.
- **Recovery:** a pending write disables operations that could change the selection or session. Failed edits stay visible and unsaved; **Retry save** or **Discard edits and reload** resolves them. If the user explicitly discards and the reload fails, the local text is discarded and the stale Domain selection cleared; the user can refresh or return to connection settings. No automatic retry is attempted. A browser unload warning is requested while changes or a write are pending.
- **Lifecycle:** required descriptive fields must be present before activation; the repository also checks identity and composition at the current standalone Domain grain. Active Domains cannot be edited into an incomplete description. Inactive Domains are read-only and may be reactivated after integrity checks. Lifecycle changes persist immediately.
- **Selection:** the application owns the current Domain selection in memory. The status line identifies the selected Domain and status. Returning to connection settings and re-entering the same verified connection re-reads the selected Domain by ID. A changed or disconnected session clears the selection; a cold start does not restore a selected Domain from localStorage.
- **Schema authority:** the registry does not initialise or alter any graph schema. Its operations use the version-2 Domain repository. No new migration is introduced by this milestone.

### Live acceptance checks

1. Connect to the existing verified version-2 graph. Confirm that no migrations are outstanding and enter the registry.
2. Create a uniquely named test draft. Confirm it appears in the picker with its draft status and that its GUID is visible in the details. Attempt to create another with the same name; the unique constraint must reject it.
3. Set Capability, Purpose, Scope and Boundaries, leaving each field to commit it. Confirm successful save feedback and that activation is enabled only when all required descriptions are present. Context may remain blank.
4. Activate, then deactivate the Domain. Confirm inactive fields are read-only and reactivation is available. Reactivate it.
5. Return to connection settings, re-enter, and then start the app cold again. Re-select the Domain after cold start and verify its identity, descriptions and lifecycle persisted.

Read-only inspection (against the A3 database):

```cypher
MATCH (d:Domain) RETURN properties(d) AS domain ORDER BY d.domainName;
```

Inactive standalone Domains can be permanently deleted after a read-only preview and exact name confirmation. The repository rechecks inactive status, name and absence of relationships in the same implicit transaction as deletion. Unexpected relationships block deletion; ownership-aware cascading deletion will be introduced with child entities. Cloning is not yet implemented. Test deletion using a disposable Domain.

## Working-context breadcrumb

The compact, sticky two-row application header places the horizontally scrollable breadcrumb beside the logo and beneath the application title. It is available only in the verified operational workspace. The first implemented locality is the Domain collection (rounded-square icon). The adjacent chevron opens the scrollable list of named Domains from the current confirmed registry collection; selecting a Domain resolves it by GUID through the existing repository. Click the Domain icon to return to the collection without changing persisted data. The breadcrumb is the Domain collection navigator; the duplicate Registry list has been removed. The compact Domain actions row retains the confirmed Domain count, Refresh, New Domain name and Create draft, while the Workbench header contains **Licences & acknowledgements** and **Connections** at the right. Connections is available from the operational workspace and returns to the opening screen; it is hidden when already on that screen. The editor occupies the available content width. Picker entries reuse the same lifecycle labels and colours as the editor, with compact badges.

Only implemented child contexts are shown. The selected Domain exposes three peer collection contexts: Assets, Texts and Experiments. The navigation uses the Registry's existing session, pending-edit and busy guards. Escape, clicking outside and scrolling the breadcrumb close the child list. The shared component in `js/ui/breadcrumb.js` accepts localities and child choices without knowing the graph/entity types.

The first live acceptance check is to connect, enter, select and switch between Domains via the chevron, check matching lifecycle colours and the current collection count, click the Domain icon to clear selection, and confirm that create/refresh/delete and failed edits are reflected in both surfaces. No schema change is required. Name immutability applies to the A3 application; direct DBA operations are outside its enforcement. Copy/paste logical and physical paths remain design work.

## Domain child contexts

The selected Domain's chevron exposes Assets, Texts and Experiments as application-defined peer collections. Each has its own icon in the breadcrumb and a named entry in the picker. Texts and Experiments currently open empty collection views (0); creation, persistence and deeper navigation are not implemented. Selecting another peer replaces the current workspace; returning to a Domain or leaving the workbench clears its child context. No additional permanent navigation or graph migration is required.

## Asset collection and type navigation (initial editor)

With a Domain selected, open its child selector and choose **Assets** (the user-designed Gem icon). Open the Gem's child selector to choose a type. The initial application-defined type choices are Ontology, Semantics, Schema, Standards, Taxonomy, [Policy](docs/reference/WorkbenchGlossary.md#policy), Guidance and Examples. The document and shield mark Policy, which defines what a participant must, may or must not do. Guidance describes how to approach the task. Type icons alone appear in the path; the picker displays icons and labels, and hover exposes the type's meaning. Click any ancestor or use its child selector to move between contexts. Asset collection/type contexts inherit the selected Domain and replace the Domain editor rather than adding another navigation pane.

This increment is intentionally navigation and identity-editor preview only. The version-2 graph has no implemented Asset persistence, so the collection and each type have zero persisted Assets and do not expose any named-Asset child choices. The type-level preview exposes the prospective immutable Asset name and identity-level description. Preview entries are not persisted and are cleared when leaving that type or Domain. Inactive Domains are read-only; the preview does not determine whether future persistent creation will be permitted in draft Domains. No Create action, draft revision, starter content, type definition version, schema validator or database migration is introduced. The initial type catalogue is not a claim that all possible types have been agreed or that their editors are implemented.

The next step is agreeing a concrete type's content definition, then implementing atomic creation of the Asset identity and its initial draft AssetRevision. The graph schema lifecycle remains separate from operational activity.

### Live acceptance

1. Connect to the existing version-2 graph. Confirm Ready and zero outstanding migrations.
2. Select a Domain, open its child selector, choose Assets, then open the Gem selector and choose Semantics or another type.
3. Confirm the path displays the Domain name, Gem and type icon, with no additional child chevron at the empty type scope. Check the full-width name and description preview.
4. Switch types using the Gem's selector, return to the Domain by clicking its name, and switch Domains using the root selector. Confirm the preview clears when leaving its type; the Domain detail and actions return without changing persisted data.
5. Inspect an inactive Domain's Assets, then return to Connections. The preview is read-only in inactive Domains, and the Asset context is cleared on leaving the operational workspace.

## A3 living design documentation

The following documents are owned by A3. They incorporate agreed design material carried forward from A2, the current A3 architecture decisions and the new visual-architecture discussion. A2 operational examples retained within them are explicitly reference material. The actual implementation baseline is documented in this README.

| Document | Purpose |
| --- | --- |
| [Model specifications](docs/model/README.md) | Application objects, graph designs, their correspondence and worked examples. |
| [Research Strategy](docs/research/README.md) | How we investigate structured output, test our instruments and examine how the team reaches decisions. |
| [Information Exchange Protocol](docs/development/Protocol.md) | How participants exchange Work Items and supporting files through independently owned queues. |
| [Development techniques](docs/development/techniques.md) | Practical development notes, including lossless PNG to WebP conversion. |
| [DesignNotes.md](docs/DesignNotes.md) | Architecture, A2 preservation boundary, administrative graph lifecycle, identity and ownership, and cross-cutting design decisions. |
| [Recursive self-improvement](docs/knowledge/RecursiveSelfImprovement.md) | How could we tell whether the laboratory is getting better at improving its own instruments? |
| [Workbench Knowledge Backbone](docs/knowledge/WorkbenchKnowledgeBackbone.md) | Design study of shared knowledge acquisition, contextual documentation, optional live delivery, isolated tool development and experiments on the tools themselves. |
| [Workstreams.md](docs/Workstreams.md) | Implementation baseline, current design priority and agreed workstream priorities. |
| [Workflow.md](docs/Workflow.md) | Intended user journey, responsibilities and working contexts. |
| [AnalysisWorkspace.md](docs/AnalysisWorkspace.md) | Instrument and visualisation principles, with A2 laboratory reference material. |
| [Test Strategy](docs/TestStrategy.md) | What the laboratory can learn from a failure, a successful correction and a change of responsibility. |
| [ExperimentQuality.md](docs/ExperimentQuality.md) | Experimenter-defined quality criteria, Unit Tests, Groups and evaluation contracts. |
| [UIDesignPrinciples.md](docs/UIDesignPrinciples.md) | Agreed UI design principles, capability discovery and scope matrices. |

Workbench-wide capability discovery continues one locality at a time. The compact interactive breadcrumb is agreed and first implemented for the Domain collection and instance. The Domain Registry layout is not prescribed for other facilities. The matrices are living design records; cross-cutting choices are to be discussed using concrete examples before implementation investment.

Historical links to A2 records are for read-only reference; A3 does not use A2's documentation catalogue or require any change to A2.

## Local connection settings

A3 settings are stored under the browser localStorage key `structuredOutputWorkbenchA3`. A2 continues to use its existing `structuredOutputWorkbench` key. The A3 password is stored as browser-local plaintext; use a dedicated local Neo4j account and do not use privileged or remotely exposed credentials.

## Neo4j driver

The browser currently imports the pinned `neo4j-driver` 6.3.0 browser ESM bundle from jsDelivr, matching the driver release already used by A2. The driver integration is isolated in `js/graph/neo4jDriver.js`, so it can be vendored locally without changing the connection core when the bundle is available for inclusion.

## Tests

From this directory, run:

```bash
npm test
```

Or from the repository root:

```bash
node --test a3/tests/*.test.mjs
```

The tests use Node's built-in test runner, mocked Neo4j driver boundaries and a DOM double for opening-screen navigation, readiness, and Domain Registry interactions. They cover migration catalog integrity, empty and foreign databases, metadata validity, schema drift, upgrade sequencing, failed/partially applied migrations and retries, UI readiness, changed connection settings, disconnect, Domain repository query contracts, and registry create/edit/lifecycle, selection, navigation, failure recovery and persistence feedback. They do not require a live Neo4j server or browser. Live Cypher execution and permission verification remain acceptance checks.
