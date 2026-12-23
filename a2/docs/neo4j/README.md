# Neo4j graph contract — persistence-first analysis v1.2.0

## Installed database state

The prior v1.0.0/v1.1.0 graph was bootstrapped and verified in the dedicated `neo4j` database. The current application requires graph schema v1.2.0. This version adds the `FindingPatternAssessment` record and its node-key constraint so every pattern's assessment rationale is persisted independently from its candidate associations.

| Property | Verified value |
|---|---|
| Neo4j | Enterprise 2026.07.1 |
| Cypher | 5 |
| Database | `neo4j` |
| APOC procedures | Available (174 registered); not required by the application contract |
| Graph nodes immediately after bootstrap | 1 (`GraphSchemaVersion`) |
| Graph relationships immediately after bootstrap | 0 |
| v1.0.0 constraints (verified) | 83 (64 `NODE_KEY`, 19 `NODE_PROPERTY_UNIQUENESS`) |
| v1.0.0 indexes (verified) | 94 online `RANGE` indexes (83 constraint-owned indexes + 11 explicit query indexes) |
| v1.2.0 expected constraints | 85 (66 `NODE_KEY`, 19 `NODE_PROPERTY_UNIQUENESS`) |
| v1.2.0 expected indexes | 97 online `RANGE` indexes (85 constraint-owned indexes + 12 explicit query indexes) |

The pre-existing Neo4j node and relationship lookup indexes are retained. The reset deletes graph data from `neo4j` only; it does not drop that database, touch `system`, or touch any other database.

## Script run order — clean rebaseline (recommended)

The current application code requires graph schema **v1.2.0**. A clean rebaseline is recommended for this change because older candidate links do not contain the new role, association rationale and verbatim-evidence properties. The user has authorised clearing the application graph and regenerating the experimental data.

Select the `neo4j` database in Neo4j Browser and run these scripts in order:

1. `00-preflight.cypher` — verify the selected database is `neo4j`, writable and accessible.
2. `01-reset-neo4j.cypher` — **DESTRUCTIVE**: delete every node and relationship in database `neo4j` in bounded transactions.
3. `02-bootstrap-schema-v1.cypher` — create all v1.2.0 constraints, indexes and the `GraphSchemaVersion` marker.
4. `03-verify-schema.cypher` — verify database identity, node/relationship counts, schema marker, constraints and indexes.

**Important data-loss boundary:** the reset removes *all graph data* from `neo4j`, not just analysis records. This includes saved `Execution`, `Schema`, model/configuration, request/response, finding-assessment and finding nodes. It does not drop the `neo4j` database, remove constraints or indexes, touch the `system` database, or affect any other database. Any source experiment/execution data required for the new baseline must therefore be re-imported or regenerated after the reset, before running issue analysis.

The reset is deliberately separate from bootstrap. Bootstrap is idempotent. Running reset again clears the graph marker as well as data, so bootstrap and verification must be run again afterwards.

### Non-destructive upgrade alternative

If retaining existing source and experiment data is necessary, run `04-upgrade-v1.2.0.cypher` against a v1.1.0 database, then run `03-verify-schema.cypher`. This only adds the `FindingPatternAssessment` node-key constraint and advances the marker. It **does not fabricate or backfill** typed assessments for historical candidate associations; those older records remain legacy evidence. Do not run both the reset/bootstrap sequence and the additive upgrade in the same rebaseline.

## Graph contract

### Source experiment and execution evidence

| Label | Identity | Purpose |
|---|---|---|
| `TestCase` | `testCaseId` | Original test question, independent of repeat executions |
| `TestBatch` | `batchId` | Group of repeated executions and their common runtime context |
| `Execution` | `executionId` | One immutable model execution |
| `Model` | `(provider, modelTag)` | Model identity |
| `ModelConfig` | `configId` | Captured inference configuration |
| `Schema` | `schemaId` | Exact schema asset version |
| `StaticGuidance` | `staticGuidanceId` | Composed static prompt context |
| `ReferenceContext` | `referenceContextId` | Runtime reference-context snapshot |
| `EffectiveSystemMessage` | `effectiveSystemMessageId` | Exact assembled message delivered to the provider |
| `Request` / `Response` | `requestId` / `responseId` | Transport and response evidence |
| `ValidationAssessment` / `ValidationFinding` | `assessmentId` / `findingId` | Versioned output validation |
| `FindingAnalysisAssessment` / `Finding` | `assessmentId` / `findingId` | Per-execution LLM finding analysis and evidence |

`Finding` carries the finding text, classifications, disposition, priority, and any recommendation fields. A recommendation is not a separate `Correction` node. `FindingAnalysisAssessment` is distinct from `ValidationAssessment`.

### Analysis run and pattern formation

| Label | Identity | Purpose |
|---|---|---|
| `AnalysisRun` | `analysisRunId` | One intentional analytical execution |
| `AnalysisScope` | `analysisScopeId` | Frozen execution population and eligibility boundary |
| `InputSnapshot` | `inputSnapshotId` | Immutable run input snapshot |
| `PatternMatchingRuleVersion` | `patternMatchingRuleVersionId` | Versioned pattern identity rule |
| `FindingPattern` | `findingPatternId` | Stable logical pattern identity |
| `FindingPatternSet` | `findingPatternSetId` | Pattern population for a run |
| `FindingPatternSnapshot` | `findingPatternSnapshotId` | Exact source membership and content for one run |
| `PatternOutcome` | `patternOutcomeId` | Run-level accounting outcome for a pattern snapshot |
| `PatternClassificationRequest` | `patternClassificationRequestId` | Persisted per-pattern request for classifying unassigned snapshots |

A logical `FindingPattern` may be encountered again in later runs. Each run gets its own immutable `FindingPatternSnapshot`; later observations do not mutate earlier membership or content. Unassigned-pattern classification now persists its `PatternClassificationRequest` and `LLMExecutionAttempt` before execution; only a validated response creates the `PatternOutcome`. The current matching implementation is conservative exact-content matching (`finding-pattern-exact-v1`). Substantive text, classification, target, disposition, priority, property-path or outcome changes produce a different logical identity.

A pattern snapshot retains both source finding IDs and their exact source execution mapping. The graph uses `INCLUDES_FINDING` with `sourceExecutionId` and confidence on the relationship; nested occurrence data is not written as a Neo4j node property.

### Finding batches and candidate formation

| Label | Identity | Purpose |
|---|---|---|
| `FindingBatch` | `findingBatchId` | Bounded LLM finding-generation batch |
| `FindingBatchInputSnapshot` | `findingBatchInputSnapshotId` | Exact batch input |
| `FindingBatchRequest` | `findingBatchRequestId` | Persisted request envelope before execution |
| `FindingBatchResult` | `findingBatchResultId` | Validated response only |
| `FindingPatternAssessment` | `findingPatternAssessmentId` | One exhaustive assessment and rationale for an input pattern |
| `Candidate` | `candidateId` | Application-owned proposed issue candidate |
| `CandidatePatternAssociation` | `candidatePatternAssociationId` | Typed, justified link from a candidate to an exact pattern snapshot |
| `CandidateCategoryAssignment` | `candidateCategoryAssignmentId` | Candidate category with source provenance |
| `InterventionProposal` | `interventionProposalId` | Original candidate-originated proposal |

Candidates are created only from validated `FindingBatchResult` records. Every input pattern must have exactly one `FindingPatternAssessment`; zero or more `CandidatePatternAssociation` records attach that assessment to issue candidates. Each association stores `associationRole` (`DIRECT_SUPPORT`, `CONTEXTUAL` or `COUNTER_EVIDENCE`), its own `rationale`, `evidenceField` and verbatim `evidenceExcerpt`. The assessment stores `assessmentRationale`. The graph relationship structure is `FindingBatchResult-[:HAS_PATTERN_ASSESSMENT]->FindingPatternAssessment-[:ASSESSES_PATTERN_SNAPSHOT]->FindingPatternSnapshot`, plus `FindingPatternAssessment-[:HAS_CANDIDATE_ASSOCIATION]->CandidatePatternAssociation` and `Candidate-[:HAS_PATTERN_ASSOCIATION]->CandidatePatternAssociation-[:ASSOCIATES_PATTERN_SNAPSHOT]->FindingPatternSnapshot`. Candidates retain `DERIVED_FROM` links only to snapshots with a `DIRECT_SUPPORT` association. All roles remain available through the typed association nodes. Only `DIRECT_SUPPORT` contributes to direct-support provenance, candidate categories and the deterministic `assigned_to_issue` outcome; contextual/counter-evidence remains inspectable but is never projected as issue support. Every candidate must have at least one direct-support association. IDs are assigned by the application and are idempotent within the source result and proposal ordinal. Similar titles/descriptions do not cause candidates to merge. Intervention proposals retain independent identity and provenance.

### Relationship assessment

| Label | Identity | Purpose |
|---|---|---|
| `ComparisonScope` | `comparisonScopeId` | Frozen eligible candidate population |
| `PairSelectionDecision` | `pairSelectionDecisionId` | Explicit selected/excluded/deferred pair decision |
| `RelationshipSubject` | `relationshipSubjectId` | Persistent proposition being assessed |
| `JudgementLogicVersion` | `judgementLogicVersionId` | Immutable judgement rules/prompt contract |
| `AssessmentCampaign` | `assessmentCampaignId` | One assessment pass over a defined scope |
| `AssessmentSelection` | `assessmentSelectionId` | Explicit immutable set of assessments used downstream |
| `AssessmentRequest` | `assessmentRequestId` | Persisted request before any provider call |
| `EvidenceSnapshot` | `evidenceSnapshotId` | Exact immutable evidence supplied to a judgement |
| `LLMExecutionAttempt` | `llmExecutionAttemptId` | One physical provider call/retry |
| `RelationshipAssessment` | `relationshipAssessmentId` | Validated semantic judgement |
| `AssessmentComparison` | `assessmentComparisonId` | Explicit A/B comparison of immutable assessments |

A candidate-comparison `RelationshipSubject` is symmetric and canonicalised by candidate IDs. Subject identity is independent of model, logic version, evidence, outcome and date. A new assessment request may reassess the same subject with a different campaign or evidence snapshot.

Candidate-pair outcomes are `SAME_UNDERLYING_ISSUE`, `RELATED_BUT_DISTINCT`, `UNRELATED`, and `INSUFFICIENT_EVIDENCE`. A failed provider call or invalid response is an execution failure, not an `INSUFFICIENT_EVIDENCE` assessment. A `RelationshipAssessment` is persisted only after output validation and successful attempt persistence.

### Grouping and descriptions

| Label | Identity | Purpose |
|---|---|---|
| `GroupingPolicyVersion` | `groupingPolicyVersionId` | Immutable grouping policy |
| `GroupingRun` | `groupingRunId` | Grouping against a frozen assessment selection |
| `GroupingPreview` | `groupingPreviewId` | Non-authoritative preview while scope is incomplete |
| `GroupingResult` | `groupingResultId` | Complete immutable grouping outcome |
| `GroupingConflict` | `groupingConflictId` | Contradictory equivalence component |
| `IssueGroup` | `issueGroupId` | Group scoped to one grouping run |
| `GroupMembership` | `groupMembershipId` | Candidate membership and provenance |
| `CandidateGroupingDisposition` | `candidateGroupingDispositionId` | One disposition per candidate per grouping run |
| `GroupDescriptionInputSnapshot` | `groupDescriptionInputSnapshotId` | Exact inputs to description generation |
| `DescriptionGenerationRequest` | `descriptionGenerationRequestId` | Persisted description request |
| `IssueGroupDescription` | `issueGroupDescriptionId` | Validated immutable description |
| `IssueGroupCategoryAssignment` | `issueGroupCategoryAssignmentId` | Inherited category and source provenance |

Only `SAME_UNDERLYING_ISSUE` contributes equivalence edges. `RELATED_BUT_DISTINCT` and `UNRELATED` prohibit a merge; `INSUFFICIENT_EVIDENCE` neither permits nor prohibits one. A contradictory assessment inside a transitive equivalence component creates a `GroupingConflict`; it is not resolved using confidence or recency. Incomplete scopes yield `GroupingPreview`, not a final `GroupingResult`.

Every candidate receives exactly one grouping disposition: `GROUPED`, `SINGLETON`, or `GROUPING_CONFLICT`. `IssueGroup` is a result-scoped identity; `GroupMembership` preserves each candidate's provenance. The group description is generated separately from an immutable input snapshot and may be regenerated without mutating the group.

### Relationship and semantic taxonomies

`RelationshipTypeDefinition` and `SemanticClassificationDefinition` provide identity-constrained homes for inspectable definitions. The current bootstrap creates their uniqueness constraints; the application still needs to seed and version the definition records and enforce allowed participant types/directions.

Semantic classification is distinct from a candidate's issue category. The planned classification vocabulary is `interpretive`, `structural`, `semantic`, `relationship`, `representation`, `ontological`, `validation`, `property_type`, and `guidance_gap`. Absence of classification is a separate coverage state, not a generic `other` value.

## Identity, immutability and accounting rules

- Every durable node has an application-owned identity protected by a Neo4j node-key constraint. Composite node keys cover identities such as one snapshot per pattern/run and one candidate disposition/membership per grouping run/candidate.
- Additional uniqueness constraints protect natural/idempotency keys such as a batch key, candidate proposal, relationship subject, request, and assessment result per request.
- The application creates canonical IDs, validates scope coverage, correlates provider responses, applies deterministic grouping, and checks lifecycle transitions. Database constraints form a second integrity boundary.
- Requests, evidence snapshots, execution attempts, assessments, pattern snapshots, grouping outputs and descriptions are immutable evidence. Reassessment or regeneration creates new records; historical results are not overwritten.
- Application-side LLM input batching, Neo4j persistence batching and in-memory processing remain independent policies.

## Current implementation status

The persistence-first analysis workflow is now connected to the Analysis controller. The old `IssueSynthesis`/`UnderlyingIssue` writer is no longer called by the Run Intervention Analysis control. Existing issue-synthesis module names and the console element IDs remain as internal UI identifiers, but the run itself delegates to `runPersistenceFirstAnalysis()` and writes the new graph contract.

Implemented in the current application code:

- The controller verifies the graph schema before starting, freezes the selected schema's saved execution population, and creates an `AnalysisRun`, `AnalysisScope` and `InputSnapshot`. Every execution in that population must already have a completed `FindingAnalysisAssessment`; a completed assessment with zero findings is valid, but an unassessed execution is not silently treated as a zero-finding result.
- Logical `FindingPattern` identities and immutable `FindingPatternSnapshot` records retain exact finding and source-execution provenance. Empty pattern populations are represented by an explicit empty `FindingPatternSet`.
- Finding-batch requests and exact input snapshots are persisted before provider execution. Request, batch and input-snapshot identities are scoped to the analysis run and batch, while a separate content hash allows identical provider payloads in different runs to be recognised without merging their provenance. Each physical LLM call has a persisted `LLMExecutionAttempt`; only validated responses create `FindingBatchResult` records.
- Application-owned candidates, exhaustive `FindingPatternAssessment` records, typed `CandidatePatternAssociation` records, category assignments and independent intervention proposals are persisted from validated results. The candidate associations carry role, rationale, evidence field and exact excerpt; pattern assessments retain their separate rationale.
- Only `DIRECT_SUPPORT` associations produce assigned `PatternOutcome` records. A pattern with no direct-support link receives its own persisted `PatternClassificationRequest` and execution attempt before a validated outcome is committed; contextual/counter-evidence links do not suppress this classification.
- The complete unordered candidate-pair population is frozen before pairwise assessment. Each pair has a persistent symmetric `RelationshipSubject`, an exact `EvidenceSnapshot`, a persisted `AssessmentRequest`, one provider-attempt record and a validated `RelationshipAssessment`. Pairwise LLM evidence contains source finding text and relevant semantic evidence, not application-generated candidate, pattern, execution or run IDs; application identity and provenance remain in the graph.
- A `JudgementLogicVersion` and model-specific `AssessmentCampaign` identify the comparison pass. Assessment requests validate their campaign, subject, evidence, model configuration and output contract references.
- Deterministic equivalence grouping persists an explicit assessment selection, grouping policy version, `GroupingRun`, `GroupingResult`, issue groups, memberships, conflicts and exactly one disposition per candidate.
- Incomplete comparisons produce a non-authoritative `GroupingPreview`; they do not produce a final grouping result.
- Run/Pause/Stop is connected to safe phase boundaries. Pause waits for the current operation and its graph checkpoint; Stop retains committed evidence and prevents final grouping if requested before that boundary.
- Provider success is kept distinct from downstream graph-write failure. Requests that could not commit a validated result are marked `RESULT_PERSISTENCE_PENDING` rather than incorrectly marking the provider attempt as failed.
- The existing Analysis Console logs immediately after Run Intervention Analysis is pressed, then records configuration loading, Neo4j connection, graph verification, pattern construction, finding batches, pattern classification, candidate comparisons and grouping. Each LLM request-start line places `progress n/N` immediately after the event name; no separate logging subsystem has been introduced.

The current implementation has not yet completed the wider workbench integration:

- The Sankey now reads the latest completed `IssueGroup` projection and displays candidate members and intervention proposals. The inspection panel exposes the members' typed pattern associations, their relationship rationale and exact evidence excerpt.
- Group-description generation and inherited `IssueGroupCategoryAssignment` persistence are not yet part of the run.
- Cross-group relationship profiles and the two-ring outcome/semantic-classification donut are not yet implemented.
- The assessment A/B comparison workflow, explicit taxonomy definition seeding/version management, and taxonomy participant-direction enforcement are not yet integrated.
- Pause/Resume works within the active browser process. Recovery/resumption of an interrupted run after a page reload, plus automated replay of `RESULT_PERSISTENCE_PENDING` records, remains future work.
- Failed provider calls are retained as failed attempts and prevent authoritative grouping; automated retry, context-capacity partition recovery and malformed-response repair have not yet been wired into this orchestration.

## Verification status

The current automated suite completes **all 28 regression test modules** with `node tests/run-all.mjs`. These tests exercise the controller and orchestration using an injected/mocked Neo4j query boundary. They do not establish that every Cypher statement has executed successfully on the user's live Neo4j server.

The previous live database was bootstrapped at v1.0.0 and upgraded for v1.1.0. This source archive now targets v1.2.0. The user must run the clean rebaseline sequence above (or explicitly choose the additive upgrade path) before using the new persistence code. The test suite here has not connected to the user's live Ollama or Neo4j instance; the first post-rebaseline application run remains the live integration test.

After the first successful UI run, execute `05-verify-latest-analysis-run.cypher` in the `neo4j` database. It is read-only and returns the latest `AnalysisRun` status plus counts for each persisted stage, including incomplete grouping previews.
