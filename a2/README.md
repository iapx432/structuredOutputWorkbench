# structuredOutputWorkbench

This project is an engineering workbench for investigating LLM-based transformation of text into structured output. It provides facilities to configure and run controlled experiments, capture outputs and runtime evidence, inspect variation, and analyse how interpretation assets and model configurations affect observed results.

The architectural direction is built around a deliberate separation of responsibility:

- **The experimenter is the researcher.** They define the application capability, Text corpus, acceptable property-value combinations, Unit Tests and Groups, and decide what good, bad, different, interesting or acceptable means.
- **The workbench is the laboratory.** It provides Domain and Experiment lifecycle, orchestration, model/provider integration, test evaluation, evidence and provenance capture, analytical tools, microscopes, comparisons and reports.

The workbench should not invent quality criteria or decide what an application ought to accept. Its job is to make the experimenter's definitions executable and inspectable, and to preserve trustworthy evidence at the correct grain. The initial Unit Test evaluator is deliberately small: it parses `schema.property.attribute = "value"` without `eval()`, performs exact string comparison at Execution grain, and returns per-Execution PASS/FAIL observations plus one Unit Test verdict. The evaluator sits behind a replaceable JavaScript interface so richer or independently developed evaluators can be added later without making them part of the MVP. This direction is documented in [Experiment Quality Specification](docs/ExperimentQuality.md) and [Design Notes](docs/DesignNotes.md). The project is transitioning toward this model; existing code and UI terminology may still reflect earlier Question-centric concepts.

The current application supports local LLM providers such as Ollama and captures structured responses, model thinking where available, token usage and performance information. Experiment configurations, interpretation assets and experimental evidence are persisted in Neo4j. The project is intended to remain usable with accessible local tooling and without a paid hosted-model requirement.

## A3 application foundation

A3 is being developed as an independent application under [`a3/`](a3/), while this root application remains the operational A2 workbench and reference. Start Live Server from the repository root and open [`a3/index.html`](a3/index.html) to run A3. A3 uses its own browser settings key and the dedicated Neo4j database `structuredoutputworkbench`; it does not import A2 modules or use the A2 database. See [A3 README](a3/README.md) for its current scope, graph bootstrap and test instructions.

This is a live project so the best way to start is to follow the instrunctions further down this page: **First-run**.

## Screenshots

### Main Screen - Execution Page
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-main-screen.png"
    alt="Execution page"
    width="100%"
  />
</p>

### Analysis - Page
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-analysis-page.png"
    alt="Analysis page"
    width="100%"
  />
</p>

### Docs - Page
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-docs.png"
    alt="Docs page"
    width="100%"
  />
</p>

### Connection Panel
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-provider-connections.png"
    alt="Connection panel"
    width="100%"
  />
</p>

### Execution Batches
Shows request composition, individually expandable sections, token consumption, timings, internal model thinking.
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-execution-json-batch-token-summary.png"
    alt="Execution page Batches"
    width="100%"
  />
</p>

### Execution Batch Property Report
Shows which properties varied across identical batch requests. 
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-execution-batch-property-report.png"
    alt="Execution page Batch Property Report"
    width="100%"
  />
</p>

### Analysis - Schema Evidence Map
<p align="center">
  <img
    src="docs/screenshots/SchemaEvidenceMap.png"
    alt="Analysis Page - Schema Evidence Map"
    width="100%"
  />
</p>

### Analysis - Schema Evidence Map - Alpha Channel Showing LLM Variability
<p align="center">
  <img
    src="docs/screenshots/SchemaEvidenceMap-AlphaChannel-1.png"
    alt="Analysis Page - Schema Evidence Map - Alpha Channel"
    width="100%"
  />
</p>

### Analysis - Findings
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-analysis-run-findings-analysis.png"
    alt="Analysis page findings"
    width="100%"
  />
</p>

### Analysis - Finding Inspection
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-analysis-finding-inspection.png"
    alt="Analysis page finding inspection"
    width="100%"
  />
</p>

### Analysis - Semantic Group Title Pop-ups
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-analysis-semantic-group-title-popup.png"
    alt="Analysis page Semantic Group Title Pop-ups"
    width="100%"
  />
</p>

### Analysis - Interventions
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-analysis-withinterventions.png"
    alt="Analysis page interventions"
    width="100%"
  />
</p>

### Docs - Page - Search
<p align="center">
  <img
    src="docs/screenshots/structuredOutputWorkbench-docs-search.png"
    alt="Docs page search"
    width="100%"
  />
</p>

### neo4j - Bloom
<p align="center">
  <img
    src="docs/screenshots/neo4j-graph-1.png"
    alt="neo4j - Bloom"
    width="100%"
  />
</p>

### neo4j - Bloom - Close Up
<p align="center">
  <img
    src="docs/screenshots/neo4j-graph-2.png"
    alt="neo4j - Bloom - Close Up"
    width="100%"
  />
</p>

## First-run

To make your life easier I suggest installing ollama and neo4j before running this app locally.  You can just run the index.html and then you have access to the neo4j and ollama installer we links.

Steps

 - Clone the project branch
 - Run the index.html using VSCode's Live Server
 - If you don't have a local instance of neo4j, click on the link in the connections panel and install it.  This app is configured to use the database named 'neo4j', you can change that but be careful to protect any data in an existing neo4j database. The database you connect to will be for the sole use of this project so must be clean and empty.  Assign a password to the user account for local access.  There is a set of cypher scripts which need to be run once on the empty database.  Once this is done, you won't need to run them again.  The application does not do this due to their destructive nature, this has to be done by you.
   - `./docs/neo4j/00-preflight.cypher` [read] checks the database named 'neo4j' is present
   - `./docs/neo4j/01-reset-neo4j.cypher` **[DELETE]** removes all nodes from the 'neo4j' database
   - `./docs/neo4j/02-bootstrap-schema.cypher` [write] creates the indexes etc
   - `./docs/neo4j/03-verify-schema.cypher` [read] verifies the schema is in place
   - `./docs/neo4j/04-upgrade-v1.1.0.cypher` [write] migrate graph schema to v1.1.0
   - `./docs/neo4j/04-upgrade-v1.2.0.cypher` [write] migrate graph schema to v1.2.0
 - If you don't have a local instance of ollama, click on the link in the connections panel and install it. Download the qwen3.5:4b model and test it in chat mode.  

On startup, the workbench displays the Local Neo4j Graph Database and Local LLM connection form at the top of the LLM Interaction panel. The application remains locked until both connection tests succeed and **[Continue]** is selected.

Connection settings are stored in this browser's `localStorage` under `structuredOutputWorkbench`:

```json
{
    "version": 1,
    "providers": {
        "neo4j": {
            "url": "neo4j://localhost:7687",
            "instanceName": "assist",
            "databaseName": "neo4j",
            "userName": "neo4j",
            "password": ""
        },
        "llm": {
            "url": "http://localhost:11434/api/chat"
        }
    }
}
```

The form creates these defaults when no settings object exists. Existing structurally valid settings are loaded automatically and both connections are tested on startup. Editing a connection setting persists it immediately and requires the affected connection to be tested again before **Continue** becomes available.

The Neo4j test verifies the Bolt connection, authentication and access to the selected database. The Ollama test calls the corresponding `/api/tags` endpoint and verifies an Ollama model-list response. The configured LLM request URL remains `/api/chat`.

**Security:** the Neo4j password is stored as browser-local plaintext in `localStorage`. Anyone or any script with access to this browser origin can read it. Use a dedicated local Neo4j account with only the permissions this workbench needs, and do not use this storage mechanism for a privileged or remotely exposed database account. Browser access to localhost services may also require appropriate network, firewall and CORS configuration.

## Regression tests

Run the local regression suite from the project root with Node.js:

```bash
node tests/run-all.mjs
```

The tests exercise application logic with mocked provider and Neo4j boundaries; they do not require a live Ollama server or Neo4j instance.

## Analysis workspace

Select **Analysis** to read saved schema and execution evidence from Neo4j. The Sankey view compares schema properties with recorded interpretation and validation outcomes, then exposes execution-level findings and the results of persistence-first issue analysis.

The Analysis workspace requires an explicit population purpose. Asset development includes all Core executions plus only the Extended questions selected by the user; resilience testing includes Outliers only. Both Findings Analysis and Intervention Analysis use the same selected population, while unclassified historical executions are excluded. Each run freezes its exact execution population and purpose in `AnalysisRun`, `AnalysisScope` and `InputSnapshot`. Intervention Analysis forms logical finding patterns and immutable run snapshots, sends bounded finding batches to the LLM, classifies patterns without direct candidate support, compares all candidate pairs, and applies deterministic grouping. The original execution and finding evidence is not modified. See [docs/AnalysisWorkspace.md](docs/AnalysisWorkspace.md) for the processing and data boundaries, and [docs/GraphReadModels.md](docs/GraphReadModels.md) for the persistent design goal covering grain-governed read models and investigative navigation.

Interactive executions require an explicit `core`, `extended` or `outlier` corpus class. Question-set assets are validated for mandatory per-question classification, and each execution retains the class and question-set provenance in its record and Neo4j `Execution` node. The execution UI explains the selected class. The Analysis workspace has a separate persistent purpose banner: asset-development evidence uses Core plus selected Extended questions; resilience analysis uses Outliers only and explicitly warns against changing interpretation assets based solely on those results. The population is filtered consistently in Findings Analysis, Intervention Analysis and the evidence view. See [docs/ApplicationSupportEnvelope.md](docs/ApplicationSupportEnvelope.md) for the support-envelope rules and remaining implementation steps.

## Finding-batch assessment contract

Current synthesis version: **16**; prompt version: **17**.

Each finding-batch response must contain exactly one `patternAssessments` entry for every input pattern. Each assessment has an `assessmentRationale` and zero or more typed candidate associations. Association roles are:

- `DIRECT_SUPPORT` — the pattern itself provides evidence for the candidate problem.
- `CONTEXTUAL` — the pattern is relevant context but does not directly establish the problem.
- `COUNTER_EVIDENCE` — the pattern challenges, qualifies or contradicts the proposed problem.

Each association also carries a relationship-specific `rationale`, an `evidenceField` (`title`, `description` or `recommendation`) and an `evidenceExcerpt` copied verbatim from that field in the same source pattern.

The application validates exhaustive pattern coverage, issue references, association uniqueness, role values and exact evidence excerpts before persisting anything. Every candidate needs at least one `DIRECT_SUPPORT` association. Only direct-support associations contribute to candidate direct-evidence accounting, candidate category provenance and the `assigned_to_issue` pattern outcome. Contextual and counter-evidence associations are still persisted and inspectable, but do not inflate support or suppress classification of patterns without direct support.

## Graph contract

The current graph schema is **v1.2.0**. The core typed evidence structure is:

```text
FindingBatchResult
  └─ HAS_PATTERN_ASSESSMENT → FindingPatternAssessment
       ├─ ASSESSES_PATTERN_SNAPSHOT → FindingPatternSnapshot
       └─ HAS_CANDIDATE_ASSOCIATION → CandidatePatternAssociation

Candidate
  └─ HAS_PATTERN_ASSOCIATION → CandidatePatternAssociation
       └─ ASSOCIATES_PATTERN_SNAPSHOT → FindingPatternSnapshot
```

`FindingPatternAssessment` stores the pattern-level assessment rationale. `CandidatePatternAssociation` stores the association role, its rationale, the evidence field and the exact excerpt. The application owns all persistent IDs, reference resolution, validation, comparison scope, grouping and graph persistence.

For the approved clean baseline, use the ordered scripts in [docs/neo4j/README.md](docs/neo4j/README.md): preflight, reset, bootstrap v1.2.0, verify. **The reset deletes all graph data in the selected `neo4j` application database, including saved source executions and schema assets; those inputs must be regenerated or re-imported afterwards.**

## Analysis Console

Question Analysis, Findings Analysis and Intervention Analysis each have a visually grouped, shaded Run/Resume, Pause and Stop control set with explicit workflow names. Findings and Intervention workflows honour Pause/Stop at safe persistence boundaries. The existing Analysis Console opens and logs immediately when either **Run Findings Analysis** or **Run Intervention Analysis** is pressed. For per-execution findings it records the selected execution workload, model profile, each LLM request/recovery attempt, response validation and assessment persistence. For cross-execution issue analysis it records configuration and Neo4j setup, graph verification, pattern construction, finding-batch processing, individual unassigned-pattern classification, candidate comparisons, deterministic grouping and persistence events. Request-start messages place progress close to the beginning of the line, for example:

```text
2026-12-06T07:38:01.581Z [INFO] LLM request started | progress 1/8 | stage=finding_batch | ...
```

The console remains bounded to the latest 1,200 events and supports Copy log and Clear.
