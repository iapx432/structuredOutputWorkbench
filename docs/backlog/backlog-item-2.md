# 2 · Review the roles of Guidance as experimental test targets

[Development backlog](backlog.md) · Paul and Iris · 26 December 2026 · **Review backlogged; design open**

**Purpose.** Investigate the distinct roles of Guidance after separating Policies and other independently meaningful Asset Types. Establish whether the roles provide useful experimental variables and test targets. No new Guidance content schema, separate Asset Types or delivery priority is decided by this item.

## Why this matters

The [Asset Type Registry](../../js/asset/assetTypeRegistry.js) now shows [Policy](../reference/WorkbenchGlossary.md#policy) and Guidance separately in navigation and editor previews. Policy declares obligations, permissions and prohibitions. Guidance describes an approach to the task. Unit Tests can assess the resulting behaviour.

The review remains open. Does separating Policy make the remaining roles of Guidance easier to recognise, vary and evaluate? The preview does not implement Policy content or enforcement.

## Candidate Guidance roles

| Role | Purpose | Example |
|---|---|---|
| Orientation | Establish a useful perspective from which to approach the task. | Interpret the Text as a description of a journey rather than a sequence of unrelated locations. |
| Attention | Direct attention towards potentially significant information. | Pay particular attention to temporal expressions associated with movement verbs. |
| Decomposition | Break a complex interpretation into manageable parts. | Identify individual journey legs before constructing the overall journey. |
| Sequencing | Establish a useful order of reasoning. | Identify the journey events before associating times with them. |
| Disambiguation | Provide techniques for resolving competing interpretations. | Examine surrounding verbs to distinguish a departure time from an arrival time. |
| Heuristics | Provide useful but fallible interpretive strategies. | A change in transport mode may indicate the beginning of a new journey leg. |
| Self-verification | Suggest ways of challenging an emerging interpretation. | Revisit the original Text to look for evidence that contradicts the proposed interpretation. |

These are candidate roles within Guidance, not seven proposed Asset Types. They may overlap, be incomplete or require a different partition. The examples are illustrative.

## Review and evidence

- Inspect representative A2 Guidance, leaving the sealed reference unchanged. Classify its content against the candidate roles and identify Policies, Semantics, Standards or other responsibilities that have been conflated with Guidance. Record ambiguous or unclassifiable examples. Challenge the boundaries using the [Grain invariant](../a3.grain.md#the-grain-invariant).
- Identify the experimental questions for each role. Does sequencing affect reliability? Does self-verification improve first-attempt correctness or introduce failures? Does a heuristic work on Core Texts but fail on Outliers?
- Propose a controlled comparison in which one Guidance role is varied, with Policies, other Asset revisions, Model Profile, Text population and evaluation rules held fixed where possible. Use separate sealed Experiment Revisions for changed scope. Record interactions and any confounding changes; do not assume the model follows the guidance internally.
- Propose a test matrix with positive, negative and uncertain cases. Distinguish structural validity, semantic correctness and Policy compliance; a successful outcome alone cannot establish that the proposed reasoning process was followed. Preserve first-attempt outcomes separately from feedback-assisted outcomes, repeat variability and any regression outside the target role. Use the [Test Strategy](../TestStrategy.md) as a starting point.
- Bring a revised taxonomy, counterexamples, candidate measures and reproducible trial proposals to the team for discussion. Establish whether identifying roles helps us engineer reliable Guidance compared with treating it as undifferentiated text.

**Exit criterion for this review:** agree which role distinctions merit independent experimental treatment, or record why they do not. Any implementation, editor changes or experimental feature work follows a separate agreed decision.

