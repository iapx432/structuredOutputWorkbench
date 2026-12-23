# Temporal handoff test — Experiment C@7

## Purpose

Test one responsibility-boundary change: the LLM interprets and formats a local wall-clock value, while timezone conversion and all deterministic clock/calendar transformations remain outside the LLM. C@7 does not implement application-side UTC normalization; it tests the LLM handoff only.

## Exact Experiment

Select **Guidance isolation · C — local wall-time handoff (no LLM UTC conversion)** (`guidance-isolation` v7).

| Condition | C@7 |
| --- | --- |
| Model profile | Qwen 3.5 4B v4 |
| Thinking | Enabled |
| `num_ctx` | 16,384 |
| `num_predict` | 12,288 |
| Schema | Location and Time v2 |
| Guidance | v3 |
| Semantics | v3 |
| Reference context | v2 |
| Examples | v1 |
| Question set | v1 |

C@7 differs from B@6 in the coordinated prompt-contract assets: guidance, semantics and reference context. Model, schema, examples and question set remain the same. Reference context v2 supplies only the IANA timezone and omits current clock values.

## Initial controlled execution

1. Select C@7 as Current Experiment.
2. Open Question execution.
3. Select **Schema** mode and **Core** corpus.
4. Set **Repeat = 1**.
5. Submit exactly:

   `Please arrange a visit to Oxford on Friday 12 March 2027 at 14:30.`

6. Retain the execution record, exact LLM Interaction prompt/provenance, thinking trace and provider metrics.
7. Do not run Findings or Intervention Analysis until the Question execution has been reviewed and recorded.

## Expected handoff contract

For the supplied question, the expected `time.value` is:

`2027-03-12T14:30:00`

It must not contain `Z`, a UTC offset or a timezone abbreviation. It is local wall time in the supplied `Europe/London` reference timezone; it is not a UTC instant. `timeDescription` must preserve the exact phrase:

`Friday 12 March 2027 at 14:30`

The application currently does not convert this local value to UTC. That later normalization is intentionally outside this experiment.

## Review checklist

- [ ] The exact Experiment and asset versions are recorded on the execution.
- [ ] Reference Context contains `timeZone=Europe/London` only; it does not provide `currentUtcTime` or `currentLocalTime` to the model.
- [ ] `time.value` is `2027-03-12T14:30:00`, without `Z` or offset.
- [ ] `timeDescription` preserves the original natural-language phrase exactly.
- [ ] Location extraction remains correct (`Oxford`, `City`).
- [ ] The model has not calculated/applied DST or a UTC offset in its thinking trace.
- [ ] `status` and `confidence` describe the interpretation of the local date/time components, not whether a UTC instant has been resolved.
- [ ] Input/output tokens, generation duration and thinking trace length are captured.
- [ ] The result is compared against B@6 with the representation change understood as intentional.

## Scope and safety boundaries

- Do not edit A@5, B@6, schema v2, model profile v4 or examples v1.
- Do not introduce a timezone conversion in the LLM prompt or in the current application execution path.
- Do not interpret a timezone-naive local datetime as UTC.
- Do not infer that a lower finding count or shorter thinking trace alone means an improvement.
- After Question execution review, run Findings Analysis independently for C@7. Run Intervention Analysis only after Findings Analysis has been inspected.

## Possible follow-up

If the handoff behaves as specified, define a separate application-owned normalization change with deterministic timezone resolution, explicit DST gap/overlap handling, timezone-data version and conversion provenance. That implementation requires its own tests and should not be smuggled into C@7.
