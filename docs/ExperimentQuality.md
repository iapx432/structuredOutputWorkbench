# A3 Experiment Quality · The Test Strategy within an Experiment

For the wider purpose of the laboratory and the evidence behind a design decision, start with [Test Strategy](TestStrategy.md). This document defines how an experimenter expresses and evaluates acceptance criteria.

**Document:** Experiment Quality (A3 conceptual design)  
**Status:** Agreed conceptual direction, current as of 2026-12-17. This document describes experimenter-authored evaluation criteria and the workbench's responsibility for applying and reporting them. It does not prescribe a universal definition of quality or a final Neo4j graph schema.

## 1. Principal separation: researcher and laboratory

The experimenter is the researcher. The experimenter defines what **good, bad, different, interesting or acceptable** means for the application capability being investigated. They define the Text corpus, author Unit Tests, choose evaluation scopes, create Groups and decide how the resulting evidence should be interpreted.

The workbench is the laboratory. It provides Domain and Experiment management, revision and sealing controls, orchestration, model/provider integration, test evaluation machinery, evidence and provenance capture, repeatability, comparisons, analytical tools, microscopes and reports. It must not invent acceptance criteria, impose a universal quality hierarchy, infer the meaning of a Group name, or decide what an application ought to accept.

| Experimenter — defines the research | Workbench — provides the laboratory |
| --- | --- |
| Defines the capability and its Domain boundary. | Maintains Domain, Text, asset and Experiment identities and revisions. |
| Defines Texts and their Experiment-specific corpus assignments. | Orchestrates executions against the exact sealed experimental configuration. |
| Defines what outcomes matter and authors Unit Tests. | Applies sealed test definitions to the specified frozen evidence population. |
| Contributes tests and organises them into Groups. | Resolves Group composition, prevents cycles, de-duplicates test evaluation and preserves membership provenance. |
| Decides which perspectives matter and what results mean. | Provides evidence capture, provenance, comparison, microscopes and reports. |
| Decides whether to change the Subject, Stimulus, Test Strategy or research design. | Preserves history and provides reliable facilities for those decisions. |

The engineering objective is not to make every experimental configuration produce an outcome that the workbench itself considers meaningful. It is to make the laboratory reliable: the intended Subject is exercised with the intended Stimulus, responses are preserved, the correct sealed tests are applied to the correct frozen evidence population, and the results can be inspected and compared.

The central quality contract is **explicit test-vector compliance**. A test vector records an experimenter's declared acceptable combination of one or more output property values. A Unit Test may define one or several acceptable combinations, including combinations that express required relationships between properties. The workbench evaluates the declared criterion; the experimenter determines its application significance.

## Execution and evaluation responsibility boundaries

The Workbench distinguishes three responsibility sub-scopes:

1. **Execution** owns delivery and capture of the LLM request/response, successfully or unsuccessfully.
2. **Schema Validation** determines whether captured structured output complies with the exact SchemaRevision requested by the ExperimentRevision.
3. **Unit Tests** judge the content of schema-valid structured output against experimenter-authored assertions.

A successful Experiment Execution is a completed and captured execution whose structured output has passed Schema validation. A request/response failure is an operational Execution failure. A captured response that fails Schema validation remains inspectable evidence but is excluded from Unit Test evaluation. It is not a failed Unit Test. Unit Tests do not evaluate an Execution whose output is schema-invalid.

Evaluation and reporting should make coverage explicit: total captured Executions, schema-valid Executions eligible for Unit Tests, schema-invalid Executions excluded, and Unit Test verdicts over the eligible population. This prevents a pass rate over eligible evidence from concealing structural failures or exclusions.

Unit Tests are optional before the first Experiment run. Test construction validity is distinct from evidence availability and from an evaluation verdict. Without eligible evidence, no verdict can be given. The intended authoring experience is to provide immediate construction feedback and, when suitable evidence exists, evaluate the test as it is being designed. Applicable Unit Tests should also be evaluated automatically when a new Experiment run produces eligible evidence.

The formal persisted `UnitTestEvaluation` remains bound to an exact sealed UnitTestRevision and a frozen Execution population. The implementation should not create a permanent evaluation record for every intermediate keystroke. The exact distinction between transient design-time feedback and formal persisted evaluations remains an implementation detail to resolve; it does not change the evidence and verdict boundaries above.

## 2. Experimental frame: Stimulus, Subject and Response

Stimulus–Subject–Response (SSR) describes the central relationship being investigated:

- **Stimulus:** the input presented to the system. A Domain owns generic Text identities and immutable Text Revisions. An ExperimentRevision selects exact Text Revisions and assigns each an Experiment-specific corpus role, such as Core, Extended or Outlier. The assignment is part of the experimental stimulus population; it is not a property of the Text itself.
- **Subject:** the System Under Test (SUT), meaning the configured interpretation system rather than the model in isolation. It includes the selected model and runtime configuration together with the pinned interpretation assets and provider context used by the ExperimentRevision.
- **Response:** what the Subject produced for a Stimulus. One Execution represents one invocation against one included Text Revision under one exact sealed ExperimentRevision. The Execution and its associated response/evidence preserve the structured output and available request/response material, validation, errors, model/runtime details, token use and performance.

The [revision Objective](TestStrategy.md#why-this-revision-exists) records what the researcher intends to learn. The ExperimentRevision freezes the experimental conditions: the Subject configuration and the selected Stimulus population. It is not itself a definition of what counts as a good Response. The Test Strategy is the Experiment-scope mechanism through which the experimenter defines how Responses and other Experiment outcomes are to be evaluated.

```mermaid
flowchart TB
    D[Domain]
    T[Text identity]
    TR[Sealed Text Revision]
    X[Experiment]
    ER[ExperimentRevision<br/>frozen Subject + Stimulus]
    CA[Text / corpus assignment]
    SUT[System Under Test<br/>model + assets + runtime]
    E[Execution]
    R[Response and captured evidence]
    TS[Test Strategy<br/>Experiment scope]
    UTR[Sealed Unit Test revisions]
    GR[Versioned Groups and inclusion]
    UI[One Unit Test instance<br/>one aggregate verdict + observations]
    D -->|owns| T
    T -->|has revisions| TR
    D -->|owns| X
    X -->|has revisions| ER
    ER -->|selects| CA
    CA --> TR
    ER --> SUT
    ER --> E
    CA --> E
    E --> R
    X --> TS
    TS --> UTR
    TS --> GR
    UTR --> UI
    R -->|is evaluated by| UI
    GR -->|select and compose| UTR
```

The diagram is conceptual. It does not decide whether a Text/corpus assignment, Test Strategy, Group, Unit Test or evaluation instance must be a Neo4j node or relationship. It expresses ownership, scope and evaluation responsibilities only.

The distinction between corpus role and Group is important. `Core`, `Extended` and `Outlier` describe why a Text Revision is included in an Experiment's Stimulus population. `ERROR`, `WARNING`, `INFO`, `COMPLETENESS`, `CONSISTENCY`, or any other Group names are experimenter-chosen perspectives for examining outcomes. These vocabularies have no implied hierarchy or automatic relationship.

## 3. Test Strategy and Unit Tests

A **Test Strategy** is the experimenter's Experiment-scope collection of Unit Tests and Groups. It defines what is to be examined in the outcomes of an Experiment and how the experimenter wants to organise those evaluations. Tests are not owned by individual Text/corpus assignments. They are not constrained to evaluating a single Text or a single Execution.

A **Unit Test** is an independently identified, experimenter-authored evaluation mechanism owned by the stable Experiment. It is not owned by an individual Text/corpus assignment or by an ExperimentRevision. Its revision contains the test definition and names the evaluator that interprets it.

The Unit Test does not carry its own execution-population selector in the MVP. A `UnitTestEvaluation` explicitly binds one sealed UnitTestRevision to one exact ExperimentRevision and one frozen population of Executions from that ExperimentRevision. The MVP uses the whole relevant frozen population of schema-valid Executions for that evaluation; captured schema-invalid Executions are excluded, and it does not provide per-test filtering or selective targeting. The built-in evaluator applies its expression independently to each Execution in that population and records one observation per Execution. More specialised evaluator behaviour can be introduced through the evaluator extension point, but it must receive the same explicitly identified, read-only evidence population.

The UnitTestRevision records:

- its human-readable title and purpose/description;
- its expression, which states the acceptance criterion;
- the evaluator identity and exact evaluator version that interpret the expression.

The stable UnitTest identity separately records its originator/contributing team. Accepted combinations or comparison rules are limited by the selected evaluator's supported expression language.

The Unit Test is Experiment-scoped and produces one verdict for its evaluation instance. Individual Execution-level PASS/FAIL observations explain where the criterion was or was not met; they are not separate Unit Tests or separate aggregate verdicts. The MVP does not introduce statistical testing, percentage thresholds, arbitrary population selectors or a general-purpose aggregation language.

### Explicit acceptance combinations

The broader Test Strategy concept permits experimenters to define acceptable combinations and relationships among property values. The initial built-in MVP is deliberately narrower: one expression refers to one Schema property attribute and compares it with one quoted string. A test that needs multi-property correlation, Boolean composition or another comparison form requires a future or separately supplied evaluator; that capability is not implied by the MVP grammar. The experimenter remains the authority on which combinations are acceptable.

For example, a test might accept either of these combinations:

```json
[
  {
    "destination.type": "Address",
    "destination.name": "14 Market Street, Oxford"
  },
  {
    "destination.type": "Address",
    "destination.name": "14 Market St, Oxford"
  }
]
```

The values are alternatives for one criterion. A response with the right name but an incompatible type does not satisfy either declared combination. This example illustrates the broader quality-specification concept; the initial built-in MVP does not yet provide syntax for expressing these multi-property alternatives in one UnitTest expression.

### Test originator and evaluation perspective are different

Tests can be contributed by different teams or roles. The originator records who authored, contributed or is responsible for a test. Group membership records which evaluation perspective chooses to include it. These are separate facts.

For example, an Integration team can maintain tests concerning service and interface behaviour. A QA Sign-off Group can choose to include all or selected Integration tests in its wider test strategy. Inclusion does not transfer ownership of the test, and the Integration team does not have to place every test it owns into the QA Sign-off perspective.

The workbench should preserve originator/provenance information, but should not infer test ownership from Group membership or infer Group membership from test originator.

### Unit Test logic: a small expression and a replaceable evaluator

A Unit Test definition contains an expression describing the criterion to apply. The initial built-in MVP deliberately supports a very small expression form:

```text
schema.property.attribute = "value"
```

For example:

```text
schema.time.value = "17:00"
schema.time.status = "resolved"
schema.locationType.value = "Address"
```

The expression has three conceptual parts: a logical reference (`schema.property.attribute`), an equality operator (`=`), and a quoted string value. For the initial built-in evaluator, equality means an exact string comparison. It does not silently trim, change case, parse dates, coerce types or perform other transformations.

The `schema` namespace is a logical address, not a physical JSON path. The `property` identifies a property in the SchemaRevision pinned by the Experiment; `attribute` identifies the attribute to inspect, such as `value`, `status` or `confidence`. The evaluator parses the logical reference and uses the read-only reference-resolution facility supplied in `experimentContext` to obtain the value from the pinned SchemaRevision and structured response evidence for each applicable Execution. Test definitions must not depend on the current physical storage path of that response. The initial MVP supports this Schema namespace only; other namespaces can be considered when a real test requirement needs them.

The initial grammar is intentionally restricted to one reference, one equality comparison and one quoted string literal per expression. It does not initially provide Boolean composition (`AND`/`OR`), regular expressions, numeric conversion, arithmetic, collection operators, statistical evaluation or embedded scripts. These are not MVP requirements. A Unit Test can still be evaluated across several applicable Executions: the evaluator applies the expression at Execution grain and records one PASS/FAIL observation for each Execution.

For the initial built-in equality evaluator, each applicable Execution is checked independently. A matching value produces `PASS`; a non-matching value produces `FAIL`, with the observed value and source evidence retained. The Unit Test instance produces one overall verdict: `FAILED` if any applicable Execution observation fails, otherwise `PASSED` when all applicable observations pass. This is a simple test rule, not a statistical or numerical aggregation. The rule belongs to this evaluator implementation; the workbench does not impose it on every possible evaluator.

The evaluator is a replaceable capability behind a small interface, conceptually:

```javascript
const result = await evaluateUnitTest(expression, experimentContext);
```

The workbench owns orchestration and supplies a read-only `experimentContext` representing the exact ExperimentRevision and frozen evidence population. It provides the facilities needed to access the relevant Execution evidence and resolve supported logical references. The evaluator owns interpretation of the expression: it parses the string, chooses its comparison/conversion semantics, creates the per-Execution observations and determines the Unit Test verdict. The evaluator must not mutate the source evidence.

The built-in MVP evaluator implements only the restricted exact-string equality expression above. The expression is declarative data: **it must not be passed to `eval()`, `Function()` or otherwise executed as JavaScript**. Alternative evaluators must preserve that boundary too; their own JavaScript module is executable code, but the Unit Test expression it interprets is not. A malformed or unsupported expression must be reported explicitly rather than interpreted as executable code. A successful evaluation returns the standard Unit Test result contract (`state`, `verdict` and `result`); an operational failure returns `state = "failed"` and preserves diagnostic information. A criterion mismatch is not an operational failure: the instance completes with `state = "completed"` and `verdict = "FAILED"`.

For example, the built-in evaluator may return a result shaped like this after checking the applicable Executions:

```json
{
  "state": "completed",
  "verdict": "FAILED",
  "result": {
    "observations": [
      {
        "executionId": "E003",
        "reference": "schema.time.value",
        "expectedValue": "17:00",
        "observedValue": "16:45",
        "verdict": "FAIL"
      }
    ]
  }
}
```

The full result retains one observation for each applicable Execution. The example shows only one failed observation for compactness; the Unit Test still has one overall verdict.

The evaluator boundary deliberately allows another developer or team to supply a different implementation. For example, an evaluator could support:

```text
schema.confidence.value > 0.9
```

That evaluator would own its parser, type conversion and comparison rules. It could use its own libraries and dependencies, while implementing the same interface and result contract. The workbench would not need to understand the evaluator's internal expression language. The same extension could support other comparison methods, such as regular expressions, if a real requirement justified them.

The workbench records evaluator identity and version with each Unit Test instance, alongside the exact Unit Test revision and evidence population. This preserves the meaning of historical evaluations if an evaluator is later changed. Evaluator identity/version and content integrity are part of the provenance contract; the exact metadata fields remain implementation design.

Independently developed JavaScript ES-module evaluators, including modules published through a CDN and importing their own pinned dependencies, are a future extension possibility. The MVP does not build a dynamic module loader, evaluator registry, plugin marketplace or remote-code approval system. It establishes the interface and provenance boundary first. Any future remote evaluator loading must address source trust, immutable versioning, content integrity and browser security policy before it is enabled.

The intended separation is therefore:

- **Experimenter:** authors the Unit Test expression and decides what the comparison means for the application requirement.
- **Evaluator:** parses the expression, resolves/compares values using the supplied read-only context, records observations and returns the test state/verdict/result.
- **Workbench:** selects the evaluator, supplies the frozen context, orchestrates execution and retry, persists provenance and evidence, and provides microscopes and reports.

## 4. Groups: perspectives and composition

A **Group** is a named Experiment-scope collection of Unit Tests, organised around a perspective, concern, team contribution or classification chosen by the experimenter. Groups can select tests that target different Texts, multiple Texts, repeated executions or aggregate Experiment outcomes. A Group is not restricted to the scope of one Text/corpus assignment.

Groups are not quality layers. There is no implied minimum-to-strict hierarchy, cumulative threshold or mandatory nesting. Their composition may be:

- **Orthogonal:** independent perspectives with no shared tests or inclusion relationship.
- **Overlapping:** the same Unit Test is a member of more than one Group.
- **Nested/composed:** one Group explicitly includes another Group or selected tests from it.
- **Mixed:** a Group has its own direct tests and includes all or selected tests from other Groups.

These arrangements are all valid. Nesting is deliberate and explicit; it is never inferred from a name such as `ERROR` or `WARNING`.

### Orthogonal example

```text
Group ERROR
  - destinationRequired
  - unsupportedOperation

Group WARNING
  - destinationNameNonCanonical
  - quantityNeedsNormalisation

Group INFO
  - sourcePhrasePreserved
```

The Groups are independent. A result in one Group does not automatically affect the others.

### Overlap example

```text
Group ERROR
  - destinationRequired

Group COMPLETENESS
  - destinationRequired
  - quantityPresent
```

`destinationRequired` is the same Unit Test identity in both Groups. Its Unit Test instance and evaluation evidence are not duplicated merely because it contributes to two perspectives.

### Explicit inclusion syntax

A Group can include all effective members of another Group, or one individual member:

```text
#include groupName
#include groupName.testName
```

The intended semantics are:

- `#include groupName` includes all effective Unit Test members of that Group, including tests it receives through its own inclusion declarations.
- `#include groupName.testName` includes only that identified Unit Test member, not the whole Group.
- Inclusion is directional. If `ERROR` includes `WARNING`, `WARNING` does not thereby include `ERROR`.
- Whole-Group inclusion is transitive. If A includes B and B includes C, A receives B's effective members, including C's members.
- A Group may combine its own direct Unit Tests, whole-Group inclusions and individual-test inclusions.

Example:

```text
Group INTEGRATION
  - serviceResponds
  - destinationServiceContract
  - responseSchemaValid

Group QA-SIGNOFF
  - requiredPropertiesPresent
  - userOutcomeAcceptable
  #include INTEGRATION

Group RELEASE-BLOCKERS
  - noCriticalDataLoss
  #include QA-SIGNOFF.requiredPropertiesPresent
  #include INTEGRATION.destinationServiceContract
```

`QA-SIGNOFF` includes all effective Integration tests. `RELEASE-BLOCKERS` includes only the specifically named tests from the other Groups, in addition to its own direct test. The originator of each included Unit Test remains unchanged.

An individual reference must resolve unambiguously to one Unit Test member of the named Group. Missing or ambiguous references are invalid. Inclusion is local to the relevant Experiment Test Strategy; cross-Experiment inclusion is not implicit. Circular inclusion is invalid and must be detected rather than silently truncated. The stable `testKey` provides the human-readable reference during authoring. When a Group is sealed, its composition must resolve to exact immutable revisions: direct Unit Test membership pins the selected UnitTestRevision, and a whole-Group inclusion pins the selected GroupRevision. A sealed Group must not depend on a mutable identity-level membership or an implicit `latest` reference.

Direct membership and membership obtained through inclusion must remain distinguishable for inspection. A Group should be able to explain not only which tests are in its effective set, but why each test is there and through which inclusion path it arrived.

## 5. De-duplication and evaluation identity

A sealed UnitTestRevision is applied once within its owning Experiment to one defined, frozen Execution population drawn from one exact ExperimentRevision, regardless of how many Groups or inclusion paths reference it. This creates one UnitTestEvaluation, one execution of the test logic and one aggregate verdict. For the MVP, the population is the whole relevant frozen population of schema-valid Executions for that evaluation; captured schema-invalid Executions are excluded, and the test itself does not define a separate selector or subset. The built-in evaluator checks each Execution independently and records the individual observations that support the one Unit Test verdict.

For example, the built-in MVP may inspect five Execution outcomes and record two failed observations. Its rule is that any failed observation makes the single Unit Test verdict `FAILED`, supported by all five observations and the detail that two failed. It is not five Unit Test instances or two separate Unit Test failures. This rule belongs to the built-in evaluator; an alternative evaluator may define its own semantics, while the workbench does not impose a universal aggregation rule.

If `destinationRequired` is a direct member of `COMPLETENESS`, is included by `ERROR`, and is also reached through another included Group, there is still one Unit Test instance, one aggregate verdict and one set of supporting observations for that sealed test revision and evidence population. The verdict and observations can contribute to every Group whose effective membership contains the test.

The de-duplication rules are:

- The same Unit Test identity/revision reached through several paths is not evaluated repeatedly.
- A Unit Test that belongs to several Groups has one evaluation instance; Groups reuse its result.
- Within one Group's effective membership, the same Unit Test appears once even if several paths reach it.
- Different Unit Test identities are not merged merely because their names or contents look similar. Similarity is not identity.
- Direct Group membership, inherited membership and inclusion paths remain inspectable.

The `UnitTestEvaluation` identifies the exact ExperimentRevision and frozen Execution population being examined. In the MVP, the built-in evaluator examines every Execution in that population independently, producing one PASS/FAIL observation per Execution and one overall Unit Test verdict. The observation grain is therefore the individual Execution; it does not create multiple UnitTestEvaluation instances. Group membership does not change the population, select a subset or expand the evaluation.

Group-level summaries are derived views over their effective Unit Test results. They do not create duplicate Unit Test evaluations. The workbench must not assume every Group is a binary pass/fail gate, that all members have equal significance, or that one failed test automatically determines a Group's overall status. Any normative roll-up rule must be explicitly authored. Otherwise, the workbench should show individual outcomes and transparent descriptive summaries without inventing a judgement.

## 6. Unit Test identity, revisions and sealing

A Unit Test has a stable identity owned by one stable Experiment. Its definition evolves through separately identified immutable revisions. Ownership is represented by the Experiment-to-UnitTest relationship; the UnitTest does not need a duplicated `experimentId` property to express a second source of ownership truth.

### Stable UnitTest identity

The stable identity contains the facts that must persist while the logical test remains the same:

| Property | Responsibility |
| --- | --- |
| `unitTestId` | System-generated, immutable identity of the logical test. |
| `testKey` | Stable, machine-friendly reference, unique within its owning Experiment. |
| `originator` | Team, role or individual that contributed or owns the test definition. |
| `createdAt` | Creation timestamp. |
| `createdBy` | Identity of the person or account that created the UnitTest record. |

The `testKey` is immutable for the lifetime of the UnitTest. The UI may generate it from the initial title, converting spaces to dashes (and applying the agreed key normalisation), then check uniqueness within the Experiment. The generated key should be visible to the user at creation. Once the UnitTest identity exists, the key is not renamed; later human-readable naming changes belong in a UnitTestRevision's `title`. Group inclusion references use the stable `testKey`, not the mutable display title.

`originator` and `createdBy` are different facts. The originator describes the team or person behind the test contribution; `createdBy` records who actually created the record. The UI should provide a sensible originator default from the current operator/team configuration where available, with a configured `admin` fallback in a simple installation. The user may select or amend the originator at creation as appropriate. Group membership does not change originator attribution.

### UnitTestRevision definition

Each UnitTest has an ordered history of definition revisions. The agreed target shape is:

| Property | Responsibility |
| --- | --- |
| `unitTestRevisionId` | Immutable identity of this particular definition revision. |
| `unitTestId` | Stable parent UnitTest identity. |
| `version` | Human-readable revision number, allocated when sealed. |
| `title` | Human-readable test title; may change between revisions. |
| `description` | Explanation of the test's purpose and intent. |
| `expression` | Test logic as text, interpreted by the named evaluator. |
| `evaluatorId` | Identity of the evaluator implementation. |
| `evaluatorVersion` | Exact evaluator version used to interpret the expression. |
| `contentHash` | Integrity fingerprint of the canonical sealed definition. |
| `lifecycleStatus` | `draft` or `sealed`. |
| `createdAt`, `createdBy` | Revision creation provenance. |
| `sealedAt`, `sealedBy` | Sealing provenance. |

The canonical definition hash covers the revision's authored definition and its evaluator identity/version, including the title, description and expression. Lifecycle and provenance metadata (`createdAt`, `createdBy`, `sealedAt`, `sealedBy`, `lifecycleStatus`) are not part of the content hash. Evaluator implementation integrity/provenance may additionally be recorded with the evaluation; exact storage fields remain implementation design.

A draft UnitTestRevision is editable. Sealing validates and freezes the complete definition and allocates its next version. A sealed revision cannot be edited or deleted while referenced by evaluations or evidence. Changing the title, description, expression, evaluator identity/version or any other part of the test's meaning creates a new draft and then a new sealed revision. It does not alter or invalidate outcomes produced by an earlier revision.

A new UnitTestRevision may be applied once to the same already-frozen Execution population, because it is a new definition that has not previously been evaluated. The previous revision and its evaluation remain unchanged. A sealed UnitTestRevision is not reused against another ExperimentRevision or a different evidence population.

The UI may eventually offer an `enabled` flag on UnitTestRevision to de-scope a test from future reporting or execution. This is deliberately deferred. Its meaning—whether it affects execution, reporting or both—has not been decided. It is not part of the current target shape, and de-scoping must not delete or invalidate historical evaluations.

The stable Group identity evolves through independently sealed GroupRevisions. A change to a Group's purpose, direct Unit Test membership or inclusion references creates a new GroupRevision; it never changes the meaning of an earlier sealed Group. Each sealed GroupRevision pins the exact UnitTestRevision and GroupRevision references that define its composition. The Test Strategy is the Experiment-scope organising concept for Unit Tests and Groups; whether it also needs a separate aggregate identity/revision is still open.

### Test revisions are separate from experimental re-execution

The ExperimentRevision freezes the Stimulus and Subject configuration. Executions under that revision produce Response evidence. A UnitTestEvaluation then identifies and freezes the Execution population from that exact ExperimentRevision; the UnitTestRevision does not select or filter its own population in the MVP. The Test Strategy is Experiment-scoped but is revisioned independently from the experimental configuration and the captured Responses. This separation is intentional:

- Changing the model, interpretation assets, runtime configuration or Text population changes the experimental conditions and requires a new ExperimentRevision and, where needed, new Executions.
- Changing only an acceptance criterion creates a new Unit Test revision. It does not require the model to run again.
- A newly sealed Unit Test revision that has not previously been evaluated may be applied to the same already-frozen Experiment evidence population. This creates a new Unit Test instance and new evaluation evidence for the new definition; it is not a re-run of the previous revision.
- A sealed Unit Test revision is applied only once, to one frozen evidence population. It is not applied again to a different population. If the experimenter needs to assess a different population, that requires a new Unit Test revision; the original revision and its result remain unchanged.

Thus the researcher can refine what they consider acceptable while retaining the original responses. The workbench can apply the new criterion to the existing evidence without rewriting the Experiment, changing the captured responses or repeating model execution.

## 7. Unit Test instance state, verdict and retry rules

A UnitTest definition/revision is not itself an execution. Applying a sealed UnitTestRevision to its defined frozen Experiment evidence population creates one **UnitTestEvaluation** (the operational Unit Test instance). The evaluation represents one logical application of the test definition to that population, not one instance per Execution. It records the exact UnitTestRevision, ExperimentRevision, frozen Execution population and relevant evaluator version. Operational retries, if required, are attempts within that same evaluation; they do not create new evaluation records or new verdicts. Its `state` is operational; its `verdict` is the single overall outcome of applying the test logic. The persisted `state` field has the operational lifecycle required for reliable orchestration:

```text
pending -> running -> completed
                    -> failed -> running (retry permitted)
```

The allowed states are:

| State | Meaning |
| --- | --- |
| `pending` | The instance exists and is awaiting evaluation. |
| `running` | The evaluation is in progress. |
| `failed` | Evaluation did not complete successfully because of an operational failure, such as a software bug, exception or infrastructure problem. |
| `completed` | The test logic completed successfully; its aggregate verdict and supporting result are persisted. |

**Operational state is not the test verdict.** A test that completes successfully and discovers that one or more observations violate its acceptance criteria is `state = completed`, not `state = failed`. Its aggregate `verdict` may be `PASSED`, `FAILED` or, where the defined criteria cannot be assessed from the available evidence, `NOT_EVALUABLE`. These are verdicts, not operational states.

The terms have distinct responsibilities:

- `UnitTestEvaluation.state` — operational lifecycle of the evaluation instance: `pending`, `running`, `failed` or `completed`.
- `UnitTestEvaluation.verdict` — the single overall outcome produced by the evaluator when the instance completes. It is absent/null until completion.
- `UnitTestEvaluation.result` — the supporting result detail: individual observations/checks, observed values, failure locations, explanations and references to source evidence. It supports the verdict; it is not a second verdict.

For example, with five Executions and two failed observations, the UnitTestEvaluation has `state = completed`, `verdict = FAILED`, and a result containing all five observations and their evidence references. Under the built-in MVP evaluator, any failed observation makes the overall verdict `FAILED`. An alternative evaluator may implement different semantics; the workbench reports the evaluator's result rather than imposing its own rule.

The execution rules are strict:

1. A sealed UnitTestRevision is applied once within its owning Experiment to one defined frozen Execution population from one exact ExperimentRevision. That creates one UnitTestEvaluation and one evaluation process. In the MVP, the built-in evaluator checks each Execution independently and produces one observation per Execution plus one overall verdict. Only an operational failure that prevents completion permits another attempt within the same evaluation. The same sealed revision is not applied again to a second evidence population or ExperimentRevision.
2. A `completed` UnitTestEvaluation is terminal. It must not be run again, and its verdict and result must not be overwritten.
3. A `failed` UnitTestEvaluation may be retried only because the test logic did not complete operationally. The retry continues the same logical instance and must retain the history of prior attempts and operational failures.
4. An acceptance-criterion violation is not an operational failure and is not a reason to retry. It contributes to the overall verdict according to the selected evaluator's declared semantics. Evidence that cannot be assessed is represented as `NOT_EVALUABLE`; inability to execute the evaluator is an operational failure.
5. A newly revised and sealed Unit Test is a new definition and may be applied once to the same frozen Experiment evidence population. It receives a new instance, aggregate verdict and result; the earlier revision and result remain intact. This is a new test definition, not a rerun of the earlier revision.
6. Group membership and inclusion do not create additional instances or retries. A test referenced through multiple Groups is still executed once, and its aggregate verdict and observations are reused.

The frozen evidence population is part of the UnitTestEvaluation and must identify exactly which Execution records from its one ExperimentRevision were considered. For the MVP, it is the whole relevant frozen population of schema-valid Executions; captured schema-invalid Executions are excluded, and there is no UnitTest-specific filter or selector. Adding more Executions later must not silently enlarge an existing evaluation's population or justify rerunning a completed instance. A sealed UnitTestRevision is bound to one evaluation against one ExperimentRevision and one frozen Execution population. If another population needs to be assessed, the experimenter creates and seals a new UnitTestRevision; it receives a new evaluation instance and result. The earlier instance is never overwritten or reused.

### UnitTestEvaluation target structure

A `UnitTestEvaluation` is the one operational instance created when a sealed `UnitTestRevision` is applied to its one frozen evidence population. Its conceptual target properties and relationships are:

| Field / relationship | Responsibility |
| --- | --- |
| `unitTestEvaluationId` | Stable identity of this logical evaluation instance. |
| UnitTestRevision reference | Exactly one sealed revision being evaluated. |
| ExperimentRevision reference | Exactly one exact experimental context. |
| Frozen Execution population | Explicit membership of the exact Execution records considered; all belong to the referenced ExperimentRevision. This is a relationship/population, not a mutable query. |
| `state` | Operational lifecycle: `pending`, `running`, `failed` or `completed`. |
| `verdict` | Aggregate outcome: `PASSED`, `FAILED`, `NOT_EVALUABLE` or null until a completed outcome exists. |
| `createdAt`, `createdBy` | Evaluation creation provenance. |
| `startedAt`, `completedAt` | Evaluation lifecycle timestamps, where applicable. |

These are conceptual properties and relationships, not a decision that all references must be stored as scalar ID properties or that the population must be an embedded array. The eventual graph model should express identity and association at the appropriate grain.

A sealed `UnitTestRevision` has at most one `UnitTestEvaluation`. That evaluation binds it to one ExperimentRevision and one frozen Execution population. A new UnitTestRevision can create a new evaluation against the same already-captured population; the existing revision/evaluation pair is never reused.

### EvaluationAttempt

Each operational attempt belongs to exactly one `UnitTestEvaluation`. Attempts have their own identity and are retained as append-only history. A retry creates another attempt under the same evaluation; it does not create another evaluation.

The conceptual attempt record contains:

| Field | Responsibility |
| --- | --- |
| `evaluationAttemptId` | Unique identity of this attempt. |
| `attemptNumber` | Sequential attempt number within the evaluation. |
| `state` | Attempt execution state, such as `running`, `failed` or `completed`. |
| `startedAt` | Attempt start time. |
| `completedAt` | Attempt completion time, when applicable. |
| `errorCode` | Operational error identifier, if the attempt failed. |
| `errorMessage` | Diagnostic explanation of an operational failure, if available. |

A failed attempt may have produced partial diagnostic observations before an operational failure. Those observations remain attached to that failed attempt and must not be mistaken for the authoritative completed result. A later successful attempt retains its own observations. The earlier failed attempt and its diagnostics remain inspectable.

### EvaluationObservation

Observations belong to an individual `EvaluationAttempt`, not directly to the `UnitTestEvaluation`. In the built-in MVP, the evaluator produces one observation for each applicable Execution in the frozen population. Each observation identifies the source Execution and the logical reference examined.

The conceptual observation contains:

| Field / relationship | Responsibility |
| --- | --- |
| `evaluationObservationId` | Identity of the observation, if represented independently. |
| EvaluationAttempt reference | The specific attempt that produced this observation. |
| Execution reference | The canonical source Execution whose evidence was examined. |
| `reference` | Logical evidence address, for example `schema.time.value`. |
| `expectedValue` | Value required by the test expression. |
| `observedValue` | Immutable snapshot of the value actually resolved and examined by the evaluator. |
| `verdict` | Observation outcome: `PASS`, `FAIL` or, where evidence cannot be assessed, `NOT_EVALUABLE`. |
| diagnostic detail | Optional explanation, resolution status or error detail that helps inspect the observation. |

`observedValue` is intentionally a copy of the specific value the evaluator saw. It preserves the evaluation-time comparison and makes the observation independently inspectable. It does not replace, modify or become an alternative authority for the original Execution evidence. The Execution remains canonical; the observation snapshot records what was examined for this attempt.

For example:

```json
{
  "executionId": "execution-003",
  "reference": "schema.time.value",
  "expectedValue": "17:00",
  "observedValue": "16:45",
  "verdict": "FAIL"
}
```

The source Execution relationship should be retained alongside the snapshot. If a reference is absent, the structured output is unusable or the evidence cannot support the comparison, the evaluator may record `NOT_EVALUABLE` rather than treating the condition as an operational crash. A completed evaluation can therefore have a `NOT_EVALUABLE` verdict. The precise evaluator semantics for mixed sets of PASS, FAIL and NOT_EVALUABLE observations remain part of the evaluator contract; the workbench must not invent an additional universal roll-up rule.

For a completed evaluation, the observations from its successful completed attempt are the authoritative observations supporting the evaluation's verdict. Observations from failed operational attempts remain diagnostic history only. The `UnitTestEvaluation.result` is the resulting evaluation summary/verdict and its supporting successful-attempt observations; it must not blur observations from different attempts.

This completes the conceptual distinction:

- `UnitTestEvaluation` identifies what definition was applied to what frozen evidence population and records the final operational state and aggregate verdict.
- `EvaluationAttempt` records each operational attempt, including retry history.
- `EvaluationObservation` records what one attempt examined for an individual Execution, including the value snapshot and observation verdict.


## 8. Controlled comparisons

This model supports controlled model comparisons while keeping the experimenter's acceptance criteria explicit.

For example:

| Experimental dimension | Experiment A | Experiment B |
| --- | --- | --- |
| Domain and capability | Same | Same |
| Text Revisions and corpus roles | Same | Same |
| Interpretation assets | Same | Same |
| Runtime conditions | Same except intended model variable | Same except intended model variable |
| Unit Test criteria and evaluation semantics | Equivalent | Equivalent |
| Group definitions and inclusion composition | Equivalent | Equivalent |
| Model | Qwen3.5:4b | Qwen3.8:27b |

Each Experiment has its own frozen response population and corresponding test evaluation evidence. For a valid model-only comparison, the experimenter must ensure that the test definitions, evaluation scopes, evaluator versions and Group composition are equivalent; the workbench should expose differences rather than silently treating non-equivalent Test Strategies as the same.

Repeated Executions can then show whether each model meets the experimenter's criteria, and with what consistency. The report can compare outcomes by Unit Test, Group, Text/corpus role and repeat population. The conclusion remains the experimenter's: the workbench shows evidence that one model met the declared criteria more often or more consistently; it does not invent a universal score of model quality.

## 9. Laboratory facilities and microscopes

The workbench's responsibilities follow from this separation:

- **Orchestration:** run the exact sealed ExperimentRevision against the intended Text population and preserve each individual Execution.
- **Evidence capture:** preserve responses, validation, runtime, model, token and performance evidence with exact provenance.
- **Test evaluation:** create one Unit Test instance per authorised application of a sealed test revision to a frozen evidence population; manage `state` (`pending`, `running`, `failed`, `completed`), produce one aggregate `verdict`, and preserve the supporting `result` observations and retry history.
- **Group resolution:** expose direct membership, effective membership, inclusion paths, overlap, missing references and cycles.
- **De-duplication:** ensure multiple Group memberships never multiply the underlying Unit Test evaluation.
- **Microscopes:** inspect the UnitTest identity and revision, accepted expression, evaluator identity/version, exact frozen Execution population, one aggregate verdict, per-Execution observations and failure locations, counts, attempts, operational state and Group membership path.
- **Comparisons and reports:** compare equivalent Test Strategies across Experiments while retaining the underlying Execution and Unit Test evidence grain.

The workbench supplies the facilities and makes their operation observable. It does not decide which tests are important, which Group should exist, what acceptance criteria are correct, or what the results mean for the application.

## 10. Design points still open

The conceptual responsibilities and execution semantics above are the agreed direction. The following implementation details remain open:

1. Exact graph representation for Test Strategy, Unit Test identity/revisions, Groups, inclusion references, Unit Test instances and retry attempts. A separate node should be used where independent identity, lifecycle or relationships justify it; relationship properties should otherwise carry association facts.
2. Exact authoring format and parser/validator for `#include groupName` and `#include groupName.testName`.
3. Detailed grammar validation, escaping rules, and precise missing/null/reference-resolution diagnostics for the initial expression `schema.property.attribute = "value"`.
4. The final JavaScript evaluator function signature and exact `experimentContext` and result payload shapes. The boundary is established: the evaluator receives an expression and read-only context and returns operational state, one verdict and supporting observations.
5. The initial built-in evaluator's precise handling of invalid references and empty evidence populations.
6. How alternative evaluator identities, versions, content hashes and dependency provenance are represented. Dynamic loading of externally hosted evaluators is a future capability, not an MVP requirement.
7. Whether a separate aggregate TestStrategy identity/revision is warranted. Group definitions themselves have independently sealed revisions, and each sealed GroupRevision pins the exact UnitTestRevision and GroupRevision dependencies that define its composition.
8. How equivalent Test Strategies are copied, cloned or compared across separate Experiments without creating implicit cross-Experiment ownership.
9. Exact conditions and transaction boundaries for freezing an ExperimentRevision's Execution population and associating that immutable population with a UnitTestEvaluation.

These details do not weaken the central contract: the experimenter defines the Test Strategy; sealed definitions and frozen populations give evaluations a precise meaning; the workbench applies each test once, preserves failures and completed results, and provides useful microscopes and reports.
