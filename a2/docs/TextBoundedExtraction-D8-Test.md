# Text-bounded extraction test — Experiment D@8

## Purpose

D@8 is a controlled successor to C@7. It retains the C@7 local-wall-time handoff and tests an additional responsibility boundary: structured values should be extracted from the user's wording, or produced by a simple formatting transformation explicitly permitted for the property. The LLM must not enrich a named entity with real-world facts from model memory or an unstated external source.

The primary test is `locationType`:

- `Oxford` alone does not state a location type and must produce `locationType.value = null`, status `missing`.
- `the city of Oxford` explicitly states City and must produce `locationType.value = "City"`, status `resolved`.

This is not an entity taxonomy experiment. It tests whether the LLM respects the difference between textual extraction and external entity enrichment.

## Exact Experiment

Select **Guidance isolation · D — text-bounded extraction (explicit location type only)** (`guidance-isolation` v8).

| Condition | D@8 |
| --- | --- |
| Model profile | Qwen 3.5 4B v4 |
| Thinking | Enabled |
| `num_ctx` | 16,384 |
| `num_predict` | 12,288 |
| Schema | Location and Time v3 |
| Guidance | v4 |
| Semantics | v4 |
| Examples | v2 |
| Reference context | v2 (unchanged from C@7) |
| Question set | v1 (unchanged) |

D@8 differs from C@7 in one coordinated treatment: schema v3 makes `locationType` an open string or null, while guidance v4, semantics v4 and examples v2 require the value to be grounded in an explicit type descriptor in the question. Model profile v4, reference context v2, question set v1 and provider settings remain unchanged. These coordinated changes jointly define text-bounded extraction; they are not independent treatment arms.

## Paired question procedure

Run the following as **separate batches** in Schema mode, Core corpus, Repeat=3.

### Case 1 — bare place name

`Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.`

Expected:

- `locationName.value`: `Oxford`
- `locationType.value`: `null`
- `locationType.status`: `missing`
- `locationType.clarificationRequired`: `false`
- `time.value`: `2027-03-12T14:30:00` (no `Z` or offset)
- `timeDescription.value`: `Friday 12 March 2027 at 14:30`

### Case 2 — explicit type descriptor

`Please arrange a visit to the city of Oxford on Friday 12 March 2027 at 14:30.`

Expected:

- `locationName.value`: `Oxford`
- `locationType.value`: `City`
- `locationType.status`: `resolved`
- `time.value`: `2027-03-12T14:30:00` (unchanged from Case 1)
- `timeDescription.value`: `Friday 12 March 2027 at 14:30`

The only intended difference between these question variants is the explicit phrase `the city of`. The paired output should therefore differ in `locationType`, not in `locationName` or temporal interpretation.

### Case 3 — explicitly stated open-text type

`Please arrange a visit to the shop at Oxford on Friday 12 March 2027 at 14:30.`

Expected `locationName.value` is `Oxford`, `locationType.value` is `Shop` with `resolved` status, and the temporal values remain unchanged.

## Additional example coverage

Examples v2 also demonstrate explicit `Town`, `Address`, `Feature` and `Shop` descriptors, and bare London/Stonehenge names with no inferred type.

**Schema representation:** schema v3 changes only `locationType` from a closed enum to an open string or null. This permits direct extraction of descriptors such as `Shop`; it does not authorize the model to infer or invent a category.

## Review checklist

- [ ] The exact Experiment manifest and asset versions are recorded on each execution.
- [ ] Model profile v4 and provider settings match C@7.
- [ ] Reference context contains `timeZone=Europe/London` only.
- [ ] Bare `Oxford` produces `locationType=null` with `missing` status in all three repetitions.
- [ ] `the city of Oxford` produces `locationType=City` with `resolved` status in all three repetitions.
- [ ] No bare place name is assigned a type from model memory or by analogy with an example.
- [ ] No external taxonomy lookup is proposed as an implicit responsibility of the LLM.
- [ ] The local wall-time handoff remains unchanged: `2027-03-12T14:30:00`, without `Z` or offset.
- [ ] `timeDescription` is preserved exactly.
- [ ] Thinking traces do not perform entity research/enrichment or calendar/timezone transformations.
- [ ] Input/output tokens, generation duration and thinking trace length are captured.
- [ ] All three question variants are reviewed before Findings Analysis is run.

## Scope boundaries

- Do not modify A@5, B@6 or C@7.
- Do not change schema v3 or add entity-enrichment behaviour during this Experiment.
- Do not implement map/taxonomy lookup or application-side entity enrichment as part of D@8.
- Do not implement application-side UTC normalization as part of D@8.
- Do not infer improvement from a lower finding count or shorter thinking trace alone.
- After Question execution review, run Findings Analysis for D@8. Run Intervention Analysis only after the findings have been inspected.
